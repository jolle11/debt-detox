"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useCurrency } from "@/hooks/useCurrency";
import { useUrlState } from "@/hooks/useUrlState";
import { type BreakdownGroup, calculateBreakdown } from "@/lib/metrics";
import type { Debt, Payment } from "@/lib/types";

interface DebtBreakdownProps {
	debts: Debt[];
	payments: Payment[];
}

const GROUPS: BreakdownGroup[] = ["debt", "entity"];

export default function DebtBreakdown({ debts, payments }: DebtBreakdownProps) {
	const t = useTranslations("metrics.breakdown");
	const { formatCurrency, formatPercent } = useCurrency();
	const [group, setGroup] = useUrlState("group", GROUPS, "debt");
	const rows = useMemo(
		() => calculateBreakdown(debts, payments, group),
		[debts, payments, group],
	);
	const total = rows.reduce((sum, row) => sum + row.remaining, 0);

	return (
		<section className="card panel">
			<div className="card-body p-4 sm:p-5 gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="card-title text-lg">{t("title")}</h2>
					<SegmentedControl
						label={t("title")}
						options={GROUPS.map((id) => ({ id, label: t(id) }))}
						value={group}
						onChange={setGroup}
					/>
				</div>

				{rows.length === 0 ? (
					<p className="text-sm text-base-content/70">{t("empty")}</p>
				) : (
					<ul className="space-y-3 max-h-80 overflow-y-auto">
						{rows.map((row) => {
							const percent = (row.remaining / total) * 100;
							return (
								<li key={row.key}>
									<div className="flex items-baseline justify-between gap-3 text-sm">
										<span className="min-w-0 truncate">
											{row.label || t("noEntity")}
										</span>
										<span className="shrink-0 font-medium">
											<PrivateAmount>
												{formatCurrency(row.remaining)}
											</PrivateAmount>
											<span className="ml-2 font-normal text-base-content/70">
												{formatPercent(percent)}
											</span>
										</span>
									</div>
									<div className="mt-1 h-2 rounded-full bg-base-200">
										<div
											className="h-full rounded-full bg-primary"
											style={{ width: `${percent}%` }}
										/>
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</section>
	);
}
