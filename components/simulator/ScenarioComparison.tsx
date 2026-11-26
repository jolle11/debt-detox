"use client";

import { TrophyIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import type {
	SimulationResult,
	SimulationScenario,
} from "@/lib/financingSimulator";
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
	const locale = useLocale();
	const valid = items.filter((item) => item.result);

	const formatValue = (metric: Metric, item: Item) => {
		const result = item.result;
		if (!result) return "—";
		if (metric.format === "date")
			return new Date(`${result.lastPaymentDate}T00:00:00`).toLocaleDateString(
				locale,
				{ month: "short", year: "numeric" },
			);
		const value = metric.value(result);
		if (value === null) return "—";
		if (metric.format === "currency") return formatCurrency(value);
		if (metric.format === "percent")
			return `${value.toLocaleString(locale, { maximumFractionDigits: 2 })} %`;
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
		<section className="card bg-base-100 border border-base-300">
			<div className="card-body p-4 sm:p-6 gap-3">
				<div>
					<h2 className="card-title text-lg">{t("comparison.title")}</h2>
					<p className="text-sm text-base-content/60">
						{t("comparison.subtitle")}
					</p>
				</div>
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
									<tr key={metric.id}>
										<th className="font-medium text-base-content/70 whitespace-nowrap">
											{t(`results.${metric.id}`)}
										</th>
										{items.map((item, index) => (
											<td
												key={item.scenario.id}
												className={`text-right whitespace-nowrap ${best === index ? "font-bold text-success" : ""}`}
											>
												{best === index && (
													<TrophyIcon
														className="inline w-3.5 h-3.5 mr-1 -mt-0.5"
														aria-label={t("comparison.best")}
													/>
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
