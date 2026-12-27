import { addMonthsToDateOnly, getTodayDateOnly } from "@/lib/dateOnly";
import { getPendingPayments, type PlannedPayment } from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";
import { debtShare, monthlyShare } from "@/utils/debtCalculations";

export interface UpcomingPayment extends PlannedPayment {
	debt: Debt;
	/** The user's part of `amount`. */
	myAmount: number;
}

export interface UpcomingPayments {
	overdue: UpcomingPayment[];
	thisMonth: UpcomingPayment[];
	nextMonth: UpcomingPayment[];
}

/** What is late and what is due this month and the next, by due date. */
export function groupUpcomingPayments(
	debts: Debt[],
	payments: Payment[],
	today: string = getTodayDateOnly(),
): UpcomingPayments {
	const byDebt = new Map<string, Payment[]>();
	for (const payment of payments) {
		const list = byDebt.get(payment.debt_id);
		if (list) list.push(payment);
		else byDebt.set(payment.debt_id, [payment]);
	}
	const month = today.slice(0, 7);
	const following = addMonthsToDateOnly(`${month}-01`, 1).slice(0, 7);
	const groups: UpcomingPayments = {
		overdue: [],
		thisMonth: [],
		nextMonth: [],
	};

	for (const debt of debts) {
		const own = byDebt.get(debt.id ?? "") ?? [];
		for (const entry of getPendingPayments(debt, own)) {
			const group =
				entry.date < today
					? groups.overdue
					: entry.period === month
						? groups.thisMonth
						: entry.period === following
							? groups.nextMonth
							: null;
			group?.push({
				...entry,
				debt,
				myAmount:
					entry.amount * (entry.isFinal ? debtShare(debt) : monthlyShare(debt)),
			});
		}
	}
	for (const group of Object.values(groups) as UpcomingPayment[][])
		group.sort((a, b) => a.date.localeCompare(b.date));
	return groups;
}
