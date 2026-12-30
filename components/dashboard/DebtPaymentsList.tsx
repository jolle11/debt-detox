"use client";

import {
	ArrowCounterClockwise,
	CheckIcon,
	PencilSimple,
	Trash,
	XIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SkeletonPaymentsList from "@/components/ui/skeletons/SkeletonPaymentsList";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { useToast } from "@/hooks/useToast";
import { displayDateOnly, displayMonth } from "@/lib/dateOnly";
import { relevantInstallments } from "@/lib/installmentWindow";
import {
	buildInstallmentRows,
	calculateTotalAmount,
	type InstallmentStatus,
	paidAmount,
} from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";

interface DebtPaymentsListProps {
	debt: Debt;
	payments: Payment[];
	isLoading?: boolean;
	/** Without actions, for the demo. */
	readOnly?: boolean;
}

const STATUS_LABEL = {
	paid: "statusPaid",
	overdue: "statusOverdue",
	pending: "statusPending",
	settled: "statusSettled",
} as const satisfies Record<InstallmentStatus, string>;

function AmountEditor({
	initial,
	onSave,
	onCancel,
}: {
	initial: number;
	onSave: (amount: number) => Promise<void>;
	onCancel: () => void;
}) {
	const t = useTranslations("paymentsList.actions");
	const locale = useLocale();
	const [value, setValue] = useState(initial.toString());
	const [isSaving, setIsSaving] = useState(false);

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		const amount = Number.parseFloat(value);
		if (!(amount > 0)) return;
		setIsSaving(true);
		await onSave(amount);
		setIsSaving(false);
	};

	return (
		<form onSubmit={submit} className="flex items-center gap-1">
			<input
				type="number"
				lang={locale}
				min="0.01"
				step="0.01"
				required
				value={value}
				onChange={(event) => setValue(event.target.value)}
				aria-label={t("editAmount")}
				className="input input-sm input-bordered w-24 font-mono"
			/>
			<button
				type="submit"
				disabled={isSaving}
				className="btn btn-sm btn-square btn-neutral"
				title={t("save")}
				aria-label={t("save")}
			>
				<CheckIcon className="h-4 w-4" />
			</button>
			<button
				type="button"
				onClick={onCancel}
				className="btn btn-sm btn-square btn-ghost"
				title={t("cancel")}
				aria-label={t("cancel")}
			>
				<XIcon className="h-4 w-4" />
			</button>
		</form>
	);
}

