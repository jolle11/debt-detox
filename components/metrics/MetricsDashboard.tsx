"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import StatCard from "@/components/dashboard/StatCard";
import DebtBreakdown from "@/components/metrics/DebtBreakdown";
import DebtEvolutionChart from "@/components/metrics/DebtEvolutionChart";
import UpcomingLoadChart from "@/components/metrics/UpcomingLoadChart";
import SkeletonMetrics from "@/components/ui/skeletons/SkeletonMetrics";
import { useAuth } from "@/contexts/AuthContext";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { Link } from "@/i18n/routing";
import { displayMonth } from "@/lib/dateOnly";
import { calculateFinancingSummary } from "@/lib/financing";
import { calculateMetricsSummary } from "@/lib/metrics";

export default function MetricsDashboard() {
	const t = useTranslations("metrics");
	const tCommon = useTranslations("common");
	const locale = useLocale();
	const { formatCurrency, formatPercent } = useCurrency();
	const { user } = useAuth();
	const { debts, isLoading, error } = useDebtsContext();
	const { payments, isLoading: paymentsLoading } = usePayments();
	const summary = useMemo(
		() => calculateMetricsSummary(debts, payments),
		[debts, payments],
	);

	const financing = useMemo(() => calculateFinancingSummary(debts), [debts]);

	if (isLoading || paymentsLoading) {
		return <SkeletonMetrics />;
	}

	if (error) {
		return (
			<div className="alert alert-error">
				<span>{error}</span>
			</div>
		);
	}

	const heading = <h1 className="text-2xl font-bold">{t("title")}</h1>;

	if (debts.length === 0) {
		return (
			<div className="space-y-4">
				{heading}
				<div className="card panel">
					<div className="card-body items-center text-center">
						<p className="text-base-content/70">{t("empty")}</p>
						<Link href="/dashboard" className="btn btn-outline btn-sm">
							{t("backToDashboard")}
						</Link>
					</div>
				</div>
			</div>
		);
	}

	const signed = (value: number) =>
		`${value > 0 ? "+" : ""}${formatCurrency(value)}`;
	const hideAmounts = user?.hide_amounts === true;
	const monthChange =
		summary.changeFromLastMonth === null
			? t("kpi.noHistory")
			: t("kpi.changeFromLastMonth", {
					amount: hideAmounts ? "••••" : signed(summary.changeFromLastMonth),
				});
	const debtFreeDate = summary.debtFreePeriod
		? displayMonth(summary.debtFreePeriod, locale)
		: t("kpi.debtFreeNow");

	return (
		<div className="space-y-4">
			{heading}

			<div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
				<StatCard
					title={t("kpi.debtFree")}
					value={debtFreeDate}
					description={
						summary.monthsLeft === null
							? t("kpi.debtFreeDone")
							: t("kpi.monthsLeft", { count: summary.monthsLeft })
					}
				/>
				<StatCard
					title={t("kpi.remaining")}
					monetary
					value={formatCurrency(summary.remaining)}
					description={monthChange}
				/>
				<StatCard
					title={t("kpi.yearChange")}
					monetary={summary.changeFromLastYear !== null}
					value={
						summary.changeFromLastYear === null
							? tCommon("noData")
							: signed(summary.changeFromLastYear)
					}
					description={
						summary.changeFromLastYear === null
							? undefined
							: t("kpi.yearChangeHint")
					}
				/>
				<StatCard
					title={t("kpi.paidPercent")}
					value={formatPercent(summary.paidPercent)}
					description={t("kpi.paidPercentHint")}
				/>
			</div>

			<div className="grid grid-cols-2 gap-2 sm:gap-4">
				<StatCard
					title={t("financing.cost")}
					monetary={financing.included > 0}
					value={
						financing.included > 0
							? formatCurrency(financing.totalCost)
							: tCommon("noData")
					}
					description={
						financing.missing > 0
							? t("financing.missing", { count: financing.missing })
							: t("financing.costHint")
					}
				/>
				<StatCard
					title={t("financing.tae")}
					value={
						financing.averageTae === null
							? tCommon("noData")
							: formatPercent(financing.averageTae, 2)
					}
					description={t("financing.taeHint")}
				/>
			</div>

			<DebtEvolutionChart debts={debts} payments={payments} />

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<UpcomingLoadChart debts={debts} payments={payments} />
				<DebtBreakdown debts={debts} payments={payments} />
			</div>
		</div>
	);
}
