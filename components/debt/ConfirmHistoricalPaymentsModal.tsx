"use client";

import { ClockCounterClockwise, XIcon } from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import PrivateAmount from "@/components/ui/PrivateAmount";
import type { HistoricalPaymentInfo } from "@/hooks/useCreateDebt";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { useToast } from "@/hooks/useToast";
import { addMonthsToDateOnly, displayDateOnly } from "@/lib/dateOnly";

interface ConfirmHistoricalPaymentsModalProps {
	info: HistoricalPaymentInfo | null;
	isOpen: boolean;
	onClose: () => void;
}

export default function ConfirmHistoricalPaymentsModal({
	info,
	isOpen,
	onClose,
}: ConfirmHistoricalPaymentsModalProps) {
	const t = useTranslations();
	const locale = useLocale();
	const toast = useToast();
	const { confirmHistoricalPayments } = usePayments(info?.debtId);
	const { formatCurrency } = useCurrency();
	const [isLoading, setIsLoading] = useState(false);

	if (!isOpen || !info) return null;

	const totalAmount =
		info.count * info.monthlyAmount + (info.finalPayment?.amount ?? 0);
	const total = info.count + (info.finalPayment ? 1 : 0);

	const rows = Array.from({ length: info.count }, (_, offset) => ({
		date: addMonthsToDateOnly(info.firstPaymentDate, offset),
		amount: info.monthlyAmount,
	}));
	if (info.finalPayment) rows.push(info.finalPayment);

	const handleConfirm = async () => {
		setIsLoading(true);
		try {
			await confirmHistoricalPayments(info.debtId);
			toast.success("historicalPaymentsMarked");
			onClose();
		} catch (_error) {
			toast.error("genericError");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSkip = () => {
		onClose();
	};

	return (
		<Modal onClose={handleSkip}>
			<div className="modal-box max-w-md">
				<div className="flex justify-between items-center mb-4 gap-2">
					<h3 className="text-lg font-bold flex items-center gap-2 flex-1 min-w-0">
						<ClockCounterClockwise
							size={24}
							className="text-info flex-shrink-0"
						/>
						<span className="truncate">
							{t("debt.historicalPayments.title")}
						</span>
					</h3>
					<button
						className="btn btn-sm btn-circle btn-ghost flex-shrink-0"
						onClick={handleSkip}
						disabled={isLoading}
					>
						<XIcon size={20} />
					</button>
				</div>

				<p className="text-base-content/80 mb-4">
					{t("debt.historicalPayments.description", {
						count: total,
						amount: formatCurrency(totalAmount),
					})}
				</p>

				{/* Lista de meses */}
				<div className="bg-base-200 rounded-lg p-3 mb-4 max-h-48 overflow-y-auto">
					<div className="space-y-1">
						{rows.map(({ date, amount }, index) => (
							<div key={date} className="flex justify-between text-sm">
								<span className="first-letter:uppercase">
									{displayDateOnly(date, locale, {
										month: "long",
										year: "numeric",
									})}
									{index >= info.count &&
										` · ${t("dashboard.debt.finalPayment")}`}
								</span>
								<span className="font-mono text-base-content/70">
									<PrivateAmount>{formatCurrency(amount)}</PrivateAmount>
								</span>
							</div>
						))}
					</div>
				</div>

				<div className="modal-action flex-wrap gap-2">
					<button
						type="button"
						className="btn btn-ghost"
						onClick={handleSkip}
						disabled={isLoading}
					>
						{t("debt.historicalPayments.skip")}
					</button>
					<button
						type="button"
						className="btn btn-primary"
						onClick={handleConfirm}
						disabled={isLoading}
					>
						{isLoading ? (
							<span className="loading loading-spinner loading-sm"></span>
						) : (
							<ClockCounterClockwise size={20} />
						)}
						{t("debt.historicalPayments.confirm", {
							count: total,
						})}
					</button>
				</div>
			</div>
			<button
				type="button"
				className="modal-backdrop"
				aria-label={t("common.cancel")}
				onClick={handleSkip}
			></button>
		</Modal>
	);
}
