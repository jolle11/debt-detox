"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { useElementWidth } from "@/hooks/useElementWidth";
import { useUrlState } from "@/hooks/useUrlState";
import { displayMonth } from "@/lib/dateOnly";
import { calculateDebtEvolution } from "@/lib/debtEvolution";
import {
	calculateDebtStarts,
	filterEvolutionRange,
	niceMax,
	yearTickIndexes,
} from "@/lib/metrics";
import type { Debt, Payment } from "@/lib/types";

interface DebtEvolutionChartProps {
	debts: Debt[];
	payments: Payment[];
}

const HEIGHT = 240;
const PAD = { top: 16, right: 16, bottom: 28, left: 64 };
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;

const RANGES = ["all", "3y", "1y"] as const;
const RANGE_MONTHS = { all: null, "3y": 36, "1y": 12 } as const;
const RANGE_LABELS = {
	all: "rangeAll",
	"3y": "range3y",
	"1y": "range1y",
} as const;

export default function DebtEvolutionChart({
	debts,
	payments,
}: DebtEvolutionChartProps) {
	const t = useTranslations("metrics.evolution");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const [hover, setHover] = useState<number | null>(null);
	const { user } = useAuth();
	const hideAmounts = user?.hide_amounts === true;

	const [range, setRange] = useUrlState("range", RANGES, "all");
	const [chartRef, width] = useElementWidth(720);

	const points = useMemo(
		() =>
			filterEvolutionRange(
				calculateDebtEvolution(debts, payments),
				RANGE_MONTHS[range],
			),
		[debts, payments, range],
	);
	const starts = useMemo(() => calculateDebtStarts(debts), [debts]);

	if (points.length < 2) return null;

	const plotW = width - PAD.left - PAD.right;
	const max = niceMax(Math.max(...points.map((p) => p.remaining)));
	const x = (i: number) => PAD.left + (i / (points.length - 1)) * plotW;
	const y = (value: number) => PAD.top + PLOT_H - (value / max) * PLOT_H;
	const path = (from: number, to: number) =>
		points
			.slice(from, to + 1)
			.map((p, i) => `${i === 0 ? "M" : "L"}${x(from + i)},${y(p.remaining)}`)
			.join(" ");

	const lastActual = points.findLastIndex((p) => !p.projected);
	const hasProjection = lastActual < points.length - 1;
	const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
	const compact = new Intl.NumberFormat(locale, {
		notation: "compact",
		maximumFractionDigits: 1,
	});
	const monthLabel = (period: string) => displayMonth(period, locale);
	const yearTicks = yearTickIndexes(
		points.map((p) => p.period),
		plotW / (points.length - 1),
	);

	const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const ratio = ((event.clientX - rect.left) / rect.width) * width;
		const index = Math.round(
			((ratio - PAD.left) / plotW) * (points.length - 1),
		);
		setHover(Math.min(points.length - 1, Math.max(0, index)));
	};

	// Clamped: the range can shrink the series while the pointer is still over it.
	const hoverIndex = hover === null ? null : Math.min(hover, points.length - 1);
	const hovered = hoverIndex === null ? null : points[hoverIndex];
	const markers = points
		.map((p, i) => ({ p, i }))
		.filter(({ p, i }) => i > 0 && starts.has(p.period));

	return (
		<section className="card panel">
			<div className="card-body p-4 sm:p-5 gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="card-title text-lg">{t("title")}</h2>
					<SegmentedControl
						label={t("title")}
						options={RANGES.map((id) => ({ id, label: t(RANGE_LABELS[id]) }))}
						value={range}
						onChange={setRange}
					/>
				</div>
				<div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
					<span className="flex items-center gap-1.5">
						<svg width="20" height="4" aria-hidden="true">
							<line
								x1="0"
								y1="2"
								x2="20"
								y2="2"
								stroke="var(--color-primary)"
								strokeWidth="2"
							/>
						</svg>
						{t("actual")}
					</span>
					{hasProjection && (
						<span className="flex items-center gap-1.5">
							<svg width="20" height="4" aria-hidden="true">
								<line
									x1="0"
									y1="2"
									x2="20"
									y2="2"
									stroke="var(--color-primary)"
									strokeWidth="2"
									strokeDasharray="4 3"
								/>
							</svg>
							{t("projected")}
						</span>
					)}
					{markers.length > 0 && (
						<span className="flex items-center gap-1.5">
							<svg width="10" height="10" aria-hidden="true">
								<circle
									cx="5"
									cy="5"
									r="4"
									fill="var(--color-base-100)"
									stroke="var(--color-primary)"
									strokeWidth="2"
								/>
							</svg>
							{t("newDebt")}
						</span>
					)}
				</div>

				<div ref={chartRef} className="relative">
					<svg
						viewBox={`0 0 ${width} ${HEIGHT}`}
						height={HEIGHT}
						className="w-full touch-pan-y select-none"
						role="img"
						aria-label={t("title")}
						onPointerMove={onPointerMove}
						onPointerLeave={() => setHover(null)}
					>
						{ticks.map((value) => (
							<g key={value}>
								<line
									x1={PAD.left}
									x2={width - PAD.right}
									y1={y(value)}
									y2={y(value)}
									stroke="currentColor"
									className="text-base-content/10"
								/>
								<text
									x={PAD.left - 8}
									y={y(value)}
									textAnchor="end"
									dominantBaseline="middle"
									className="fill-base-content/70 text-xs"
								>
									{hideAmounts ? "••" : compact.format(value)}
								</text>
							</g>
						))}
						{yearTicks.map((i) => (
							<text
								key={points[i].period}
								x={x(i)}
								y={HEIGHT - 8}
								textAnchor="middle"
								className="fill-base-content/70 text-xs"
							>
								{points[i].period.slice(0, 4)}
							</text>
						))}

						{lastActual >= 0 && (
							<>
								<path
									d={`${path(0, lastActual)} L${x(lastActual)},${y(0)} L${x(0)},${y(0)} Z`}
									fill="var(--color-primary)"
									opacity="0.08"
								/>
								<path
									d={path(0, lastActual)}
									fill="none"
									stroke="var(--color-primary)"
									strokeWidth="2"
									strokeLinejoin="round"
								/>
							</>
						)}
						{hasProjection && (
							<path
								d={path(Math.max(lastActual, 0), points.length - 1)}
								fill="none"
								stroke="var(--color-primary)"
								strokeWidth="2"
								strokeDasharray="5 4"
								strokeLinejoin="round"
							/>
						)}
						{lastActual >= 0 && (
							<circle
								cx={x(lastActual)}
								cy={y(points[lastActual].remaining)}
								r="4"
								fill="var(--color-primary)"
								stroke="var(--color-base-100)"
								strokeWidth="2"
							/>
						)}
						{markers.map(({ p, i }) => (
							<circle
								key={p.period}
								cx={x(i)}
								cy={y(p.remaining)}
								r="4"
								fill="var(--color-base-100)"
								stroke="var(--color-primary)"
								strokeWidth="2"
							/>
						))}

						{hoverIndex !== null && (
							<g pointerEvents="none">
								<line
									x1={x(hoverIndex)}
									x2={x(hoverIndex)}
									y1={PAD.top}
									y2={PAD.top + PLOT_H}
									stroke="currentColor"
									className="text-base-content/30"
								/>
								<circle
									cx={x(hoverIndex)}
									cy={y(points[hoverIndex].remaining)}
									r="5"
									fill="var(--color-primary)"
									stroke="var(--color-base-100)"
									strokeWidth="2"
								/>
							</g>
						)}
					</svg>

					{hovered && hoverIndex !== null && (
						<div
							className="absolute top-0 pointer-events-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs shadow-md"
							style={{
								left: `${(x(hoverIndex) / width) * 100}%`,
								transform:
									hoverIndex > points.length / 2
										? "translateX(calc(-100% - 8px))"
										: "translateX(8px)",
							}}
						>
							<div className="text-base-content/70">
								{monthLabel(hovered.period)}
								{hovered.projected && (
									<span className="ml-2">{t("projected")}</span>
								)}
							</div>
							<div className="font-semibold text-base-content">
								<PrivateAmount>
									{formatCurrency(hovered.remaining)}
								</PrivateAmount>
							</div>
							{hoverIndex > 0 && starts.has(hovered.period) && (
								<div className="max-w-48 text-base-content/70">
									{t("newDebtNames", {
										names: starts.get(hovered.period)?.join(", ") ?? "",
									})}
								</div>
							)}
						</div>
					)}
				</div>

				<details className="text-sm">
					<summary className="cursor-pointer text-base-content/70">
						{t("showTable")}
					</summary>
					<div className="max-h-64 overflow-y-auto mt-2">
						<table className="table table-xs">
							<thead>
								<tr>
									<th>{t("month")}</th>
									<th className="text-right">{t("remaining")}</th>
								</tr>
							</thead>
							<tbody>
								{points.map((p) => (
									<tr key={p.period}>
										<td>
											{monthLabel(p.period)}
											{p.projected && (
												<span className="ml-2 text-base-content/70">
													{t("projected")}
												</span>
											)}
										</td>
										<td className="text-right">
											<PrivateAmount>
												{formatCurrency(p.remaining)}
											</PrivateAmount>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</details>
			</div>
		</section>
	);
}
