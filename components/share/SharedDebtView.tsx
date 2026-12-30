"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import BrandLogo from "@/components/ui/BrandLogo";
import { displayDateOnly, displayMonth } from "@/lib/dateOnly";
import { relevantInstallments } from "@/lib/installmentWindow";
import type { SharedDebtData, SharedInstallment } from "@/lib/shareData";
import {
	formatSharedAmount,
	getFormattingLocale,
} from "@/lib/sharedPresentation";
import ProgressBar from "./ProgressBar";

export default function SharedDebtView({ data }: { data: SharedDebtData }) {
	const t = useTranslations("share.debt");
	const locale = getFormattingLocale(useLocale());
	const { amounts, progress } = data;
	const money = (amount: number) =>
		formatSharedAmount(amount, data.currency, locale);
	const terms: [label: string, value: string, isAmount?: boolean][] = [];
	if (amounts) {
		terms.push(
			[t("total"), money(amounts.total), true],
			[t("monthlyInstallment"), money(amounts.monthly), true],
		);
		if (amounts.down_payment > 0)
			terms.push([t("downPayment"), money(amounts.down_payment), true]);
		if (amounts.final_payment > 0)
			terms.push([t("finalInstallment"), money(amounts.final_payment), true]);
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
			<div className="text-center">
				<p className="text-sm text-base-content/70 mb-2">
					<BrandLogo small markClassName="h-5 w-5 shrink-0" />
				</p>
				<h1 className="text-2xl font-bold">{data.name}</h1>
				{data.entity && (
					<p className="text-base-content/70 mt-1">{data.entity}</p>
				)}
			</div>

			{/* What is left and how far along it is */}
			<div className="card panel">
				<div className="card-body gap-4 p-4">
					{amounts && (
						<div>
							<h2 className="text-sm text-base-content/70">
								{t("remainingToPay")}
							</h2>
							<p className="font-mono text-2xl font-bold">
								{money(amounts.remaining)}
							</p>
						</div>
					)}
					<ProgressBar percentage={progress.percentage} locale={locale} />
					<div className="flex flex-wrap justify-between gap-x-4 text-sm text-base-content/70">
						<span>
							{t("installmentsProgress", {
								paid: progress.paid,
								total: progress.total,
							})}
						</span>
						{amounts && (
							<span>
								{t("paid")}:{" "}
								<span className="font-mono">{money(amounts.paid)}</span>
							</span>
						)}
					</div>
				</div>
			</div>

			{terms.length > 0 && (
				<div className="card panel">
					<div className="card-body p-4">
						<h2 className="card-title text-lg">{t("structure")}</h2>
						<dl>
							{terms.map(([label, value, isAmount]) => (
								<div
									key={label}
									className="flex justify-between gap-4 border-b border-base-300 py-2 last:border-0"
								>
									<dt className="text-base-content/70">{label}</dt>
									<dd
										className={`text-right font-medium ${isAmount ? "font-mono" : ""}`}
									>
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
	const [isExpanded, setIsExpanded] = useState(false);
	const relevant = relevantInstallments(
		installments.map((row, index) => ({ ...row, number: index + 1 })),
	);
	const rows =
		(!isExpanded && relevant) ||
		installments.map((row, index) => ({ ...row, number: index + 1 }));

	return (
		<div className="card panel">
			<div className="card-body p-4">
				<h2 className="card-title text-lg">{t("paymentsList")}</h2>

				{extras.length > 0 && (
					<div className="mb-4">
						<h3 className="flex justify-between gap-4 font-semibold">
							{t("customPayments")}
							{show.amounts && (
								<span className="font-mono">{money(extraTotal)}</span>
							)}
						</h3>
						{(show.amounts || show.dates) && (
							<div className="divide-y divide-base-300">
								{extras.map((extra, index) => (
									<div
										// biome-ignore lint/suspicious/noArrayIndexKey: the public data has no ids and never reorders
										key={index}
										className="flex items-center justify-between py-2"
									>
										<span className="text-sm">
											{show.dates
												? displayDateOnly(extra.paid_date, locale)
												: index + 1}
										</span>
										{extra.amount !== undefined && (
											<span className="font-mono text-sm">
												{money(extra.amount)}
											</span>
										)}
									</div>
								))}
							</div>
						)}
					</div>
				)}

				<table className="table table-sm">
					<thead>
						<tr>
							<th className="pl-0">{t("period")}</th>
							<th className="hidden sm:table-cell">{t("status")}</th>
							{show.amounts && (
								<>
									<th className="hidden text-right sm:table-cell">
										{t("plannedAmount")}
									</th>
									<th className="text-right">{t("actualAmount")}</th>
								</>
							)}
							{show.dates && (
								<th className="hidden sm:table-cell">{t("paymentDate")}</th>
							)}
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => {
							const paidOn =
								show.dates && row.paid_date
									? displayDateOnly(row.paid_date, locale)
									: null;
							const status = (
								<span
									className={
										row.status === "overdue"
											? "badge badge-error badge-sm"
											: "text-base-content/70"
									}
								>
									{t(STATUS_LABEL[row.status])}
								</span>
							);
							return (
								<tr key={row.number} className="hover:bg-base-200">
									<td className="pl-0 font-medium">
										{row.period ? displayMonth(row.period, locale) : row.number}
										{row.is_final && (
											<span className="block text-xs font-normal text-base-content/70">
												{t("finalInstallment")}
											</span>
										)}
										<span className="block text-xs font-normal sm:hidden">
											{status}
											{paidOn && (
												<span className="ml-2 text-base-content/70">
													{paidOn}
												</span>
											)}
										</span>
									</td>
									<td className="hidden sm:table-cell">{status}</td>
									{show.amounts && (
										<>
											<td className="hidden text-right font-mono sm:table-cell">
												{row.status !== "settled" && money(row.planned ?? 0)}
											</td>
											<td
												className={`text-right font-mono ${row.actual !== undefined && row.actual !== row.planned ? "font-bold" : ""}`}
											>
												{row.actual !== undefined && money(row.actual)}
											</td>
										</>
									)}
									{show.dates && (
										<td className="hidden text-base-content/70 sm:table-cell">
											{paidOn}
										</td>
									)}
								</tr>
							);
						})}
					</tbody>
				</table>

				{relevant && (
					<button
						type="button"
						className="btn btn-ghost btn-sm self-start"
						onClick={() => setIsExpanded((value) => !value)}
					>
						{isExpanded
							? t("showLess")
							: t("showAll", { count: installments.length })}
					</button>
				)}
			</div>
		</div>
	);
}
