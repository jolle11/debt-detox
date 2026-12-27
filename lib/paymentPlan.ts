import {
	addMonthsToDateOnly,
	getTodayDateOnly,
	parseDateOnly,
} from "@/lib/dateOnly";
import { resolveFinalPaymentDate } from "@/lib/debtDates";
import { roundMoney } from "@/lib/money";
import type { Debt, Payment } from "@/lib/types";

/** What the calculations need, so partial debts work too. */
export type PlanDebt = Pick<
	Debt,
	| "id"
	| "first_payment_date"
	| "monthly_amount"
	| "number_of_payments"
	| "original_monthly_amount"
	| "original_number_of_payments"
	| "down_payment"
	| "final_payment"
	| "final_payment_date"
	| "completed_at"
>;

export interface PlannedPayment {
	/** "YYYY-MM-DD" */
	date: string;
	/** "YYYY-MM": identifies the payment, there is at most one per month. */
	period: string;
	year: number;
	month: number;
	amount: number;
	isFinal: boolean;
}

export interface DebtBalance {
	total: number;
	paid: number;
	remaining: number;
	/** What is still owed through monthly installments. */
	installmentsRemaining: number;
	/** Monthly installments registered, without the separate final payment. */
	paidInstallments: number;
}

export function toPeriod(year: number, month: number): string {
	return `${year}-${month.toString().padStart(2, "0")}`;
}

// PocketBase returns 0 for empty numbers and paid amounts are always > 0.
export function paidAmount(payment: Payment): number {
	return payment.actual_amount || payment.planned_amount || 0;
}

function planned(date: string, amount: number, isFinal: boolean) {
	return {
		date,
		period: date.slice(0, 7),
		year: Number(date.slice(0, 4)),
		month: Number(date.slice(5, 7)),
		amount,
		isFinal,
	};
}

/**
 * Every payment of the plan in order, the separate final one included.
 * Mirrors `items` in pocketbase/pb_hooks/lib/plan.js.
 */
export function buildPaymentPlan(debt: PlanDebt): PlannedPayment[] {
	if (!parseDateOnly(debt.first_payment_date)) return [];
	const plan = Array.from({ length: debt.number_of_payments }, (_, offset) =>
		planned(
			addMonthsToDateOnly(debt.first_payment_date, offset),
			debt.monthly_amount,
			false,
		),
	);
	if ((debt.final_payment ?? 0) > 0) {
		plan.push(
			planned(resolveFinalPaymentDate(debt), debt.final_payment ?? 0, true),
		);
	}
	return plan;
}

export function calculateTotalAmount(
	debt: Omit<PlanDebt, "first_payment_date">,
): number {
	// The original plan sets what is owed; extra payments only change the current
	// installments.
	return roundMoney(
		(debt.down_payment || 0) +
			(debt.original_monthly_amount || debt.monthly_amount) *
				(debt.original_number_of_payments || debt.number_of_payments) +
			(debt.final_payment || 0),
	);
}

/**
 * The one balance the whole app shows. Only registered payments count: an
 * overdue installment, final payment included, is owed until it is registered.
 * Mirrors `balance` in pocketbase/pb_hooks/lib/plan.js.
 */
export function calculateBalance(
	debt: PlanDebt,
	payments: Payment[],
): DebtBalance {
	const total = calculateTotalAmount(debt);
	const registered = payments.filter((payment) => payment.paid);
	const finalPeriod =
		(debt.final_payment ?? 0) > 0 && parseDateOnly(debt.first_payment_date)
			? resolveFinalPaymentDate(debt).slice(0, 7)
			: "";
	const isFinal = (payment: Payment) =>
		!payment.is_extra_payment &&
		toPeriod(payment.year, payment.month) === finalPeriod;
	const paidInstallments = registered.filter(
		(payment) => !payment.is_extra_payment && !isFinal(payment),
	).length;
	if (debt.completed_at) {
		return {
			total,
			paid: total,
			remaining: 0,
			installmentsRemaining: 0,
			paidInstallments,
		};
	}

	const paid = roundMoney(
		registered.reduce(
			(sum, payment) => sum + paidAmount(payment),
			debt.down_payment || 0,
		),
	);
	const remaining = Math.max(0, roundMoney(total - paid));
	const finalPending =
		finalPeriod && !registered.some(isFinal) ? (debt.final_payment ?? 0) : 0;
	return {
		total,
		paid: Math.min(paid, total),
		remaining,
		installmentsRemaining: Math.max(0, roundMoney(remaining - finalPending)),
		paidInstallments,
	};
}

