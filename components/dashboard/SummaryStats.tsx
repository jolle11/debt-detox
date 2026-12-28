import { useLocale, useTranslations } from "next-intl";
import StatCard from "@/components/dashboard/StatCard";
import { useCurrency } from "@/hooks/useCurrency";
import {
	calculateDashboardMetrics,
	type DashboardWidgetId,
	summaryGridClass,
} from "@/lib/dashboardWidgets";
import { parseDateOnly } from "@/lib/dateOnly";
import { resolveFinalPaymentDate } from "@/lib/debtDates";
import type { Debt, Payment } from "@/lib/types";

interface SummaryStatsProps {
	debts: Debt[];
	payments?: Payment[];
	widgets?: DashboardWidgetId[];
}

export default function SummaryStats({
	debts,
	payments = [],
	widgets = [
		"remainingDebt",
		"monthlyPayment",
		"completedDebts",
		"averageProgress",
	],
}: SummaryStatsProps) {
	const t = useTranslations("dashboard.widgets");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const metrics = calculateDashboardMetrics(debts, payments);
	const nextDate = metrics.nextCompletion
		? parseDateOnly(resolveFinalPaymentDate(metrics.nextCompletion))
		: null;
	const cards: Record<
		DashboardWidgetId,
		{
			title: string;
			value: string | number;
			description?: string;
		}
	> = {
		remainingDebt: {
			title: t("remainingDebt.title"),
			value: formatCurrency(metrics.remainingDebt),
			description: t("remainingDebt.description", {
				count: metrics.activeDebts,
			}),
		},
		monthlyPayment: {
			title: t("monthlyPayment.title"),
			value: formatCurrency(metrics.monthlyPayment),
		},
		completedDebts: {
			title: t("completedDebts.title"),
			value: metrics.completedDebts,
		},
		averageProgress: {
			title: t("averageProgress.title"),
			value: `${metrics.averageProgress}%`,
		},
		originalDebt: {
			title: t("originalDebt.title"),
			value: formatCurrency(metrics.originalDebt),
		},
		totalPaid: {
			title: t("totalPaid.title"),
			value: formatCurrency(metrics.totalPaid),
		},
		activeDebts: {
			title: t("activeDebts.title"),
			value: metrics.activeDebts,
		},
		paidThisMonth: {
			title: t("paidThisMonth.title"),
			value: formatCurrency(metrics.paidThisMonth),
		},
		extraPayments: {
			title: t("extraPayments.title"),
			value: formatCurrency(metrics.extraPayments),
		},
		nextCompletion: {
			title: t("nextCompletion.title"),
			value: metrics.nextCompletion?.name ?? t("nextCompletion.empty"),
			description: nextDate
				? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
						nextDate,
					)
				: undefined,
		},
	};

	if (widgets.length === 0) return null;

	return (
		<div className={`grid gap-2 sm:gap-4 ${summaryGridClass(widgets.length)}`}>
			{widgets.map((widgetId) => (
				<StatCard
					key={widgetId}
					{...cards[widgetId]}
					monetary={[
						"remainingDebt",
						"monthlyPayment",
						"originalDebt",
						"totalPaid",
						"paidThisMonth",
						"extraPayments",
					].includes(widgetId)}
				/>
			))}
		</div>
	);
}
