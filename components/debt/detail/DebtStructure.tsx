"use client";

import { useLocale, useTranslations } from "next-intl";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCurrency } from "@/hooks/useCurrency";
import { displayDateOnly } from "@/lib/dateOnly";
import { calculateTotalAmount } from "@/lib/paymentPlan";
import type { Debt } from "@/lib/types";
import {
	calculateMonthlyContribution,
	isSplitDebt,
} from "@/utils/debtCalculations";

/** The terms of the debt: amounts, length and dates. */
export default function DebtStructure({ debt }: { debt: Debt }) {
	const t = useTranslations();
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const money = (amount: number) => (
		<PrivateAmount>{formatCurrency(amount)}</PrivateAmount>
	);

	const items = [
		{
			label: t("debtDetail.structure.total"),
			value: money(calculateTotalAmount(debt)),
		},
		{
			label: t("debtDetail.structure.monthlyPayment"),
			value: money(debt.monthly_amount),
		},
		isSplitDebt(debt) && {
			label: t("collaboration.yourMonthly"),
			value: money(calculateMonthlyContribution(debt)),
		},
		Boolean(debt.down_payment) && {
			label: t("debtDetail.structure.downPayment"),
			value: money(debt.down_payment ?? 0),
		},
		Boolean(debt.final_payment) && {
			label: t("debtDetail.structure.finalPayment"),
			value: money(debt.final_payment ?? 0),
		},
		{
			label: t("debtDetail.structure.duration"),
			value: `${debt.number_of_payments} ${t("debtDetail.structure.months")}`,
		},
		{
			label: t("debtDetail.dates.firstPayment"),
			value: displayDateOnly(debt.first_payment_date, locale),
		},
		Boolean(debt.final_payment_date) && {
			label: t("debtDetail.dates.lastPayment"),
			value: displayDateOnly(debt.final_payment_date, locale),
		},
	].filter((item) => item !== false);

	return (
		<section className="card bg-base-100 border border-base-300">
			<div className="card-body p-4 sm:p-5">
				<h2 className="card-title text-lg">
					{t("debtDetail.sections.structure")}
				</h2>
				<dl className="grid gap-x-8 sm:grid-cols-2">
					{items.map(({ label, value }) => (
						<div
							key={label}
							className="flex items-baseline justify-between gap-4 border-b border-base-300 py-2"
						>
							<dt className="text-sm text-base-content/60">{label}</dt>
							<dd className="text-right font-medium tabular-nums">{value}</dd>
						</div>
					))}
				</dl>
			</div>
		</section>
	);
}
