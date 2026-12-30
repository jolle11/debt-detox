"use client";

import { useLocale, useTranslations } from "next-intl";
import { displayMonth } from "@/lib/dateOnly";
import type {
	SimulationResult,
	SimulationScenario,
} from "@/lib/financingSimulator";
import { formatPercent } from "@/lib/format";
import { scenarioColor } from "./scenarioColors";

interface Item {
	scenario: SimulationScenario;
	result: SimulationResult | null;
	name: string;
}

type Metric = {
	id: string;
	value: (result: SimulationResult) => number | null;
	format: "currency" | "percent" | "months" | "date";
	/** Lower is better; omitted metrics are not ranked. */
	rank?: boolean;
};

const METRICS: Metric[] = [
	{ id: "monthly", value: (r) => r.monthly, format: "currency", rank: true },
	{ id: "financed", value: (r) => r.financed, format: "currency" },
	{ id: "months", value: (r) => r.rows.length, format: "months" },
	{ id: "interest", value: (r) => r.interest, format: "currency", rank: true },
	{
		id: "totalCost",
		value: (r) => r.totalCost,
		format: "currency",
		rank: true,
	},
	{
		id: "totalPaid",
		value: (r) => r.totalPaid,
		format: "currency",
		rank: true,
	},
	{ id: "tae", value: (r) => r.tae, format: "percent", rank: true },
	{
		id: "costPercent",
		value: (r) => r.costPercent,
		format: "percent",
		rank: true,
	},
	{ id: "lastPayment", value: () => null, format: "date" },
];

export default function ScenarioComparison({
	items,
	formatCurrency,
}: {
	items: Item[];
	formatCurrency: (value: number) => string;
}) {
	const t = useTranslations("financingSimulator");
	const tc = useTranslations("common");
	const locale = useLocale();
	const valid = items.filter((item) => item.result);

	const formatValue = (metric: Metric, item: Item) => {
		const result = item.result;
		if (!result) return tc("noData");
		if (metric.format === "date")
			return displayMonth(result.lastPaymentDate, locale);
		const value = metric.value(result);
		if (value === null) return tc("noData");
		if (metric.format === "currency") return formatCurrency(value);
		if (metric.format === "percent") return formatPercent(value, locale, 2);
		return String(value);
	};

	const bestIndex = (metric: Metric) => {
		if (!metric.rank || valid.length < 2) return -1;
		let best = -1;
		let bestValue = Number.POSITIVE_INFINITY;
		items.forEach((item, index) => {
			const value = item.result ? metric.value(item.result) : null;
			if (value !== null && value < bestValue - 0.005) {
				bestValue = value;
				best = index;
			}
		});
		return best;
	};

	return (
		<section className="card panel">
			<div className="card-body p-4 sm:p-5 gap-3">
				<h2 className="card-title text-lg">{t("comparison.title")}</h2>
				<div className="overflow-x-auto">
					<table className="table table-sm">
						<thead>
							<tr>
								<th />
								{items.map((item, index) => (
									<th key={item.scenario.id} className="text-right">
										<span className="inline-flex items-center gap-1.5">
											<span
												className="w-2.5 h-2.5 rounded-full"
												style={{ background: scenarioColor(index) }}
												aria-hidden
											/>
											{item.name}
										</span>
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{METRICS.map((metric) => {
								const best = bestIndex(metric);
								return (
									<tr key={metric.id} className="hover:bg-base-200">
										<th className="font-medium text-base-content/70 whitespace-nowrap">
											{t(`results.${metric.id}`)}
										</th>
										{items.map((item, index) => (
											<td
												key={item.scenario.id}
												className={`text-right font-mono whitespace-nowrap ${best === index ? "font-bold text-success" : ""}`}
											>
												{best === index && (
													<span className="sr-only">
														{t("comparison.best")}{" "}
													</span>
												)}
												{formatValue(metric, item)}
											</td>
										))}
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
}
