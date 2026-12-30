"use client";

import { DownloadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { type ChangeEvent, useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCurrency } from "@/hooks/useCurrency";
import { useImportDebts } from "@/hooks/useImportDebts";
import { useToast } from "@/hooks/useToast";
import { displayDateOnly, getTodayDateOnly } from "@/lib/dateOnly";
import { downloadFile } from "@/lib/exportDebts";
import {
	buildImportTemplate,
	decodeCsv,
	IMPORT_COLUMNS,
	type ImportColumn,
	type ImportedDebt,
	type ImportResult,
	MAX_IMPORT_ROWS,
	readDebtsCsv,
} from "@/lib/importDebts";
import type { Debt } from "@/lib/types";

const MAX_FILE_BYTES = 1024 * 1024;

interface ImportDebtsModalProps {
	debts: Debt[];
	onClose: () => void;
}

export default function ImportDebtsModal({
	debts,
	onClose,
}: ImportDebtsModalProps) {
	const t = useTranslations("importDebts");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const toast = useToast();
	const { mutateAsync: importDebts, isPending } = useImportDebts();
	const [text, setText] = useState<string | null>(null);
	const [readError, setReadError] = useState(false);
	const [includeDuplicates, setIncludeDuplicates] = useState(false);
	const [markHistory, setMarkHistory] = useState(true);

	const labels = Object.fromEntries(
		IMPORT_COLUMNS.map((column) => [column, t(`columns.${column}`)]),
	) as Record<ImportColumn, string>;
	// biome-ignore lint/correctness/useExhaustiveDependencies: the labels only change with the language, which reloads the page
	const result = useMemo<ImportResult | null>(
		() => (text === null ? null : readDebtsCsv(text, labels, debts)),
		[text, debts],
	);

	const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		setText(null);
		setReadError(false);
		if (!file) return;
		if (file.size > MAX_FILE_BYTES) {
			setReadError(true);
			return;
		}
		try {
			setText(decodeCsv(await file.arrayBuffer()));
		} catch {
			setReadError(true);
		}
	};

	const rows = result?.status === "ok" ? result.rows : [];
	const selected = rows.flatMap((row): ImportedDebt[] =>
		row.debt && (includeDuplicates || !row.isDuplicate) ? [row.debt] : [],
	);
	const wrongCount = rows.filter((row) => !row.debt).length;
	const duplicateCount = rows.filter((row) => row.isDuplicate).length;
	const thisMonth = getTodayDateOnly().slice(0, 7);
	const hasHistory = selected.some(
		(debt) => debt.first_payment_date.slice(0, 7) < thisMonth,
	);
	const fileError = readError
		? t("errors.unreadable")
		: result?.status === "empty"
			? t("errors.empty")
			: result?.status === "tooMany"
				? t("errors.tooMany", { max: MAX_IMPORT_ROWS })
				: result?.status === "missingColumns"
					? t("errors.missingColumns", {
							columns: result.columns
								.map((column) => labels[column])
								.join(", "),
						})
					: null;

	const handleImport = async () => {
		try {
			const { created } = await importDebts({
				debts: selected,
				markHistory: hasHistory && markHistory,
			});
			toast.raw.success(t("done", { count: created }));
			onClose();
		} catch {
			toast.raw.error(t("errors.failed"));
		}
	};

	const close = isPending ? undefined : onClose;

	return (
		<Modal onClose={close}>
			<div className="modal-box max-w-3xl space-y-4">
				<div className="flex justify-between items-center gap-2">
					<h3 className="text-lg font-bold">{t("title")}</h3>
					<button
						type="button"
						className="btn btn-sm btn-circle btn-ghost"
						onClick={close}
						disabled={isPending}
						aria-label={t("cancel")}
					>
						<XIcon size={20} />
					</button>
				</div>
				<p className="text-sm text-base-content/70">{t("description")}</p>
				<button
					type="button"
					className="btn btn-outline btn-sm"
					onClick={() =>
						downloadFile(
							buildImportTemplate(labels, getTodayDateOnly()),
							`${t("templateName")}.csv`,
						)
					}
				>
					<DownloadSimpleIcon size={16} />
					{t("template")}
				</button>

				<label className="block">
					<span className="label-text mb-1 block">{t("file")}</span>
					<input
						type="file"
						accept=".csv,text/csv,text/plain"
						className="file-input file-input-bordered w-full"
						onChange={handleFile}
						disabled={isPending}
					/>
				</label>

				{fileError && (
					<div role="alert" className="alert alert-error">
						{fileError}
					</div>
				)}

				{rows.length > 0 && (
					<>
						<p className="flex flex-wrap gap-x-3 text-sm font-medium">
							<span>
								{t("summary", { ready: selected.length, total: rows.length })}
							</span>
							{wrongCount > 0 && (
								<span className="text-error">
									{t("wrong", { count: wrongCount })}
								</span>
							)}
						</p>
						<div className="max-h-72 overflow-auto rounded-lg border border-base-300">
							<table className="table table-sm table-pin-rows">
								<thead>
									<tr>
										<th>{t("line")}</th>
										<th>{labels.name}</th>
										<th>{labels.first_payment_date}</th>
										<th className="text-right">{labels.monthly_amount}</th>
										<th className="text-right">{labels.number_of_payments}</th>
									</tr>
								</thead>
								<tbody>
									{rows.map(({ line, name, debt, errors, isDuplicate }) => (
										<tr
											key={line}
											className={
												!debt
													? "bg-error/10"
													: isDuplicate && !includeDuplicates
														? "opacity-50"
														: ""
											}
										>
											<td>{line}</td>
											<td>
												{name || "-"}
												{isDuplicate && (
													<span className="badge badge-warning badge-sm ml-2">
														{t("duplicate")}
													</span>
												)}
											</td>
											{debt ? (
												<>
													<td>
														{displayDateOnly(debt.first_payment_date, locale)}
													</td>
													<td className="text-right">
														<PrivateAmount>
															{formatCurrency(debt.monthly_amount)}
														</PrivateAmount>
													</td>
													<td className="text-right">
														{debt.number_of_payments}
													</td>
												</>
											) : (
												<td colSpan={3} className="text-error">
													{t("check", {
														columns: errors
															.map((column) => labels[column])
															.join(", "),
													})}
												</td>
											)}
										</tr>
									))}
								</tbody>
							</table>
						</div>
						{duplicateCount > 0 && (
							<label className="flex items-center gap-2 text-sm">
								<input
									type="checkbox"
									className="checkbox checkbox-sm"
									checked={includeDuplicates}
									onChange={(event) =>
										setIncludeDuplicates(event.target.checked)
									}
								/>
								{t("includeDuplicates", { count: duplicateCount })}
							</label>
						)}
						{hasHistory && (
							<label className="flex items-center gap-2 text-sm">
								<input
									type="checkbox"
									className="checkbox checkbox-sm"
									checked={markHistory}
									onChange={(event) => setMarkHistory(event.target.checked)}
								/>
								{t("markHistory")}
							</label>
						)}
					</>
				)}

				<div className="modal-action">
					<button
						type="button"
						className="btn btn-ghost"
						onClick={close}
						disabled={isPending}
					>
						{t("cancel")}
					</button>
					<button
						type="button"
						className="btn btn-primary"
						onClick={handleImport}
						disabled={isPending || selected.length === 0}
					>
						{isPending && (
							<span className="loading loading-spinner loading-sm" />
						)}
						{t("submit", { count: selected.length })}
					</button>
				</div>
			</div>
			<button
				type="button"
				className="modal-backdrop"
				aria-label={t("cancel")}
				onClick={close}
			/>
		</Modal>
	);
}
