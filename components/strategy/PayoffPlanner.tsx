"use client";

import { MountainsIcon, SnowflakeIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SkeletonDebtsList from "@/components/ui/skeletons/SkeletonDebtsList";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { Link } from "@/i18n/routing";
import { displayDateOnly } from "@/lib/dateOnly";
import {
	comparePayoffStrategies,
	type PayoffStrategy,
} from "@/lib/payoffStrategy";

const STRATEGIES: Array<{ id: PayoffStrategy; icon: typeof SnowflakeIcon }> = [
	{ id: "snowball", icon: SnowflakeIcon },
	{ id: "avalanche", icon: MountainsIcon },
];

export default function PayoffPlanner() {
	const t = useTranslations("strategy");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const { debts, isLoading, error } = useDebtsContext();
	const { payments, isLoading: paymentsLoading } = usePayments();
	const [extraText, setExtraText] = useState("100");
	const [selected, setSelected] = useState<PayoffStrategy>("snowball");
	const extra = useDeferredValue(
		Math.max(0, Number.parseFloat(extraText) || 0),
	);
	const comparison = useMemo(
		() => comparePayoffStrategies(debts, payments, extra),
		[debts, payments, extra],
	);

	if (isLoading || paymentsLoading) return <SkeletonDebtsList />;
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
			<p className="text-sm text-base-content/60">{t("subtitle")}</p>
		</div>
	);
	if (!comparison) {
		return (
			<div className="space-y-4">
				{heading}
				<div className="card bg-base-100 border border-base-300">
					<div className="card-body items-center text-center">
						<p className="text-base-content/70">{t("empty")}</p>
						<Link href="/dashboard" className="btn btn-primary btn-sm">
							{t("backToDashboard")}
						</Link>
					</div>
				</div>
			</div>
		);
	}

	const { baseline, withoutRate } = comparison;
	const formatMonth = (period: string) =>
		displayDateOnly(`${period}-01`, locale, { month: "long", year: "numeric" });

	return (
		<div className="space-y-4">
			{heading}

			<div className="card bg-base-100 border border-base-300">
				<div className="card-body p-4 gap-3">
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
					<p className="text-sm text-base-content/60">{t("rollover")}</p>
					<p className="text-sm">
						{t("baseline", { date: formatMonth(baseline.period) })}
						{baseline.interest > 0 && (
							<>
								{" · "}
								{t("interest")}:{" "}
								<PrivateAmount>
									{formatCurrency(baseline.interest)}
								</PrivateAmount>
							</>
						)}
					</p>
				</div>
			</div>

			<fieldset className="grid gap-4 md:grid-cols-2">
				<legend className="sr-only">{t("title")}</legend>
				{STRATEGIES.map(({ id, icon: Icon }) => {
					const result = comparison[id];
					const monthsSaved = baseline.lastMonth - result.lastMonth;
					const interestSaved = baseline.interest - result.interest;
					return (
						<label
							key={id}
							className={`card cursor-pointer border bg-base-100 transition-colors ${selected === id ? "border-primary" : "border-base-300 hover:border-primary/40"}`}
						>
							<div className="card-body p-4 gap-2">
								<div className="flex items-center gap-2">
									<input
										type="radio"
										name="strategy"
										className="radio radio-primary radio-sm"
										checked={selected === id}
										onChange={() => setSelected(id)}
									/>
									<Icon className="w-5 h-5 text-primary" aria-hidden="true" />
									<span className="text-lg font-semibold">
										{t(`${id}.title`)}
									</span>
								</div>
								<p className="text-sm text-base-content/60">
									{t(`${id}.description`)}
								</p>
								<p className="text-xl font-bold first-letter:uppercase">
									{formatMonth(result.period)}
								</p>
								<p
									className={`text-sm font-medium ${monthsSaved > 0 ? "text-success" : "text-base-content/60"}`}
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

			<div className="card bg-base-100 border border-base-300">
				<div className="card-body p-4">
					<h2 className="card-title text-lg">{t("order")}</h2>
					<ol className="space-y-2">
						{comparison[selected].steps.map((step, index) => (
							<li key={step.id} className="flex items-center gap-3">
								<span className="badge badge-primary badge-sm tabular-nums">
									{index + 1}
								</span>
								<Link
									href={`/debt/${step.id}`}
									className="min-w-0 flex-1 truncate font-medium hover:text-primary hover:underline"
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

			<p className="text-xs text-base-content/60">
				{withoutRate > 0 && `${t("withoutRate", { count: withoutRate })} `}
				{t("disclaimer")}
			</p>
		</div>
	);
}
