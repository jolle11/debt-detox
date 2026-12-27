"use client";

import {
	CheckCircleIcon,
	CreditCardIcon,
	TargetIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import BrandLogo from "@/components/ui/BrandLogo";
import type { SharedProfileData } from "@/lib/shareData";
import {
	getFormattingLocale,
	resolveSharedCurrency,
} from "@/lib/sharedPresentation";
import ProgressBar from "./ProgressBar";

export default function SharedProfileView({
	data,
}: {
	data: SharedProfileData;
}) {
	const t = useTranslations("share.profile");
	const tShare = useTranslations("share");
	const locale = getFormattingLocale(useLocale());
	const { amounts, show, active = [], completed = [] } = data;
	const completedCount = data.completed_count ?? 0;
	const money = (amount: number) =>
		new Intl.NumberFormat(locale, {
			style: "currency",
			currency: resolveSharedCurrency(data.currency),
		}).format(amount);
	const summaryParts = [
		t("activeSummary", { count: data.active_count }),
		...(completedCount > 0
			? [t("completedSummary", { count: completedCount })]
			: []),
	];

	return (
		<div className="py-6 space-y-4">
			{/* Header */}
			<div className="text-center mb-6">
				<p className="text-sm text-base-content/50 mb-2">
					<BrandLogo small markClassName="h-5 w-5 shrink-0" />
				</p>
				<h1 className="text-2xl font-bold">
					{data.name || t("titleFallback")}
				</h1>
				<p className="text-base-content/70 mt-1">{summaryParts.join(" · ")}</p>
			</div>

			{/* Average progress */}
			<div className="card bg-base-100 shadow-sm">
				<div className="card-body p-4">
					<h2 className="card-title text-lg mb-2">
						<TargetIcon className="w-5 h-5" />
						{t("globalProgress")}
					</h2>
					<div className="space-y-4">
						<ProgressBar percentage={data.average_progress} />
						<div className="text-sm text-base-content/70 text-center">
							{t("averageProgressDescription")}
						</div>
					</div>
				</div>
			</div>

			{/* Summary stats */}
			{amounts && (
				<div className="grid grid-cols-2 gap-3">
					<div className="bg-base-100 rounded-xl border border-base-300 p-4">
						<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
							{t("pendingDebt")}
						</div>
						<div className="text-xl font-bold text-warning">
							{money(amounts.remaining)}
						</div>
					</div>
					<div className="bg-base-100 rounded-xl border border-base-300 p-4">
						<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
							{t("monthlyPayment")}
						</div>
						<div className="text-xl font-bold text-secondary">
							{money(amounts.monthly)}
						</div>
					</div>
					<div className="bg-base-100 rounded-xl border border-base-300 p-4">
						<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
							{t("totalPaid")}
						</div>
						<div className="text-xl font-bold text-success">
							{money(amounts.paid)}
						</div>
					</div>
					<div className="bg-base-100 rounded-xl border border-base-300 p-4">
						<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
							{t("originalDebt")}
						</div>
						<div className="text-xl font-bold text-primary">
							{money(amounts.total)}
						</div>
					</div>
				</div>
			)}

			{/* Quick stats without amounts */}
			{!amounts && (
				<div className="grid grid-cols-2 gap-3">
					<div className="bg-base-100 rounded-xl border border-base-300 p-4">
						<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
							{t("active")}
						</div>
						<div className="text-2xl font-bold text-primary">
							{data.active_count}
						</div>
					</div>
					{show.completed && (
						<div className="bg-base-100 rounded-xl border border-base-300 p-4">
							<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
								{t("completed")}
							</div>
							<div className="text-2xl font-bold text-success">
								{completedCount}
							</div>
						</div>
					)}
				</div>
			)}

			{/* Completed stats */}
			{amounts && completedCount > 0 && (
				<div className="card bg-success/10 border-2 border-success/30 shadow-sm">
					<div className="card-body p-4">
						<div className="flex items-center gap-2 mb-2">
							<CheckCircleIcon className="w-5 h-5 text-success" />
							<h2 className="font-bold text-lg text-success">
								{t("completedBannerTitle", {
									count: completedCount,
								})}
							</h2>
						</div>
						<div className="text-sm text-base-content/70">
							{t("totalLiquidated", {
								amount: money(amounts.completed ?? 0),
							})}
						</div>
					</div>
				</div>
			)}

			{/* Debt list */}
			{active.length > 0 && (
				<div className="card bg-base-100 shadow-sm">
					<div className="card-body p-4">
						<h2 className="card-title text-lg mb-3">
							<CreditCardIcon className="w-5 h-5" />
							{t("activeFinancing")}
						</h2>
						<div className="space-y-3">
							{active.map((debt, index) => {
								const { progress } = debt;
								return (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
										key={index}
										className="bg-base-200 rounded-xl border border-base-300 p-3"
									>
										<div className="flex justify-between items-start mb-2">
											<div>
												<div className="font-medium">{debt.name}</div>
												<div className="text-sm text-base-content/60">
													{debt.entity}
												</div>
											</div>
											{debt.remaining !== undefined && (
												<div className="text-right">
													<div className="text-sm font-bold text-warning">
														{money(debt.remaining)}
													</div>
													<div className="text-xs text-base-content/50">
														{t("pendingShort")}
													</div>
												</div>
											)}
										</div>
										<div className="flex items-center gap-3">
											<div className="flex-1">
												<div className="w-full bg-base-300 rounded-full h-2.5">
													<div
														className="bg-primary h-2.5 rounded-full transition-all duration-500"
														style={{
															width: `${Math.max(progress.percentage, 2)}%`,
														}}
													/>
												</div>
											</div>
											<span className="text-sm font-semibold text-primary min-w-[3rem] text-right">
												{progress.percentage}%
											</span>
										</div>
										{amounts && (
											<div className="flex justify-between text-xs text-base-content/50 mt-1">
												<span>
													{t("perMonth", {
														amount: money(debt.monthly ?? 0),
													})}
												</span>
												<span>
													{t("installmentsProgress", {
														paid: progress.paid,
														total: progress.total,
													})}
												</span>
											</div>
										)}
									</div>
								);
							})}
						</div>
					</div>
				</div>
			)}

			{/* Completed debt list */}
			{completed.length > 0 && (
				<div className="card bg-base-100 shadow-sm">
					<div className="card-body p-4">
						<h2 className="card-title text-lg mb-3">
							<CheckCircleIcon className="w-5 h-5 text-success" />
							{t("completedFinancing")}
						</h2>
						<div className="space-y-3">
							{completed.map((debt, index) => (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
									key={index}
									className="bg-success/5 rounded-xl border border-success/20 p-3"
								>
									<div className="flex justify-between items-center">
										<div>
											<div className="font-medium">{debt.name}</div>
											<div className="text-sm text-base-content/60">
												{debt.entity}
											</div>
										</div>
										<div className="flex items-center gap-2">
											{debt.total !== undefined && (
												<span className="text-sm font-bold text-success">
													{money(debt.total)}
												</span>
											)}
											<CheckCircleIcon className="w-5 h-5 text-success" />
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			)}

			{/* Footer branding */}
			<div className="text-center pt-4">
				<p className="text-xs text-base-content/40">
					{tShare("sharedWithBrand")}
				</p>
			</div>
		</div>
	);
}