/**
 * What is left to pay, payment by payment. Extra payments settle installments
 * from the end, so the last one may be smaller or not needed at all.
 */
export function getPendingPayments(
	debt: PlanDebt,
	payments: Payment[],
): PlannedPayment[] {
	if (debt.completed_at) return [];
	const paidPeriods = new Set(
		payments
			.filter((payment) => payment.paid && !payment.is_extra_payment)
			.map((payment) => toPeriod(payment.year, payment.month)),
	);
	const balance = calculateBalance(debt, payments);
	let installments = balance.installmentsRemaining;
	return buildPaymentPlan(debt).flatMap((entry) => {
		if (paidPeriods.has(entry.period)) return [];
		const amount = roundMoney(
			Math.min(entry.amount, entry.isFinal ? balance.remaining : installments),
		);
		if (!entry.isFinal) installments = roundMoney(installments - amount);
		return amount > 0 ? [{ ...entry, amount }] : [];
	});
}

export type InstallmentStatus = "paid" | "overdue" | "pending" | "settled";

export interface InstallmentRow extends PlannedPayment {
	payment: Payment | null;
	status: InstallmentStatus;
}

/** The plan with what happened to each payment, for the payment lists. */
export function buildInstallmentRows(
	debt: PlanDebt,
	payments: Payment[],
	today: string = getTodayDateOnly(),
): InstallmentRow[] {
	const byPeriod = new Map(
		payments
			.filter((payment) => !payment.is_extra_payment)
			.map((payment) => [toPeriod(payment.year, payment.month), payment]),
	);
	const pending = new Map(
		getPendingPayments(debt, payments).map((entry) => [
			entry.period,
			entry.amount,
		]),
	);
	return buildPaymentPlan(debt).map((entry) => {
		const payment = byPeriod.get(entry.period) ?? null;
		const status = payment?.paid
			? "paid"
			: // Covered by extra payments, or left behind when the debt was closed.
				!pending.has(entry.period)
				? "settled"
				: entry.date < today
					? "overdue"
					: "pending";
		const amount = pending.get(entry.period) ?? entry.amount;
		return { ...entry, amount, payment, status };
	});
}

export interface MonthPaymentStatus {
	status: "completed" | "due" | "overdue" | "paid" | "notStarted" | "none";
	/** This month's payment, if it is still to be registered. */
	due: InstallmentRow | null;
	overdueCount: number;
}

/** What to show for a debt right now: this month's payment, or what is late. */
export function getMonthPaymentStatus(
	debt: PlanDebt,
	payments: Payment[],
	today: string = getTodayDateOnly(),
): MonthPaymentStatus {
	const rows = buildInstallmentRows(debt, payments, today);
	const current = rows.find((row) => row.period === today.slice(0, 7));
	const overdueCount = rows.filter((row) => row.status === "overdue").length;
	const isDue = current?.status === "pending" || current?.status === "overdue";
	const isSettled =
		rows.length > 0 &&
		rows.every((row) => row.status === "paid" || row.status === "settled");
	const status =
		debt.completed_at || isSettled
			? "completed"
			: isDue
				? "due"
				: overdueCount > 0
					? "overdue"
					: current?.status === "paid"
						? "paid"
						: rows[0]?.date > today
							? "notStarted"
							: "none";
	return { status, due: isDue ? (current ?? null) : null, overdueCount };
}
