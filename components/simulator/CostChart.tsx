"use client";

import { CoinsIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { SimulationResult } from "@/lib/financingSimulator";
import { scenarioColor } from "./scenarioColors";

interface Series {
	id: string;
	name: string;
	index: number;
	result: SimulationResult;
	downPayment: number;
}

/** What each offer really costs: capital, interest and fees side by side. */
export default function CostChart({
	series,
	formatCurrency,
}: {
	series: Series[];
	formatCurrency: (value: number) => string;
}) {
	const t = useTranslations("financingSimulator.charts");
	if (series.length === 0) return null;

	const totals = series.map((s) => s.downPayment + s.result.totalPaid);
	const max = Math.max(...totals);
	const parts = (s: Series) => [
		{ id: "downPayment", value: s.downPayment, opacity: 0.35 },
		{ id: "capital", value: s.result.financed, opacity: 0.7 },
		{ id: "interest", value: s.result.interest, opacity: 1 },
		{ id: "fee", value: s.result.totalCost - s.result.interest, opacity: 1 },
	];

	return (
		<section className="card bg-base-100 border border-base-300">
			<div className="card-body p-4 sm:p-6 gap-4">
				<div>
					<h2 className="card-title text-lg">
						<CoinsIcon className="w-5 h-5" />
						{t("costTitle")}
					</h2>
					<p className="text-sm text-base-content/60">{t("costSubtitle")}</p>
				</div>

				<div className="space-y-4">
					{series.map((s, i) => (
						<div key={s.id} className="space-y-1">
							<div className="flex justify-between text-sm gap-2">
								<span className="font-medium truncate">{s.name}</span>
								<span className="text-base-content/70 whitespace-nowrap">
									{formatCurrency(totals[i])}
								</span>
							</div>
							<div
								className="flex h-6 rounded-md overflow-hidden bg-base-200"
								style={{ width: `${Math.max(8, (totals[i] / max) * 100)}%` }}
							>
								{parts(s)
									.filter((part) => part.value > 0.005)
									.map((part) => (
										<div
											key={part.id}
											className="h-full"
											title={`${t(part.id)}: ${formatCurrency(part.value)}`}
											style={{
												width: `${(part.value / totals[i]) * 100}%`,
												background:
													part.id === "fee"
														? "var(--color-error)"
														: scenarioColor(s.index),
												opacity: part.opacity,
												backgroundImage:
													part.id === "interest"
														? "repeating-linear-gradient(45deg, transparent 0 4px, color-mix(in oklab, var(--color-base-100) 35%, transparent) 4px 6px)"
														: undefined,
											}}
										/>
									))}
							</div>
							<div className="text-xs text-base-content/60">
								{t("interestShare", {
									amount: formatCurrency(s.result.totalCost),
									percent: s.result.costPercent.toLocaleString(undefined, {
										maximumFractionDigits: 1,
									}),
								})}
							</div>
						</div>
					))}
				</div>

				<div className="flex flex-wrap gap-4 text-xs text-base-content/70">
					{[
						{ id: "downPayment", style: { opacity: 0.35 } },
						{ id: "capital", style: { opacity: 0.7 } },
						{
							id: "interest",
							style: {
								backgroundImage:
									"repeating-linear-gradient(45deg, transparent 0 4px, color-mix(in oklab, var(--color-base-100) 35%, transparent) 4px 6px)",
							},
						},
						{ id: "fee", style: { background: "var(--color-error)" } },
					].map((legend) => (
						<span key={legend.id} className="inline-flex items-center gap-1.5">
							<span
								className="w-3 h-3 rounded-sm bg-base-content/60"
								style={legend.style}
							/>
							{t(legend.id)}
						</span>
					))}
				</div>
			</div>
		</section>
	);
}
