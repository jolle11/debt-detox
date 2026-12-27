"use client";

import {
	Calendar,
	CalendarIcon,
	CheckCircle,
	CreditCardIcon,
	FileTextIcon,
	MinusCircle,
	TargetIcon,
	XCircle,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import BrandLogo from "@/components/ui/BrandLogo";
import { displayDateOnly } from "@/lib/dateOnly";
import type { SharedDebtData, SharedInstallment } from "@/lib/shareData";
import {
	getFormattingLocale,
	resolveSharedCurrency,
} from "@/lib/sharedPresentation";
import ProgressBar from "./ProgressBar";

export default function SharedDebtView({ data }: { data: SharedDebtData }) {
	const t = useTranslations("share.debt");
	const tShare = useTranslations("share");
	const tCommon = useTranslations("share.common");
	const locale = getFormattingLocale(useLocale());
	const { amounts, progress } = data;
	const pending = data.installments.filter(
		(row) => row.status === "overdue" || row.status === "pending",
	).length;
	const money = (amount: number) =>
		new Intl.NumberFormat(locale, {
			style: "currency",
			currency: resolveSharedCurrency(data.currency),
		}).format(amount);

	return (
		<div className="py-6 space-y-4">
			{/* Header */}
			<div className="text-center mb-6">
				<p className="text-sm text-base-content/50 mb-2">
					<BrandLogo small markClassName="h-5 w-5 shrink-0" />
				</p>
				<h1 className="text-2xl font-bold">{data.name}</h1>
				{data.entity && (
					<p className="text-base-content/70 mt-1">{data.entity}</p>
				)}
			</div>

			{/* Remaining amount highlight */}
			{amounts && (
				<div className="card bg-warning/10 border-2 border-warning/30 shadow-sm">
					<div className="card-body p-4">
						<div className="flex items-center justify-between">
							<div>
								<div className="text-sm font-medium text-warning uppercase tracking-wide mb-1">
									{t("remainingToPay")}
								</div>
								<div className="text-3xl font-bold text-warning">
									{money(amounts.remaining)}
								</div>
								<div className="text-sm text-base-content/60 mt-1">
									{t("remainingInstallments", {
										count: pending,
									})}
								</div>
							</div>
							<div className="text-right">
								<div className="text-sm text-base-content/60 mb-1">
									{t("outOfTotal")}
								</div>
								<div className="text-lg font-semibold text-base-content/80">
									{money(amounts.total)}
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Progress */}
			<div className="card bg-base-100 shadow-sm">
				<div className="card-body p-4">
					<h2 className="card-title text-lg mb-2">
						<TargetIcon className="w-5 h-5" />
						{t("progress")}
					</h2>

					<div className="space-y-4">
						<ProgressBar percentage={progress.percentage} />

						<div className="flex justify-between items-center">
							<span className="text-lg font-medium">
								{t("installmentsProgress", {
									paid: progress.paid,
									total: progress.total,
								})}
							</span>
							<span className="text-base text-base-content/70">
								{t("remainingCount", {
									count: pending,
								})}
							</span>
						</div>
					</div>
				</div>
			</div>

			{/* Quick stats (conditional on amounts) */}
			{amounts && (
				<div className="grid grid-cols-3 gap-3">
					{[
						{
							label: t("paid"),
							value: money(amounts.paid),
							color: "text-success",
						},
						{
							label: t("installments"),
							value: `${progress.paid}/${progress.total}`,
							color: "text-info",
						},
						{
							label: t("monthly"),
							value: money(amounts.monthly),
							color: "text-secondary",
						},
					].map(({ label, value, color }) => (
						<div
							key={label}
							className="bg-base-100 rounded-xl border border-base-300 p-4"
						>
							<div className="text-sm font-medium text-base-content/60 uppercase tracking-wide mb-1">
								{label}
							</div>
							<div className={`text-xl font-bold ${color}`}>{value}</div>
						</div>
					))}
				</div>
			)}

			{/* Payment details (conditional on amounts) */}
			{amounts && (
				<div className="card bg-base-100 shadow-sm">
					<div className="card-body p-4">
						<h2 className="card-title text-lg mb-3">
							<CreditCardIcon className="w-5 h-5" />
							{t("paymentDetails")}
						</h2>
						<div className="grid grid-cols-2 gap-3">
							<div className="bg-base-200 rounded-xl border border-base-300 p-3">
								<div className="text-sm text-base-content/60 uppercase tracking-wide mb-1">
									{t("installmentsPaid")}
								</div>
								<div className="text-2xl font-bold text-success">
									{progress.paid}
								</div>
								<div className="text-sm text-base-content/70">
									{t("ofInstallments", { count: progress.total })}
								</div>
							</div>
							<div className="bg-base-200 rounded-xl border border-base-300 p-3">
								<div className="text-sm text-base-content/60 uppercase tracking-wide mb-1">
									{t("pending")}
								</div>
								<div className="text-2xl font-bold text-warning">{pending}</div>
								<div className="text-sm text-base-content/70">
									{t("remainingWord")}
								</div>
							</div>
							<div className="bg-base-200 rounded-xl border border-base-300 p-3">
								<div className="text-sm text-base-content/60 uppercase tracking-wide mb-1">
									{t("amountPaid")}
								</div>
								<div className="text-lg font-bold text-success">
									{money(amounts.paid)}
								</div>
							</div>
							<div className="bg-base-200 rounded-xl border border-base-300 p-3">
								<div className="text-sm text-base-content/60 uppercase tracking-wide mb-1">
									{t("amountToPay")}
								</div>
								<div className="text-lg font-bold text-warning">
									{money(amounts.remaining)}
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Structure (conditional on amounts) */}
			{amounts && (
				<div className="card bg-base-100 shadow-sm">
					<div className="card-body p-4">
						<h2 className="card-title text-lg mb-3">
							<FileTextIcon className="w-5 h-5" />
							{t("structure")}
						</h2>
						<div className="space-y-3">
							{amounts.down_payment > 0 && (
								<div className="flex justify-between items-center">
									<span className="text-base-content/70">
										{t("downPayment")}:
									</span>
									<span className="font-medium">
										{money(amounts.down_payment)}
									</span>
								</div>
							)}
							<div className="flex justify-between items-center">
								<span className="text-base-content/70">
									{t("monthlyInstallment")}:
								</span>
								<span className="font-medium">{money(amounts.monthly)}</span>
							</div>
							<div className="flex justify-between items-center">
								<span className="text-base-content/70">{t("duration")}:</span>
								<span className="font-medium">
									{t("durationMonths", {
										count: data.installments.filter((row) => !row.is_final)
											.length,
									})}
								</span>
							</div>
							{amounts.final_payment > 0 && (
								<div className="flex justify-between items-center">
									<span className="text-base-content/70">
										{t("finalInstallment")}:
									</span>
									<span className="font-medium">
										{money(amounts.final_payment)}
									</span>
								</div>
							)}
							<div className="bg-base-300 rounded-lg p-3 mt-4">
								<div className="flex justify-between items-center">
									<span className="font-medium">{t("total")}:</span>
									<span className="font-bold text-xl">
										{money(amounts.total)}
									</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Dates (conditional) */}
			{data.show.dates && (
				<div className="card bg-base-100 shadow-sm">
					<div className="card-body p-4">
						<h2 className="card-title text-lg mb-3">
							<CalendarIcon className="w-5 h-5" />
							{t("dates")}
						</h2>
						<div className="space-y-4">
							<div>
								<div className="text-sm text-base-content/70 mb-1">
									{t("firstInstallment")}
								</div>
								<div className="font-medium">
									{displayDateOnly(data.first_payment_date, locale)}
								</div>
							</div>
							<div>
								<div className="text-sm text-base-content/70 mb-1">
									{t("lastInstallment")}
								</div>
								<div className="font-medium">
									{data.final_payment_date
										? displayDateOnly(data.final_payment_date, locale)
										: tCommon("notSpecified")}
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Payments list */}
			<SharedPaymentsList data={data} locale={locale} money={money} />

			{/* Footer branding */}
			<div className="text-center pt-4">
				<p className="text-xs text-base-content/40">
					{tShare("sharedWithBrand")}
				</p>
			</div>
		</div>
	);
}

const STATUS_STYLE = {
	paid: {
		icon: CheckCircle,
		text: "text-success",
		badge: "badge-success",
		row: "bg-success/5",
		label: "paidShort",
	},
	overdue: {
		icon: XCircle,
		text: "text-error",
		badge: "badge-error",
		row: "bg-error/5",
		label: "overdueShort",
	},
	pending: {
		icon: Calendar,
		text: "text-warning",
		badge: "badge-warning",
		row: "",
		label: "pendingShort",
	},
	settled: {
		icon: MinusCircle,
		text: "text-base-content/50",
		badge: "badge-ghost",
		row: "opacity-60",
		label: "settledShort",
	},
} as const;

function SharedPaymentsList({
	data,
	locale,
	money,
}: {
	data: SharedDebtData;
	locale: string;
	money: (amount: number) => string;
}) {
	const t = useTranslations("share.debt");
	const { installments, extras, show } = data;
	const count = (status: SharedInstallment["status"]) =>
		installments.filter((row) => row.status === status).length;
	const extraTotal = extras.reduce(
		(sum, extra) => sum + (extra.amount ?? 0),
		0,
	);
	const shortDate = (date?: string) =>
		displayDateOnly(date, locale, {
			day: "numeric",
			month: "short",
			year: "numeric",
		});
	const dash = <span className="text-base-content/40">-</span>;

	return (
		<div className="card bg-base-100 shadow-sm">
			<div className="card-body p-4">
				<div className="flex items-center justify-between mb-4">
					<h2 className="card-title text-lg">
						<CreditCardIcon className="w-5 h-5" />
						{t("paymentsList")}
					</h2>
					<div className="text-sm text-base-content/70">
						{t("paymentsMade", {
							paid: count("paid"),
							total: installments.length,
						})}
					</div>
				</div>

				<div className="grid grid-cols-3 gap-3 mb-4">
					<div className="text-center p-2 bg-success/10 rounded-lg">
						<div className="text-lg font-bold text-success">
							{count("paid")}
						</div>
						<div className="text-xs text-success/80">{t("paidShort")}</div>
					</div>
					<div className="text-center p-2 bg-error/10 rounded-lg">
						<div className="text-lg font-bold text-error">
							{count("overdue")}
						</div>
						<div className="text-xs text-error/80">{t("overdueShort")}</div>
					</div>
					<div className="text-center p-2 bg-warning/10 rounded-lg">
						<div className="text-lg font-bold text-warning">
							{count("overdue") + count("pending")}
						</div>
						<div className="text-xs text-warning/80">{t("pendingShort")}</div>
					</div>
				</div>

				{extras.length > 0 && (
					<div className="mb-4">
						<h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
							<span className="badge badge-primary badge-sm">
								{extras.length}
							</span>
							{t("customPayments")}
						</h3>
						{show.amounts && (
							<div className="text-sm font-medium text-base-content/70 px-2 mb-2">
								{t("totalExtraPayments", { amount: money(extraTotal) })}
							</div>
						)}
						{(show.amounts || show.dates) && (
							<div className="grid grid-cols-1 gap-2">
								{extras.map((extra, index) => (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
										key={index}
										className="flex items-center justify-between p-2 bg-primary/5 rounded-lg border border-primary/20"
									>
										<div className="flex items-center gap-2">
											<CheckCircle className="w-4 h-4 text-primary" />
											<span className="text-sm">
												{show.dates
													? shortDate(extra.paid_date)
													: `#${index + 1}`}
											</span>
										</div>
										{extra.amount !== undefined && (
											<span className="font-mono text-sm font-semibold text-primary">
												{money(extra.amount)}
											</span>
										)}
									</div>
								))}
							</div>
						)}
					</div>
				)}

				<div className="overflow-x-auto">
					<table className="table table-sm">
						<thead>
							<tr>
								<th>{t("period")}</th>
								<th>{t("status")}</th>
								{show.amounts && (
									<>
										<th className="text-right">{t("plannedAmount")}</th>
										<th className="text-right">{t("actualAmount")}</th>
									</>
								)}
								{show.dates && <th>{t("paymentDate")}</th>}
							</tr>
						</thead>
						<tbody>
							{installments.map((row, index) => {
								const style = STATUS_STYLE[row.status];
								const Icon = style.icon;
								return (
									<tr key={row.period ?? index} className={style.row}>
										<td className="font-medium">
											{row.period
												? displayDateOnly(`${row.period}-01`, locale, {
														month: "long",
														year: "numeric",
													})
												: `#${index + 1}`}
											{row.is_final && (
												<span className="block text-xs font-normal text-base-content/60">
													{t("finalInstallment")}
												</span>
											)}
										</td>
										<td>
											<div className="flex items-center gap-2">
												<Icon className={`w-4 h-4 ${style.text}`} />
												<span className={`badge badge-sm ${style.badge}`}>
													{t(style.label)}
												</span>
											</div>
										</td>
										{show.amounts && (
											<>
												<td className="text-right font-mono text-sm">
													{row.status === "settled"
														? dash
														: money(row.planned ?? 0)}
												</td>
												<td className="text-right font-mono text-sm">
													{row.actual === undefined ? (
														dash
													) : (
														<span
															className={
																row.actual !== row.planned
																	? "text-warning font-medium"
																	: ""
															}
														>
															{money(row.actual)}
														</span>
													)}
												</td>
											</>
										)}
										{show.dates && (
											<td className="text-sm text-base-content/70">
												{row.paid_date ? shortDate(row.paid_date) : dash}
											</td>
										)}
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
}
