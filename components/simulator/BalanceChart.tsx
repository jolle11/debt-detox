"use client";

import { ChartLineDownIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { SimulationResult } from "@/lib/financingSimulator";
import { niceMax } from "@/lib/metrics";
import { scenarioColor } from "./scenarioColors";

interface Series {
	id: string;
	name: string;
	index: number;
	result: SimulationResult;
}

const WIDTH = 720;
const HEIGHT = 260;
const PAD = { top: 16, right: 16, bottom: 28, left: 56 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;

/** Outstanding capital month by month, one line per scenario. */
export default function BalanceChart({
	series,
	formatCurrency,
}: {
	series: Series[];
	formatCurrency: (value: number) => string;
}) {
	const t = useTranslations("financingSimulator.charts");
	const locale = useLocale();
	const [hover, setHover] = useState<number | null>(null);
	if (series.length === 0) return null;

	const months = Math.max(...series.map((s) => s.result.rows.length));
	const max = niceMax(Math.max(...series.map((s) => s.result.financed)));
	const x = (month: number) => PAD.left + (month / months) * PLOT_W;
	const y = (value: number) => PAD.top + PLOT_H - (value / max) * PLOT_H;
	const compact = new Intl.NumberFormat(locale, {
		notation: "compact",
		maximumFractionDigits: 1,
	});
	const balanceAt = (s: Series, month: number) =>
		month === 0 ? s.result.financed : (s.result.rows[month - 1]?.balance ?? 0);
	const yearStep = months > 120 ? 24 : 12;

	const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const ratio = ((event.clientX - rect.left) / rect.width) * WIDTH;
		const month = Math.round(((ratio - PAD.left) / PLOT_W) * months);
		setHover(Math.min(months, Math.max(0, month)));
	};

	return (
		<section className="card bg-base-100 border border-base-300">
			<div className="card-body p-4 sm:p-6 gap-3">
				<div>
					<h2 className="card-title text-lg">
						<ChartLineDownIcon className="w-5 h-5" />
						{t("balanceTitle")}
					</h2>
					<p className="text-sm text-base-content/60">{t("balanceSubtitle")}</p>
				</div>
				<div className="relative">
					<svg
						viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
						className="w-full h-auto touch-none select-none"
						role="img"
						aria-label={t("balanceTitle")}
						onPointerMove={onPointerMove}
						onPointerLeave={() => setHover(null)}
					>
						{[0, 0.25, 0.5, 0.75, 1].map((f) => (
							<g key={f}>
								<line
									x1={PAD.left}
									x2={WIDTH - PAD.right}
									y1={y(f * max)}
									y2={y(f * max)}
									stroke="currentColor"
									className="text-base-content/10"
								/>
								<text
									x={PAD.left - 8}
									y={y(f * max)}
									textAnchor="end"
									dominantBaseline="middle"
									className="fill-base-content/60 text-[11px]"
								>
									{compact.format(f * max)}
								</text>
							</g>
						))}
						{Array.from(
							{ length: Math.floor(months / yearStep) + 1 },
							(_, i) => i * yearStep,
						).map((month) => (
							<text
								key={month}
								x={x(month)}
								y={HEIGHT - 8}
								textAnchor="middle"
								className="fill-base-content/60 text-[11px]"
							>
								{t("monthTick", { month })}
							</text>
						))}
						{series.map((s) => {
							const points = Array.from(
								{ length: s.result.rows.length + 1 },
								(_, month) => `${x(month)},${y(balanceAt(s, month))}`,
							);
							const area = `M${x(0)},${y(0)} L${points.join(" L")} L${x(s.result.rows.length)},${y(0)} Z`;
							return (
								<g key={s.id}>
									<path
										d={area}
										fill={scenarioColor(s.index)}
										opacity={series.length === 1 ? 0.15 : 0.05}
									/>
									<polyline
										points={points.join(" ")}
										fill="none"
										stroke={scenarioColor(s.index)}
										strokeWidth={2.5}
										strokeLinejoin="round"
									/>
								</g>
							);
						})}
						{hover !== null && (
							<line
								x1={x(hover)}
								x2={x(hover)}
								y1={PAD.top}
								y2={PAD.top + PLOT_H}
								stroke="currentColor"
								className="text-base-content/30"
								strokeDasharray="4 4"
							/>
						)}
						{hover !== null &&
							series.map((s) =>
								hover <= s.result.rows.length ? (
									<circle
										key={s.id}
										cx={x(hover)}
										cy={y(balanceAt(s, hover))}
										r={4}
										fill={scenarioColor(s.index)}
										stroke="var(--color-base-100)"
										strokeWidth={2}
									/>
								) : null,
							)}
					</svg>

					{hover !== null && (
						<div
							className="absolute top-0 pointer-events-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs shadow-md space-y-0.5"
							style={{
								left: `${(x(hover) / WIDTH) * 100}%`,
								transform:
									hover > months / 2
										? "translateX(calc(-100% - 8px))"
										: "translateX(8px)",
							}}
						>
							<div className="text-base-content/60">
								{t("monthLabel", { month: hover })}
							</div>
							{series.map((s) => (
								<div key={s.id} className="flex items-center gap-2">
									<span
										className="w-2 h-2 rounded-full"
										style={{ background: scenarioColor(s.index) }}
									/>
									<span className="text-base-content/70">{s.name}</span>
									<span className="font-semibold ml-auto pl-2">
										{formatCurrency(balanceAt(s, hover))}
									</span>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
