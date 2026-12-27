"use client";

import {
	ArrowCounterClockwise,
	Calendar,
	CheckCircle,
	CreditCard,
	MinusCircle,
	PencilSimple,
	Trash,
	WarningCircle,
	XCircle,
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
import { displayDateOnly } from "@/lib/dateOnly";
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

const STATUS_STYLE: Record<
	InstallmentStatus,
	{
		icon: typeof CheckCircle;
		text: string;
		badge: string;
		row: string;
		label: string;
	}
> = {
	paid: {
		icon: CheckCircle,
		text: "text-success",
		badge: "badge-success",
		row: "bg-success/5",
		label: "statusPaid",
	},
	overdue: {
		icon: XCircle,
		text: "text-error",
		badge: "badge-error",
		row: "bg-error/5",
		label: "statusOverdue",
	},
	pending: {
		icon: Calendar,
		text: "text-warning",
		badge: "badge-warning",
		row: "",
		label: "statusPending",
	},
	settled: {
		icon: MinusCircle,
		text: "text-base-content/50",
		badge: "badge-ghost",
		row: "opacity-60",
		label: "statusSettled",
	},
};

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
				className="input input-xs input-bordered w-24 font-mono"
			/>
			<button
				type="submit"
				disabled={isSaving}
				className="btn btn-xs btn-success"
				title={t("save")}
				aria-label={t("save")}
			>
				<CheckCircle className="w-3 h-3" />
			</button>
			<button
				type="button"
				onClick={onCancel}
				className="btn btn-xs btn-ghost"
				title={t("cancel")}
				aria-label={t("cancel")}
			>
				<XCircle className="w-3 h-3" />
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

	if (isLoading) return <SkeletonPaymentsList />;

	const ownPayments = payments.filter((p) => p.debt_id === debt.id);
	const rows = buildInstallmentRows(debt, ownPayments);
	const extraPayments = ownPayments.filter((p) => p.is_extra_payment && p.paid);
	const count = (status: InstallmentStatus) =>
		rows.filter((row) => row.status === status).length;
	const paidCount = count("paid");
	const overdueCount = count("overdue");
	const extraTotal = extraPayments.reduce((sum, p) => sum + paidAmount(p), 0);
	// The down payment has no row, so the totals leave it out.
	const plannedTotal = calculateTotalAmount(debt) - (debt.down_payment || 0);
	const paidTotal = rows.reduce(
		(sum, row) => sum + (row.payment?.paid ? paidAmount(row.payment) : 0),
		extraTotal,
	);

	const formatPaymentDate = (date?: string) =>
		displayDateOnly(date, locale, {
			day: "numeric",
			month: "short",
			year: "numeric",
		});

	const run = async (key: string, action: () => Promise<void>) => {
		setBusyKey(key);
		try {
			await action();
			return true;
		} catch {
			toast.error("genericError");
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
					: "genericError",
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
	const dash = <span className="text-base-content/40">-</span>;

	return (
		<div className="card bg-base-100 shadow-sm">
			<div className="card-body p-4">
				<div className="flex items-center justify-between mb-4">
					<h2 className="card-title text-lg">
						<CreditCard className="w-5 h-5" />
						{t("title")}
					</h2>
					<div className="text-sm text-base-content/70">
						{paidCount}/{rows.length} {t("paymentsCompleted")}
					</div>
				</div>

				<div className="grid grid-cols-3 gap-3 mb-4">
					<div className="text-center p-2 bg-success/10 rounded-lg">
						<div className="text-lg font-bold text-success">{paidCount}</div>
						<div className="text-xs text-success/80">{t("statsPaid")}</div>
					</div>
					<div className="text-center p-2 bg-error/10 rounded-lg">
						<div className="text-lg font-bold text-error">{overdueCount}</div>
						<div className="text-xs text-error/80">{t("statsOverdue")}</div>
					</div>
					<div className="text-center p-2 bg-warning/10 rounded-lg">
						<div className="text-lg font-bold text-warning">
							{overdueCount + count("pending")}
						</div>
						<div className="text-xs text-warning/80">{t("statsPending")}</div>
					</div>
				</div>

				{extraPayments.length > 0 && (
					<div className="mb-4">
						<h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
							<span className="badge badge-primary badge-sm">
								{extraPayments.length}
							</span>
							{t("extraPaymentsTitle")}
						</h3>
						<div className="grid grid-cols-1 gap-2">
							<div className="text-sm font-medium text-base-content/70 px-2">
								{t("extraPaymentsTotalLabel")}:{" "}
								<PrivateAmount>{formatCurrency(extraTotal)}</PrivateAmount>
							</div>
							{extraPayments.map((payment) => {
								const id = payment.id ?? "";
								return (
									<div
										key={id}
										className="flex items-center justify-between p-2 bg-primary/5 rounded-lg border border-primary/20"
									>
										<div className="flex items-center gap-2">
											<CheckCircle className="w-4 h-4 text-primary" />
											<span className="text-sm">
												{formatPaymentDate(payment.paid_date)}
											</span>
										</div>
										{editingId === id ? (
											<AmountEditor
												initial={paidAmount(payment)}
												onSave={(amount) => handleSaveAmount(id, amount)}
												onCancel={() => setEditingId(null)}
											/>
										) : (
											<div className="flex items-center gap-2">
												<span className="font-mono text-sm font-semibold text-primary">
													<PrivateAmount>
														{formatCurrency(paidAmount(payment))}
													</PrivateAmount>
												</span>
												{canManage && (
													<>
														<button
															type="button"
															onClick={() => setEditingId(id)}
															className="btn btn-xs btn-ghost"
															title={t("actions.editAmount")}
															aria-label={t("actions.editAmount")}
														>
															<PencilSimple className="w-3 h-3" />
														</button>
														<button
															type="button"
															onClick={() => handleDeleteExtraPayment(id)}
															disabled={busyKey === id}
															className="btn btn-xs btn-ghost text-error"
															title={t("actions.deleteExtra")}
															aria-label={t("actions.deleteExtra")}
														>
															<Trash className="w-3 h-3" />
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

				<div className="overflow-x-auto">
					<table className="table table-sm">
						<thead>
							<tr>
								<th>{t("headers.period")}</th>
								<th>{t("headers.status")}</th>
								<th className="text-right">{t("headers.plannedAmount")}</th>
								<th className="text-right">{t("headers.actualAmount")}</th>
								<th>{t("headers.paymentDate")}</th>
								{!readOnly && (
									<th className="text-center">{t("headers.actions")}</th>
								)}
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => {
								const { payment, status, period } = row;
								const style = STATUS_STYLE[status];
								const Icon = style.icon;
								const id = payment?.id ?? "";
								const isPaid = status === "paid" && payment;
								const planned = isPaid
									? payment.planned_amount || row.amount
									: row.amount;
								const actual = isPaid ? paidAmount(payment) : 0;
								const monthExtras = extraPayments.filter(
									(p) => p.year === row.year && p.month === row.month,
								).length;

								return (
									<tr key={period} className={style.row}>
										<td>
											<div className="flex items-center gap-2">
												<Calendar className="w-4 h-4 text-base-content/50" />
												<div>
													<span className="font-medium">
														{displayDateOnly(row.date, locale, {
															month: "long",
															year: "numeric",
														})}
													</span>
													{row.isFinal && (
														<span className="block text-xs text-base-content/60">
															{t("finalPayment")}
														</span>
													)}
												</div>
											</div>
										</td>
										<td>
											<div className="flex items-center gap-2">
												<Icon className={`w-4 h-4 ${style.text}`} />
												<span className={`badge badge-sm ${style.badge}`}>
													{t(style.label)}
												</span>
											</div>
										</td>
										<td className="text-right font-mono text-sm">
											{status === "settled" ? (
												dash
											) : (
												<PrivateAmount>{formatCurrency(planned)}</PrivateAmount>
											)}
										</td>
										<td className="text-right font-mono text-sm">
											{isPaid ? (
												<span
													className={
														actual !== planned ? "text-warning font-medium" : ""
													}
												>
													<PrivateAmount>
														{formatCurrency(actual)}
													</PrivateAmount>
												</span>
											) : (
												dash
											)}
											{!isPaid && monthExtras > 0 && (
												<span className="block text-xs text-primary">
													{t("hasExtraPayments", { count: monthExtras })}
												</span>
											)}
										</td>
										<td className="text-sm text-base-content/70">
											{isPaid && payment.paid_date ? (
												<>
													{formatPaymentDate(payment.paid_date)}
													{payment.recorded_by_name && (
														<span className="block text-xs text-base-content/60">
															{tc("recordedBy", {
																name: payment.recorded_by_name,
															})}
														</span>
													)}
												</>
											) : (
												dash
											)}
										</td>
										{!readOnly && (
											<td>
												<div className="flex items-center justify-center gap-1">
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
																className="btn btn-xs btn-ghost"
																title={t("actions.editAmount")}
																aria-label={t("actions.editAmount")}
															>
																<PencilSimple className="w-3 h-3" />
															</button>
															<button
																type="button"
																onClick={() => handleUnmark(id)}
																disabled={busyKey === id}
																className="btn btn-xs btn-ghost text-warning"
																title={t("actions.unmark")}
																aria-label={t("actions.unmark")}
															>
																<ArrowCounterClockwise className="w-3 h-3" />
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
																className="btn btn-xs btn-success"
																title={t("actions.markPaid")}
																aria-label={t("actions.markPaid")}
															>
																<CheckCircle className="w-3 h-3" />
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
							<tr className="font-medium border-t-2">
								<td colSpan={2}>{t("totalLabel")}</td>
								<td className="text-right font-mono">
									<PrivateAmount>{formatCurrency(plannedTotal)}</PrivateAmount>
								</td>
								<td className="text-right font-mono">
									<PrivateAmount>{formatCurrency(paidTotal)}</PrivateAmount>
								</td>
								<td colSpan={readOnly ? 1 : 2}></td>
							</tr>
						</tfoot>
					</table>
				</div>

				{rows.length === 0 && (
					<div className="text-center py-8 text-base-content/50">
						<Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
						<p>{t("noPayments")}</p>
					</div>
				)}
			</div>

			{/* Modal de confirmación para reactivar financiación completada */}
			{pendingUnmarkId && (
				<Modal
					onClose={isReactivating ? undefined : () => setPendingUnmarkId(null)}
				>
					<div className="modal-box max-w-md">
						<div className="flex items-center gap-3 mb-4">
							<WarningCircle size={28} className="text-warning flex-shrink-0" />
							<h3 className="text-lg font-bold">{tDebt("reactivate.title")}</h3>
						</div>
						<p className="text-base-content/80 mb-4">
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
								className="btn btn-warning"
								onClick={handleConfirmReactivate}
								disabled={isReactivating}
							>
								{isReactivating ? (
									<span className="loading loading-spinner loading-sm"></span>
								) : (
									<ArrowCounterClockwise size={20} />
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
