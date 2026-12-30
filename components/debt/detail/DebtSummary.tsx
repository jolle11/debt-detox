"use client";

import { useLocale, useTranslations } from "next-intl";
import DebtPaymentStatus from "@/components/dashboard/DebtPaymentStatus";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCurrency } from "@/hooks/useCurrency";
import type { MarkPaymentAsPaidFn } from "@/hooks/usePayments";
import { displayDateOnly } from "@/lib/dateOnly";
import { calculatePaymentProgressWithPayments } from "@/lib/format";
import { buildInstallmentRows, getMonthPaymentStatus } from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";
import {
	calculatePaymentStats,
	debtShare,
	hasParticipants,
} from "@/utils/debtCalculations";

interface DebtSummaryProps {
	debt: Debt;
	payments: Payment[];
	onMarkPaymentAsPaid: MarkPaymentAsPaidFn;
}

/** What is left, how far along it is and the next installment to pay. */
export default function DebtSummary({
	debt,
	payments,
	onMarkPaymentAsPaid,
}: DebtSummaryProps) {
	const t = useTranslations();
	const locale = useLocale();
	const { formatCurrency, formatPercent } = useCurrency();
	const { paidAmount, pendingAmount, paidPayments, totalPayments } =
		calculatePaymentStats(debt, payments);
	const { percentage } = calculatePaymentProgressWithPayments(debt, payments);
	const percent = Math.round(Math.min(100, Math.max(0, percentage || 0)));
	const { status, due, overdueCount } = getMonthPaymentStatus(debt, payments);
	const next =
		due ??
		buildInstallmentRows(debt, payments).find(
			(row) => row.status === "pending",
		);
	const money = (amount: number) => (
		<PrivateAmount>{formatCurrency(amount)}</PrivateAmount>
	);

	return (
		<section className="card panel">
			<div className="card-body gap-5 p-4 sm:p-5">
				<div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
					<div>
						<h2 className="text-sm text-base-content/70">
							{t("dashboard.debt.remainingAmount")}
						</h2>
						<p className="text-2xl font-bold">
							{money(Math.max(0, pendingAmount))}
						</p>
						{hasParticipants(debt) && (
							<p className="text-sm text-base-content/70">
								{t("collaboration.yourRemaining")}:{" "}
								{money(Math.max(0, pendingAmount) * debtShare(debt))}
							</p>
						)}
					</div>
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
						{next && (
							<div>
								<p className="text-sm text-base-content/70">
									{t("paymentStatus.nextPayment")}
								</p>
								<p className="flex gap-3 font-semibold">
									<span>{displayDateOnly(next.date, locale)}</span>
									{money(next.amount)}
								</p>
							</div>
						)}
						{status === "due" && overdueCount > 0 && (
							<span className="badge badge-error badge-sm">
								{t("paymentStatus.overdue", { count: overdueCount })}
							</span>
						)}
						<DebtPaymentStatus
							debt={debt}
							payments={payments}
							onMarkPaymentAsPaid={onMarkPaymentAsPaid}
						/>
					</div>
				</div>
				<div className="space-y-2">
					<progress
						className="progress progress-primary h-3 w-full"
						value={percent}
						max={100}
						aria-label={t("dashboard.debt.progress")}
					/>
					<div className="flex flex-wrap justify-between gap-x-4 text-sm text-base-content/70">
						<span>
							<span className="mr-3 font-medium text-base-content">
								{formatPercent(percent)}
							</span>
							{t("debtProgress.installments", {
								paid: paidPayments,
								total: totalPayments,
							})}
						</span>
						<span>
							{t("dashboard.debt.paidAmount")}: {money(paidAmount)}
						</span>
					</div>
				</div>
			</div>
		</section>
	);
}