export default function DebtPaymentsList({
	debt,
	payments,
	isLoading,
	readOnly = false,
}: DebtPaymentsListProps) {
	const t = useTranslations("paymentsList");
	const tDebt = useTranslations("debt");
	const tc = useTranslations("collaboration");
	const { user } = useAuth();
	const canManage = !readOnly && debt.user_id === user?.id;
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const toast = useToast();
	const {
		unmarkPaymentAsPaid,
		reactivateDebt,
		updatePaymentAmount,
		deleteExtraPayment,
		markPaymentAsPaid,
	} = usePayments(debt.id);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [pendingUnmarkId, setPendingUnmarkId] = useState<string | null>(null);
	const [busyKey, setBusyKey] = useState<string | null>(null);
	const [isExpanded, setIsExpanded] = useState(false);

	if (isLoading) return <SkeletonPaymentsList />;

	const ownPayments = payments.filter((p) => p.debt_id === debt.id);
	const rows = buildInstallmentRows(debt, ownPayments);
	const extraPayments = ownPayments.filter((p) => p.is_extra_payment && p.paid);
	const extraTotal = extraPayments.reduce((sum, p) => sum + paidAmount(p), 0);
	// The down payment has no row, so the totals leave it out.
	const plannedTotal = calculateTotalAmount(debt) - (debt.down_payment || 0);
	const paidTotal = rows.reduce(
		(sum, row) => sum + (row.payment?.paid ? paidAmount(row.payment) : 0),
		extraTotal,
	);

	const formatPaymentDate = (date?: string) => displayDateOnly(date, locale);

	const run = async (key: string, action: () => Promise<void>) => {
		setBusyKey(key);
		try {
			await action();
			return true;
		} catch {
			toast.error("paymentUpdateError");
			return false;
		} finally {
			setBusyKey(null);
		}
	};

	const handleUnmark = (id: string) => {
		// Unmarking a payment of a completed debt reopens it: ask first.
		if (debt.completed_at) setPendingUnmarkId(id);
		else void run(id, () => unmarkPaymentAsPaid(id));
	};

	const handleConfirmReactivate = async () => {
		if (!pendingUnmarkId) return;
		await run("reactivate", () => reactivateDebt(pendingUnmarkId));
		setPendingUnmarkId(null);
	};

	const handleDeleteExtraPayment = async (id: string) => {
		setBusyKey(id);
		try {
			const { planRestored } = await deleteExtraPayment(id);
			if (!planRestored) toast.info(t("planNotRestored"));
		} catch (error) {
			toast.error(
				(error as { status?: number }).status === 400
					? "extraPaymentDeleteOrder"
					: "paymentUpdateError",
			);
		} finally {
			setBusyKey(null);
		}
	};

	const handleSaveAmount = async (id: string, amount: number) => {
		if (await run(id, () => updatePaymentAmount(id, amount)))
			setEditingId(null);
	};

	const isReactivating = busyKey === "reactivate";
	const relevantRows = relevantInstallments(rows);
	const visibleRows = (!isExpanded && relevantRows) || rows;

	return (
		<div className="card panel">
			<div className="card-body p-4 sm:p-5">
				<h2 className="card-title text-lg">{t("title")}</h2>

				{extraPayments.length > 0 && (
					<div className="mb-4">
						<h3 className="flex justify-between gap-4 font-semibold">
							{t("extraPaymentsTitle")}
							<PrivateAmount>{formatCurrency(extraTotal)}</PrivateAmount>
						</h3>
						<div className="divide-y divide-base-300">
							{extraPayments.map((payment) => {
								const id = payment.id ?? "";
								return (
									<div
										key={id}
										className="flex items-center justify-between py-2"
									>
										<span className="text-sm">
											{formatPaymentDate(payment.paid_date)}
										</span>
										{editingId === id ? (
											<AmountEditor
												initial={paidAmount(payment)}
												onSave={(amount) => handleSaveAmount(id, amount)}
												onCancel={() => setEditingId(null)}
											/>
										) : (
											<div className="flex items-center gap-2">
												<span className="text-sm">
													<PrivateAmount>
														{formatCurrency(paidAmount(payment))}
													</PrivateAmount>
												</span>
												{canManage && (
													<>
														<button
															type="button"
															onClick={() => setEditingId(id)}
															className="btn btn-sm btn-square btn-ghost"
															title={t("actions.editAmount")}
															aria-label={t("actions.editAmount")}
														>
															<PencilSimple className="h-4 w-4" />
														</button>
														<button
															type="button"
															onClick={() => handleDeleteExtraPayment(id)}
															disabled={busyKey === id}
															className="btn btn-sm btn-square btn-ghost"
															title={t("actions.deleteExtra")}
															aria-label={t("actions.deleteExtra")}
														>
															<Trash className="h-4 w-4" />
														</button>
													</>
												)}
											</div>
										)}
									</div>
								);
							})}
						</div>
					</div>
				)}

				<table className="table table-sm">
					<thead>
						<tr>
							<th className="pl-0">{t("headers.period")}</th>
							<th className="hidden sm:table-cell">{t("headers.status")}</th>
							<th className="hidden text-right sm:table-cell">
								{t("headers.plannedAmount")}
							</th>
							<th className="text-right">
								<span className="sm:hidden">{t("headers.amount")}</span>
								<span className="hidden sm:inline">
									{t("headers.actualAmount")}
								</span>
							</th>
							<th className="hidden sm:table-cell">
								{t("headers.paymentDate")}
							</th>
							{!readOnly && (
								<th className="pr-0">
									<span className="sr-only">{t("headers.actions")}</span>
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{visibleRows.map((row) => {
							const { payment, status, period } = row;
							const id = payment?.id ?? "";
							const isPaid = status === "paid" && payment;
							const planned = isPaid
								? payment.planned_amount || row.amount
								: row.amount;
							const actual = isPaid ? paidAmount(payment) : 0;
							const paidOn =
								isPaid && payment.paid_date
									? formatPaymentDate(payment.paid_date)
									: null;
							const monthExtras = extraPayments.filter(
								(p) => p.year === row.year && p.month === row.month,
							).length;
							const statusLabel = (
								<span
									className={
										status === "overdue"
											? "badge badge-error badge-sm"
											: "text-base-content/70"
									}
								>
									{t(STATUS_LABEL[status])}
								</span>
							);

							return (
								<tr key={period} className="hover:bg-base-200">
									<td className="pl-0">
										<span className="font-medium">
											{displayMonth(row.date, locale)}
										</span>
										{row.isFinal && (
											<span className="block text-xs text-base-content/70">
												{t("finalPayment")}
											</span>
										)}
										<span className="block text-xs sm:hidden">
											{statusLabel}
											{paidOn && (
												<span className="ml-2 text-base-content/70">
													{paidOn}
												</span>
											)}
										</span>
									</td>
									<td className="hidden sm:table-cell">{statusLabel}</td>
									<td className="hidden text-right sm:table-cell">
										{status !== "settled" && (
											<PrivateAmount>{formatCurrency(planned)}</PrivateAmount>
										)}
									</td>
									<td className="text-right">
										{isPaid ? (
											<span className={actual !== planned ? "font-bold" : ""}>
												<PrivateAmount>{formatCurrency(actual)}</PrivateAmount>
											</span>
										) : (
											status !== "settled" && (
												<span className="sm:hidden">
													<PrivateAmount>
														{formatCurrency(planned)}
													</PrivateAmount>
												</span>
											)
										)}
										{!isPaid && monthExtras > 0 && (
											<span className="block text-xs text-base-content/70">
												{t("hasExtraPayments", { count: monthExtras })}
											</span>
										)}
									</td>
									<td className="hidden text-base-content/70 sm:table-cell">
										{paidOn}
										{isPaid && payment.recorded_by_name && (
											<span className="block text-xs">
												{tc("recordedBy", { name: payment.recorded_by_name })}
											</span>
										)}
									</td>
									{!readOnly && (
										<td className="pr-0">
											<div className="flex items-center justify-end">
												{isPaid && editingId === id ? (
													<AmountEditor
														initial={actual}
														onSave={(amount) => handleSaveAmount(id, amount)}
														onCancel={() => setEditingId(null)}
													/>
												) : isPaid ? (
													<>
														<button
															type="button"
															onClick={() => setEditingId(id)}
															className="btn btn-ghost btn-sm btn-square"
															title={t("actions.editAmount")}
															aria-label={t("actions.editAmount")}
														>
															<PencilSimple className="h-4 w-4" />
														</button>
														<button
															type="button"
															onClick={() => handleUnmark(id)}
															disabled={busyKey === id}
															className="btn btn-ghost btn-sm btn-square"
															title={t("actions.unmark")}
															aria-label={t("actions.unmark")}
														>
															<ArrowCounterClockwise className="h-4 w-4" />
														</button>
													</>
												) : (
													status !== "settled" && (
														<button
															type="button"
															onClick={() =>
																run(period, () =>
																	markPaymentAsPaid(
																		debt.id ?? "",
																		row.month,
																		row.year,
																	),
																)
															}
															disabled={busyKey === period}
															className="btn btn-ghost btn-sm btn-square"
															title={t("actions.markPaid")}
															aria-label={t("actions.markPaid")}
														>
															<CheckIcon className="h-4 w-4" />
														</button>
													)
												)}
											</div>
										</td>
									)}
								</tr>
							);
						})}
					</tbody>
					<tfoot>
						<tr className="text-base-content">
							<td className="pl-0">{t("totalLabel")}</td>
							<td className="hidden sm:table-cell" />
							<td className="hidden text-right sm:table-cell">
								<PrivateAmount>{formatCurrency(plannedTotal)}</PrivateAmount>
							</td>
							<td className="text-right">
								<PrivateAmount>{formatCurrency(paidTotal)}</PrivateAmount>
							</td>
							<td className="hidden sm:table-cell" />
							{!readOnly && <td />}
						</tr>
					</tfoot>
				</table>

				{relevantRows && (
					<button
						type="button"
						className="btn btn-ghost btn-sm self-start"
						onClick={() => setIsExpanded((value) => !value)}
					>
						{isExpanded ? t("showLess") : t("showAll", { count: rows.length })}
					</button>
				)}

				{rows.length === 0 && (
					<p className="py-4 text-base-content/70">{t("noPayments")}</p>
				)}
			</div>

			{/* Modal de confirmación para reactivar financiación completada */}
			{pendingUnmarkId && (
				<Modal
					onClose={isReactivating ? undefined : () => setPendingUnmarkId(null)}
				>
					<div className="modal-box max-w-md">
						<h3 className="mb-4 text-lg font-bold">
							{tDebt("reactivate.title")}
						</h3>
						<p className="text-base-content/70 mb-4">
							{tDebt("reactivate.description")}
						</p>
						<div className="modal-action flex-wrap gap-2">
							<button
								type="button"
								className="btn btn-ghost"
								onClick={() => setPendingUnmarkId(null)}
								disabled={isReactivating}
							>
								{tDebt("reactivate.cancel")}
							</button>
							<button
								type="button"
								className="btn btn-primary"
								onClick={handleConfirmReactivate}
								disabled={isReactivating}
							>
								{isReactivating && (
									<span className="loading loading-spinner loading-sm"></span>
								)}
								{tDebt("reactivate.confirm")}
							</button>
						</div>
					</div>
					<button
						type="button"
						className="modal-backdrop"
						aria-label={tDebt("reactivate.cancel")}
						onClick={() => setPendingUnmarkId(null)}
						disabled={isReactivating}
					></button>
				</Modal>
			)}
		</div>
	);
}
