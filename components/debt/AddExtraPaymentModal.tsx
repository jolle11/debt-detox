"use client";

import { XIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { simulateExtraPayment } from "@/lib/simulator";
import type { Debt, ExtraPaymentStrategy } from "@/lib/types";
import { calculatePaymentStats } from "@/utils/debtCalculations";

const STRATEGIES = [
	{
		id: "none",
		title: "strategyNone",
		description: "strategyNoneDesc",
	},
	{
		id: "reduce_installments",
		title: "strategyReduceInstallments",
		description: "strategyReduceInstallmentsDesc",
	},
	{
		id: "reduce_amount",
		title: "strategyReduceAmount",
		description: "strategyReduceAmountDesc",
	},
] as const satisfies {
	id: ExtraPaymentStrategy;
	title: string;
	description: string;
}[];

interface AddExtraPaymentModalProps {
	debt: Debt | null;
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export default function AddExtraPaymentModal({
	debt,
	isOpen,
	onClose,
	onSuccess,
}: AddExtraPaymentModalProps) {
	const t = useTranslations();
	const locale = useLocale();
	const { addExtraPayment, payments: debtPayments } = usePayments(debt?.id);
	const { formatCurrency } = useCurrency();
	const [amount, setAmount] = useState<string>("");
	const [strategy, setStrategy] = useState<ExtraPaymentStrategy>("none");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const paymentStats = useMemo(() => {
		if (!debt) return null;
		return calculatePaymentStats(debt, debtPayments);
	}, [debt, debtPayments]);

	const maxAmount = useMemo(() => {
		if (!paymentStats) return 0;
		return Math.max(0, paymentStats.pendingAmount);
	}, [paymentStats]);

	// Preview de lo que pasará según la estrategia elegida
	const preview = useMemo(() => {
		if (!debt || !paymentStats) return null;

		const numAmount = parseFloat(amount);
		if (Number.isNaN(numAmount) || numAmount <= 0) return null;

		return {
			...simulateExtraPayment(debt, paymentStats, numAmount),
			originalMonthly: debt.original_monthly_amount || debt.monthly_amount,
			originalPayments:
				debt.original_number_of_payments || debt.number_of_payments,
		};
	}, [debt, paymentStats, amount]);

	if (!isOpen || !debt) return null;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		const numAmount = parseFloat(amount);
		if (Number.isNaN(numAmount) || numAmount <= 0) {
			setError(t("debt.extraPayment.invalidAmount"));
			return;
		}

		if (numAmount > maxAmount) {
			setError(
				t("debt.extraPayment.exceedsMaxAmount", {
					maxAmount: formatCurrency(maxAmount),
				}),
			);
			return;
		}

		setIsLoading(true);
		try {
			await addExtraPayment(debt.id ?? "", numAmount, strategy);
			setAmount("");
			setStrategy("none");
			onSuccess?.();
			onClose();
		} catch {
			toast.error(t("debt.extraPayment.error"));
		} finally {
			setIsLoading(false);
		}
	};

	const handleClose = () => {
		setAmount("");
		setStrategy("none");
		setError(null);
		onClose();
	};

	const numAmount = parseFloat(amount);
	const hasValidAmount = !Number.isNaN(numAmount) && numAmount > 0;
	const showStrategies = hasValidAmount && numAmount <= maxAmount;

	return (
		<Modal onClose={handleClose}>
			<div className="modal-box max-w-lg">
				<div className="flex justify-between items-center mb-4 gap-2">
					<h3 className="text-lg font-bold">{t("debt.extraPayment.title")}</h3>
					<button
						type="button"
						className="btn btn-sm btn-circle btn-ghost flex-shrink-0"
						onClick={handleClose}
						disabled={isLoading}
						aria-label={t("common.close")}
					>
						<XIcon size={20} />
					</button>
				</div>

				{error && (
					<div className="alert alert-error mb-4">
						<span>{error}</span>
					</div>
				)}

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="form-control">
						<label htmlFor="extra-payment-amount" className="label">
							<span className="label-text">
								{t("debt.extraPayment.amountLabel")}
							</span>
							<span className="label-text-alt">
								{t("debt.extraPayment.maxAmount", {
									amount: formatCurrency(maxAmount),
								})}
							</span>
						</label>
						<input
							id="extra-payment-amount"
							type="number"
							lang={locale}
							step="0.01"
							min="0.01"
							max={maxAmount}
							placeholder={t("debt.extraPayment.amountPlaceholder")}
							className="input input-bordered w-full"
							value={amount}
							onChange={(e) => setAmount(e.target.value)}
							disabled={isLoading || maxAmount <= 0}
							required
						/>
						<div className="label">
							<span className="label-text-alt text-base-content/70 whitespace-normal break-words leading-relaxed">
								{t("debt.extraPayment.description")}
							</span>
						</div>
					</div>

					{/* Selector de estrategia */}
					{showStrategies && (
						<div className="form-control">
							<div className="label">
								<span className="label-text font-semibold">
									{t("debt.extraPayment.strategyLabel")}
								</span>
							</div>
							<div className="space-y-2">
								{STRATEGIES.map(({ id, title, description }) => (
									<label
										key={id}
										className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
											strategy === id
												? "border-base-content"
												: "border-base-300 hover:bg-base-200"
										}`}
									>
										<input
											type="radio"
											name="strategy"
											className="radio radio-sm mt-0.5"
											checked={strategy === id}
											onChange={() => setStrategy(id)}
											disabled={isLoading}
										/>
										<div className="min-w-0 flex-1 text-sm">
											<div className="font-medium">
												{t(`debt.extraPayment.${title}`)}
											</div>
											<div className="text-base-content/70">
												{t(`debt.extraPayment.${description}`)}
											</div>
											{preview && (
												<div className="text-base-content/70">
													{t("debt.extraPayment.previewInstallments", {
														amount: formatCurrency(preview[id].monthlyAmount),
														count: preview[id].remainingInstallments,
													})}
												</div>
											)}
										</div>
									</label>
								))}
							</div>

							{/* Info valores originales */}
							{preview &&
								(debt.original_monthly_amount ||
									debt.original_number_of_payments) && (
									<div className="mt-2 text-xs text-base-content/70 flex items-center gap-1">
										<span>
											{t("debt.extraPayment.originalValues", {
												amount: formatCurrency(preview.originalMonthly),
												count: preview.originalPayments,
											})}
										</span>
									</div>
								)}
						</div>
					)}

					{maxAmount <= 0 && (
						<div className="alert alert-warning">
							<span>{t("debt.extraPayment.noRemainingAmount")}</span>
						</div>
					)}

					<div className="modal-action">
						<button
							type="button"
							className="btn btn-ghost"
							onClick={handleClose}
							disabled={isLoading}
						>
							{t("common.cancel")}
						</button>
						<button
							type="submit"
							className="btn btn-primary"
							disabled={isLoading}
						>
							{isLoading && (
								<span className="loading loading-spinner loading-sm"></span>
							)}
							{t("debt.extraPayment.confirm")}
						</button>
					</div>
				</form>
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
			<div className="modal-backdrop" onClick={handleClose}></div>
		</Modal>
	);
}
