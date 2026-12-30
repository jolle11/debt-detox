import { getCurrencySymbol } from "./currencies";
import { parseDateOnly } from "./dateOnly";
import { calculateBalance, type PlanDebt } from "./paymentPlan";
import type { Payment } from "./types";

export const AMOUNT_FORMATS = [
	"automatic",
	"two_decimals",
	"no_decimals",
] as const;
export type AmountFormat = (typeof AMOUNT_FORMATS)[number];

export const NUMBER_FORMATS = [
	"locale",
	"comma_decimal",
	"dot_decimal",
] as const;
export type NumberFormat = (typeof NUMBER_FORMATS)[number];

export function resolveNumberLocale(
	locale: string,
	numberFormat: NumberFormat = "locale",
): string {
	if (numberFormat === "comma_decimal") return "de-DE";
	if (numberFormat === "dot_decimal") return "en-US";
	return locale;
}

export function usesDecimalComma(locale: string): boolean {
	return new Intl.NumberFormat(locale).format(1.5).includes(",");
}

/** Two decimals unless turned off, so amounts line up in a column. */
export function resolveAmountDecimals(
	amountFormat: AmountFormat = "automatic",
): number {
	return amountFormat === "no_decimals" ? 0 : 2;
}

export function formatNumber(
	value: number,
	decimals: number = 2,
	locale: string = "es-ES",
): string {
	return new Intl.NumberFormat(locale, {
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
		// Spanish leaves 9074,50 without its separator otherwise.
		useGrouping: "always",
	}).format(value);
}

/** `value` goes from 0 to 100. */
export function formatPercent(
	value: number,
	locale: string = "es-ES",
	decimals: number = 0,
): string {
	return new Intl.NumberFormat(locale, {
		style: "percent",
		minimumFractionDigits: decimals,
		maximumFractionDigits: decimals,
	}).format(value / 100);
}

export function formatCurrency(
	value: number,
	userCurrency?: string,
	locale: string = "es-ES",
	amountFormat: AmountFormat = "automatic",
): string {
	const decimals = resolveAmountDecimals(amountFormat);
	const formatted = formatNumber(value, decimals, locale);
	const currencySymbol = userCurrency ? getCurrencySymbol(userCurrency) : "€";
	// Non-breaking space: the symbol never drops to the next line.
	return `${formatted}\u00a0${currencySymbol}`;
}

export function formatInteger(value: number, locale: string = "es-ES"): string {
	return formatNumber(value, 0, locale);
}

export type DebtLifecycleStatus = "pending" | "active" | "completed";

export function calculateDebtLifecycleStatus(
	completedAt: string | undefined,
	firstPaymentDate?: string,
	payments: Payment[] = [],
): DebtLifecycleStatus {
	if (completedAt) {
		return "completed";
	}

	const hasPaidPayments = payments.some((payment) => payment.paid);
	if (firstPaymentDate) {
		const now = new Date();
		const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const firstPaymentDay = parseDateOnly(firstPaymentDate);

		if (firstPaymentDay && today < firstPaymentDay && !hasPaidPayments) {
			return "pending";
		}
	}

	return "active";
}

export function calculateDebtStatus(
	completedAt: string | undefined,
): "active" | "completed" {
	const lifecycleStatus = calculateDebtLifecycleStatus(completedAt);
	return lifecycleStatus === "completed" ? "completed" : "active";
}

export { calculateTotalAmount } from "./paymentPlan";

export function calculatePaidAmountWithPayments(
	debt: PlanDebt,
	payments: Payment[] = [],
): number {
	return calculateBalance(debt, payments).paid;
}

export function calculatePaymentProgressWithPayments(
	debt: PlanDebt,
	payments: Payment[] = [],
): {
	percentage: number;
	paidPayments: number;
	totalPayments: number;
} {
	const totalPayments =
		debt.number_of_payments + ((debt.final_payment ?? 0) > 0 ? 1 : 0);
	// Extra payments move the percentage, not the number of installments.
	const paidPayments = Math.min(
		payments.filter((payment) => payment.paid && !payment.is_extra_payment)
			.length,
		totalPayments,
	);
	const { total, paid } = calculateBalance(debt, payments);
	const percentage = total > 0 ? Math.round((paid / total) * 100) : 0;

	return { percentage, paidPayments, totalPayments };
}

export function calculateRemainingAmountWithPayments(
	debt: PlanDebt,
	payments: Payment[] = [],
): number {
	return calculateBalance(debt, payments).remaining;
}
