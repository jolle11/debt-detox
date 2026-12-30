"use client";

import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SkeletonStrategy from "@/components/ui/skeletons/SkeletonStrategy";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { useUrlState } from "@/hooks/useUrlState";
import { Link } from "@/i18n/routing";
import { displayMonth } from "@/lib/dateOnly";
import { comparePayoffStrategies } from "@/lib/payoffStrategy";

const STRATEGIES = ["snowball", "avalanche"] as const;

export default function PayoffPlanner() {
	const t = useTranslations("strategy");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const { debts, isLoading, error } = useDebtsContext();
	const { payments, isLoading: paymentsLoading } = usePayments();
	const [extraText, setExtraText] = useState("100");
	const [selected, setSelected] = useUrlState("plan", STRATEGIES, "snowball");
	const extra = useDeferredValue(
		Math.max(0, Number.parseFloat(extraText) || 0),
	);
	const comparison = useMemo(
		() => comparePayoffStrategies(debts, payments, extra),
		[debts, payments, extra],
	);

	if (isLoading || paymentsLoading) return <SkeletonStrategy />;
	if (error) {
		return (
			<div role="alert" className="alert alert-error">
				{error}
			</div>
		);
	}

	const heading = (
		<div>
			<h1 className="text-2xl font-bold">{t("title")}</h1>
			<p className="text-sm text-base-content/70">{t("subtitle")}</p>
		</div>
	);
	if (!comparison) {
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

	const { baseline, withoutRate } = comparison;
	const formatMonth = (period: string) => displayMonth(period, locale);

	return (
		<div className="space-y-4">
			{heading}

			<div className="card panel">
				<div className="card-body p-4 sm:p-5 gap-3">
					<label className="form-control max-w-xs">
						<span className="label-text mb-1 font-medium">{t("extra")}</span>
						<input
							type="number"
							inputMode="decimal"
							lang={locale}
							min="0"
							step="10"
							className="input input-bordered w-full"
							value={extraText}
							onChange={(event) => setExtraText(event.target.value)}
						/>
					</label>
					<p className="text-sm text-base-content/70">{t("rollover")}</p>
					<p className="text-sm">
						{t("baseline", { date: formatMonth(baseline.period) })}
					</p>
					{baseline.interest > 0 && (
						<p className="text-sm">
							{t("interest")}:{" "}
							<PrivateAmount>{formatCurrency(baseline.interest)}</PrivateAmount>
						</p>
					)}
				</div>
			</div>

			<fieldset className="grid gap-4 md:grid-cols-2">
				<legend className="sr-only">{t("title")}</legend>
				{STRATEGIES.map((id) => {
					const result = comparison[id];
					const monthsSaved = baseline.lastMonth - result.lastMonth;
					const interestSaved = baseline.interest - result.interest;
					return (
						<label
							key={id}
							className={`card panel cursor-pointer ${selected === id ? "ring-2 ring-base-content" : "hover:bg-base-200"}`}
						>
							<div className="card-body p-4 sm:p-5 gap-2">
								<div className="flex items-center gap-2">
									<input
										type="radio"
										name="strategy"
										className="radio radio-sm"
										checked={selected === id}
										onChange={() => setSelected(id)}
									/>
									<span className="font-semibold">{t(`${id}.title`)}</span>
								</div>
								<p className="text-sm text-base-content/70">
									{t(`${id}.description`)}
								</p>
								<p className="text-lg font-bold">
									{formatMonth(result.period)}
								</p>
								<p
									className={`text-sm font-medium ${monthsSaved > 0 ? "text-success" : "text-base-content/70"}`}
								>
									{t("monthsSaved", { count: monthsSaved })}
								</p>
								{interestSaved > 0.005 && (
									<p className="text-sm font-medium text-success">
										{t("interestSaved")}:{" "}
										<PrivateAmount>
											{formatCurrency(interestSaved)}
										</PrivateAmount>
									</p>
								)}
							</div>
						</label>
					);
				})}
			</fieldset>

			<div className="card panel">
				<div className="card-body p-4 sm:p-5">
					<h2 className="card-title text-lg">{t("order")}</h2>
					<ol>
						{comparison[selected].steps.map((step, index) => (
							<li
								key={step.id}
								className="relative -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-base-200"
							>
								<span className="w-5 text-base-content/70 tabular-nums">
									{index + 1}
								</span>
								<Link
									href={`/debt/${step.id}`}
									className="min-w-0 flex-1 truncate font-medium after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2"
								>
									{step.name}
								</Link>
								<span className="text-sm text-base-content/70">
									{formatMonth(step.period)}
								</span>
							</li>
						))}
					</ol>
				</div>
			</div>

			<p className="text-xs text-base-content/70">
				{withoutRate > 0 && `${t("withoutRate", { count: withoutRate })} `}
				{t("disclaimer")}
			</p>
		</div>
	);
}
