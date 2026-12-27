import { addMonthsToDateOnly, getTodayDateOnly } from "@/lib/dateOnly";
import { analyzeFinancing } from "@/lib/financing";
import { roundMoney } from "@/lib/money";
import { getPendingPayments } from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";
import { monthlyShare } from "@/utils/debtCalculations";

export type PayoffStrategy = "snowball" | "avalanche";

/** A debt as the simulation sees it, always the user's part. */
interface DebtState {
	id: string;
	name: string;
	balance: number;
	monthlyRate: number;
	monthly: number;
	/** What the plan asks for in each month from now on. */
	schedule: number[];
	/** Month of the first installment still to be paid. */
	start: number;
}

export interface PayoffStep {
	id: string;
	name: string;
	/** "YYYY-MM" in which the debt is settled. */
	period: string;
}

export interface PayoffResult {
	/** Month of the last payment, counted from the current one. */
	lastMonth: number;
	/** "YYYY-MM" */
	period: string;
	interest: number;
	/** The debts in the order they are settled. */
	steps: PayoffStep[];
}

export interface PayoffComparison {
	baseline: PayoffResult;
	snowball: PayoffResult;
	avalanche: PayoffResult;
	/** Debts without a known interest rate; they count as interest-free. */
	withoutRate: number;
}

const periodIndex = (period: string) =>
	Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));

function monthlyRateOf(debt: Debt): number {
	const { plan, tin } = analyzeFinancing(debt);
	return plan ? plan.monthlyRate : (tin ?? 0) / 1200;
}

function toState(
	debt: Debt,
	payments: Payment[],
	today: string,
): DebtState | null {
	const pending = getPendingPayments(debt, payments);
	if (pending.length === 0) return null;
	const share = monthlyShare(debt);
	const now = periodIndex(today);
	const schedule: number[] = [];
	for (const entry of pending) {
		// Whatever is late has to be paid now.
		const month = Math.max(0, periodIndex(entry.period) - now);
		while (schedule.length <= month) schedule.push(0);
		schedule[month] += entry.amount * share;
	}
	const start = schedule.findIndex((amount) => amount > 0);
	const monthlyRate = monthlyRateOf(debt);
	return {
		id: debt.id ?? debt.name,
		name: debt.name,
		// The capital that these payments, and no others, pay off at this rate.
		balance: schedule.reduce(
			(sum, amount, month) =>
				sum + amount / (1 + monthlyRate) ** (month - start + 1),
			0,
		),
		monthlyRate,
		monthly: debt.monthly_amount * share,
		schedule,
		start,
	};
}

function simulate(
	debts: DebtState[],
	today: string,
	extra: number,
	strategy: PayoffStrategy | null,
): PayoffResult {
	const active = debts.map((debt) => ({ ...debt }));
	const firstOfMonth = `${today.slice(0, 7)}-01`;
	const periodAt = (month: number) =>
		addMonthsToDateOnly(firstOfMonth, month).slice(0, 7);
	const steps: PayoffStep[] = [];
	let interest = 0;
	let lastMonth = 0;

	const pay = (debt: DebtState, amount: number) => {
		const paid = Math.min(amount, debt.balance);
		debt.balance -= paid;
		// Below half a cent there is nothing left to pay.
		if (debt.balance < 0.005) debt.balance = 0;
		return paid;
	};
	// Snowball: smallest balance first. Avalanche: highest rate first.
	const priority = (a: DebtState, b: DebtState) =>
		(strategy === "avalanche" ? b.monthlyRate - a.monthlyRate : 0) ||
		a.balance - b.balance;

	const months = Math.max(0, ...debts.map((debt) => debt.schedule.length));
	for (let month = 0; month < months; month += 1) {
		const open = active.filter((debt) => debt.balance > 0);
		if (open.length === 0) break;

		// The installments of settled debts go on paying the others.
		let budget = strategy
			? extra +
				active
					.filter((debt) => debt.balance === 0)
					.reduce((sum, debt) => sum + debt.monthly, 0)
			: 0;
		for (const debt of open) {
			if (month < debt.start) continue;
			const accrued = debt.balance * debt.monthlyRate;
			interest += accrued;
			debt.balance += accrued;
			const due =
				month >= debt.schedule.length - 1
					? debt.balance
					: (debt.schedule[month] ?? 0);
			const paid = pay(debt, due);
			if (strategy) budget += Math.max(0, Math.min(debt.monthly, due) - paid);
		}
		if (strategy) {
			const targets = open
				.filter((debt) => debt.balance > 0 && month >= debt.start)
				.sort(priority);
			for (const debt of targets) {
				if (budget <= 0) break;
				budget -= pay(debt, budget);
			}
		}
		for (const debt of open.filter((entry) => entry.balance === 0)) {
			steps.push({ id: debt.id, name: debt.name, period: periodAt(month) });
			lastMonth = month;
		}
	}

	return {
		lastMonth,
		period: periodAt(lastMonth),
		interest: roundMoney(interest),
		steps,
	};
}

/**
 * Compares carrying on with each plan against adding `extra` every month and
 * moving on to the next debt with the installments of the settled ones.
 */
export function comparePayoffStrategies(
	debts: Debt[],
	payments: Payment[],
	extra: number,
	today: string = getTodayDateOnly(),
): PayoffComparison | null {
	const states = debts.flatMap((debt) => {
		const own = payments.filter((payment) => payment.debt_id === debt.id);
		return toState(debt, own, today) ?? [];
	});
	if (states.length === 0) return null;
	return {
		baseline: simulate(states, today, 0, null),
		snowball: simulate(states, today, extra, "snowball"),
		avalanche: simulate(states, today, extra, "avalanche"),
		withoutRate: states.filter((debt) => debt.monthlyRate === 0).length,
	};
}
