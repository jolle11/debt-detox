import type { InstallmentStatus } from "./paymentPlan";

const PAID_BEFORE = 2;
const PENDING_AFTER = 4;

/**
 * The installments worth showing first: the last paid ones, everything overdue
 * and the next few. Null when hiding the rest would not save anything.
 */
export function relevantInstallments<T extends { status: InstallmentStatus }>(
	rows: T[],
): T[] | null {
	const firstOpen = rows.findIndex(
		({ status }) => status === "overdue" || status === "pending",
	);
	const firstPending = rows.findIndex(({ status }) => status === "pending");
	const start = Math.max(
		0,
		(firstOpen === -1 ? rows.length - PENDING_AFTER : firstOpen) - PAID_BEFORE,
	);
	const end = firstPending === -1 ? rows.length : firstPending + PENDING_AFTER;
	const shown = rows.slice(start, end);
	return rows.length - shown.length > 2 ? shown : null;
}
