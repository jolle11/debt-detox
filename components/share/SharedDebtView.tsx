"use client";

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
	const locale = getFormattingLocale(useLocale());
	const { amounts, progress } = data;
	const money = (amount: number) =>
		new Intl.NumberFormat(locale, {
			style: "currency",
			currency: resolveSharedCurrency(data.currency),
		}).format(amount);
	const terms: [label: string, value: string][] = [];
	if (amounts) {
		terms.push(
			[t("total"), money(amounts.total)],
			[t("monthlyInstallment"), money(amounts.monthly)],
		);
		if (amounts.down_payment > 0)
			terms.push([t("downPayment"), money(amounts.down_payment)]);
		if (amounts.final_payment > 0)
			terms.push([t("finalInstallment"), money(amounts.final_payment)]);
		terms.push([
			t("duration"),
			t("durationMonths", {
				count: data.installments.filter((row) => !row.is_final).length,
			}),
		]);
	}
	if (data.show.dates) {
		terms.push([
			t("firstInstallment"),
			displayDateOnly(data.first_payment_date, locale),
		]);
		if (data.final_payment_date)
			terms.push([
				t("lastInstallment"),
				displayDateOnly(data.final_payment_date, locale),
			]);
	}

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

			{/* What is left and how far along it is */}
			<div className="card bg-base-100 border border-base-300">
				<div className="card-body gap-4 p-4">
					{amounts && (
						<div>
							<h2 className="text-sm text-base-content/60">
								{t("remainingToPay")}
							</h2>
							<p className="text-3xl font-bold tabular-nums">
								{money(amounts.remaining)}
							</p>
						</div>
					)}
					<ProgressBar percentage={progress.percentage} />
					<div className="flex flex-wrap justify-between gap-x-4 text-sm text-base-content/60">
						<span>
							{t("installmentsProgress", {
								paid: progress.paid,
								total: progress.total,
							})}
						</span>
						{amounts && (
							<span>
								{t("paid")}: {money(amounts.paid)}
							</span>
						)}
					</div>
				</div>
			</div>

			{terms.length > 0 && (
				<div className="card bg-base-100 border border-base-300">
					<div className="card-body p-4">
						<h2 className="card-title text-lg">{t("structure")}</h2>
						<dl>
							{terms.map(([label, value]) => (
								<div
									key={label}
									className="flex justify-between gap-4 border-b border-base-300 py-2 last:border-0"
								>
									<dt className="text-base-content/60">{label}</dt>
									<dd className="text-right font-medium tabular-nums">
										{value}
									</dd>
								</div>
							))}
						</dl>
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

const STATUS_LABEL = {
	paid: "paidShort",
	overdue: "overdueShort",
	pending: "pendingShort",
	settled: "settledShort",
} as const satisfies Record<SharedInstallment["status"], string>;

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
				<h2 className="card-title text-lg mb-2">{t("paymentsList")}</h2>

				{extras.length > 0 && (
					<div className="mb-4">
						<h3 className="text-sm font-semibold mb-2">
							{t("customPayments")} ({extras.length})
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
										className="flex items-center justify-between p-2 rounded-lg border border-base-300"
									>
										<span className="text-sm">
											{show.dates
												? shortDate(extra.paid_date)
												: `#${index + 1}`}
										</span>
										{extra.amount !== undefined && (
											<span className="font-mono text-sm font-semibold">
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
								return (
									<tr key={row.period ?? index}>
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
											<span
												className={
													row.status === "overdue"
														? "badge badge-error badge-sm"
														: "text-base-content/60"
												}
											>
												{t(STATUS_LABEL[row.status])}
											</span>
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
																row.actual !== row.planned ? "font-bold" : ""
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
