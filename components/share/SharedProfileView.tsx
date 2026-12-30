"use client";

import { useLocale, useTranslations } from "next-intl";
import BrandLogo from "@/components/ui/BrandLogo";
import type { SharedProfileData } from "@/lib/shareData";
import {
	formatSharedAmount,
	getFormattingLocale,
} from "@/lib/sharedPresentation";
import ProgressBar from "./ProgressBar";

export default function SharedProfileView({
	data,
}: {
	data: SharedProfileData;
}) {
	const t = useTranslations("share.profile");
	const locale = getFormattingLocale(useLocale());
	const { amounts, show, active = [], completed = [] } = data;
	const completedCount = data.completed_count ?? 0;
	const money = (amount: number) =>
		formatSharedAmount(amount, data.currency, locale);
	const summaryParts = [
		t("activeSummary", { count: data.active_count }),
		...(completedCount > 0
			? [t("completedSummary", { count: completedCount })]
			: []),
	];

	return (
		<div className="py-6 space-y-4">
			{/* Header */}
			<div className="text-center">
				<p className="text-sm text-base-content/70 mb-2">
					<BrandLogo small markClassName="h-5 w-5 shrink-0" />
				</p>
				<h1 className="text-2xl font-bold">
					{data.name || t("titleFallback")}
				</h1>
				<p className="mt-1 flex justify-center gap-4 text-base-content/70">
					{summaryParts.map((part) => (
						<span key={part}>{part}</span>
					))}
				</p>
			</div>

			{/* Average progress */}
			<div className="card panel">
				<div className="card-body p-4">
					<h2 className="card-title text-lg">{t("globalProgress")}</h2>
					<ProgressBar percentage={data.average_progress} locale={locale} />
				</div>
			</div>

			{/* Summary stats */}
			{amounts && (
				<div className="grid grid-cols-2 gap-3">
					<div className="panel p-4">
						<div className="mb-1 text-sm text-base-content/70">
							{t("pendingDebt")}
						</div>
						<div className="font-mono text-lg font-bold">
							{money(amounts.remaining)}
						</div>
					</div>
					<div className="panel p-4">
						<div className="mb-1 text-sm text-base-content/70">
							{t("monthlyPayment")}
						</div>
						<div className="font-mono text-lg font-bold">
							{money(amounts.monthly)}
						</div>
					</div>
					<div className="panel p-4">
						<div className="mb-1 text-sm text-base-content/70">
							{t("totalPaid")}
						</div>
						<div className="font-mono text-lg font-bold">
							{money(amounts.paid)}
						</div>
					</div>
					<div className="panel p-4">
						<div className="mb-1 text-sm text-base-content/70">
							{t("originalDebt")}
						</div>
						<div className="font-mono text-lg font-bold">
							{money(amounts.total)}
						</div>
					</div>
				</div>
			)}

			{/* Quick stats without amounts */}
			{!amounts && (
				<div className="grid grid-cols-2 gap-3">
					<div className="panel p-4">
						<div className="mb-1 text-sm text-base-content/70">
							{t("active")}
						</div>
						<div className="text-lg font-bold">{data.active_count}</div>
					</div>
					{show.completed && (
						<div className="panel p-4">
							<div className="mb-1 text-sm text-base-content/70">
								{t("completed")}
							</div>
							<div className="text-lg font-bold">{completedCount}</div>
						</div>
					)}
				</div>
			)}

			{/* Completed stats */}
			{amounts && completedCount > 0 && (
				<div className="card panel">
					<div className="card-body p-4">
						<div className="flex items-center gap-2 mb-2">
							<h2 className="font-bold text-lg">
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
				<div className="card panel">
					<div className="card-body p-4">
						<h2 className="card-title text-lg">{t("activeFinancing")}</h2>
						<div className="divide-y divide-base-300">
							{active.map((debt, index) => {
								const { progress } = debt;
								return (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
										key={index}
										className="py-3"
									>
										<div className="flex justify-between items-start mb-2">
											<div>
												<div className="font-medium">{debt.name}</div>
												<div className="text-sm text-base-content/70">
													{debt.entity}
												</div>
											</div>
											{debt.remaining !== undefined && (
												<div className="text-right">
													<div className="font-mono text-sm font-bold">
														{money(debt.remaining)}
													</div>
													<div className="text-xs text-base-content/70">
														{t("pendingShort")}
													</div>
												</div>
											)}
										</div>
										<ProgressBar
											percentage={progress.percentage}
											locale={locale}
										/>
										{amounts && (
											<div className="flex justify-between text-xs text-base-content/70 mt-1">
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
				<div className="card panel">
					<div className="card-body p-4">
						<h2 className="card-title text-lg">{t("completedFinancing")}</h2>
						<div className="divide-y divide-base-300">
							{completed.map((debt, index) => (
								<div
									// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
									key={index}
									className="py-3"
								>
									<div className="flex justify-between items-center">
										<div>
											<div className="font-medium">{debt.name}</div>
											<div className="text-sm text-base-content/70">
												{debt.entity}
											</div>
										</div>
										<div className="flex items-center gap-2">
											{debt.total !== undefined && (
												<span className="font-mono text-sm font-bold">
													{money(debt.total)}
												</span>
											)}
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
