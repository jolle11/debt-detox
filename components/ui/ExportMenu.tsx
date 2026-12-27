"use client";

import {
	DownloadSimpleIcon,
	FileCsvIcon,
	FilePdfIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useCurrency } from "@/hooks/useCurrency";
import type { ExportLabels } from "@/lib/exportDebts";
import { resolveNumberLocale } from "@/lib/format";
import type { Debt, Payment } from "@/lib/types";

interface ExportMenuProps {
	debts: Debt[];
	payments: Payment[];
	filename: string;
	title: string;
	className?: string;
	/** Icon button with a tooltip instead of a labelled button. */
	iconOnly?: boolean;
}

const LABEL_KEYS = [
	"generated",
	"debt",
	"entity",
	"period",
	"type",
	"installment",
	"extra",
	"planned",
	"paid",
	"paidDate",
	"status",
	"yes",
	"no",
	"total",
	"remaining",
	"progress",
	"annualSummary",
	"year",
	"installments",
	"extras",
	"payments",
] as const;

export default function ExportMenu({
	debts,
	payments,
	filename,
	title,
	className = "",
	iconOnly = false,
}: ExportMenuProps) {
	const t = useTranslations("export");
	const locale = useLocale();
	const { formatCurrency, numberFormat } = useCurrency();

	const labels = () =>
		Object.fromEntries([
			["title", title],
			...LABEL_KEYS.map((key) => [key, t(`labels.${key}`)]),
		]) as ExportLabels;

	// The export helpers are only needed on click, so load them on demand.
	const exportCsv = async () => {
		const { buildPaymentRows, buildPaymentsCsv, downloadFile } = await import(
			"@/lib/exportDebts"
		);
		downloadFile(
			buildPaymentsCsv(
				buildPaymentRows(debts, payments),
				labels(),
				resolveNumberLocale(locale, numberFormat),
			),
			`${filename}.csv`,
		);
	};
	const exportPdf = async () => {
		const { buildReportHtml, printReport } = await import("@/lib/exportDebts");
		printReport(
			buildReportHtml(debts, payments, labels(), formatCurrency, locale),
		);
	};

	return (
		<div className={`dropdown dropdown-end ${className}`}>
			{iconOnly ? (
				<div className="tooltip tooltip-bottom" data-tip={t("button")}>
					<button
						type="button"
						tabIndex={0}
						className="btn btn-ghost btn-sm"
						aria-label={t("button")}
					>
						<DownloadSimpleIcon className="w-4 h-4" />
					</button>
				</div>
			) : (
				<button type="button" tabIndex={0} className="btn btn-ghost btn-sm">
					<DownloadSimpleIcon className="w-4 h-4" />
					{t("button")}
				</button>
			)}
			<ul className="menu dropdown-content bg-base-100 rounded-box z-10 w-48 p-2 shadow border border-base-300">
				<li>
					<button type="button" onClick={exportCsv}>
						<FileCsvIcon className="w-4 h-4" />
						{t("csv")}
					</button>
				</li>
				<li>
					<button type="button" onClick={exportPdf}>
						<FilePdfIcon className="w-4 h-4" />
						{t("pdf")}
					</button>
				</li>
			</ul>
		</div>
	);
}
