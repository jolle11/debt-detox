"use client";

import { XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCompleteDebt } from "@/hooks/useCompleteDebt";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { calculateRemainingAmountWithPayments } from "@/lib/format";
import type { Debt } from "@/lib/types";

interface CompleteDebtModalProps {
	debt: Debt | null;
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export default function CompleteDebtModal({
	debt,
	isOpen,
	onClose,
	onSuccess,
}: CompleteDebtModalProps) {
	const t = useTranslations();
	const { completeDebt, isLoading } = useCompleteDebt();
	const { formatCurrency } = useCurrency();
	const { payments } = usePayments();

	if (!isOpen || !debt) return null;

	const debtPayments = payments.filter((p) => p.debt_id === debt.id);
	const remainingAmount = calculateRemainingAmountWithPayments(
		debt,
		debtPayments,
	);

	const handleConfirm = async () => {
		try {
			await completeDebt(debt, debtPayments);
			onSuccess?.();
			onClose();
		} catch (_err) {
			toast.error(t("debt.complete.error"));
		}
	};

	return (
		<Modal onClose={onClose}>
			<div className="modal-box">
				<div className="flex justify-between items-center mb-4">
					<h3 className="text-lg font-bold">{t("debt.complete.title")}</h3>
					<button
						type="button"
						className="btn btn-sm btn-circle btn-ghost"
						onClick={onClose}
						disabled={isLoading}
						aria-label={t("common.close")}
					>
						<XIcon size={20} />
					</button>
				</div>

				<div className="space-y-4">
					<p>
						{t("debt.complete.confirmMessage", {
							name: debt.name,
							entity: debt.entity,
						})}
					</p>

					{remainingAmount > 0 && (
						<div className="rounded-lg bg-base-200 p-4">
							<p className="font-semibold">
								{t("debt.complete.remainingAmount")}
							</p>
							<p className="text-lg">
								<PrivateAmount>{formatCurrency(remainingAmount)}</PrivateAmount>
							</p>
							<p className="text-sm mt-2 text-base-content/70">
								{t("debt.complete.finalPaymentNote")}
							</p>
						</div>
					)}

					<div className="modal-action">
						<button
							className="btn btn-ghost"
							onClick={onClose}
							disabled={isLoading}
						>
							{t("common.cancel")}
						</button>
						<button
							className="btn btn-primary"
							onClick={handleConfirm}
							disabled={isLoading}
						>
							{isLoading && (
								<span className="loading loading-spinner loading-sm"></span>
							)}
							{t("debt.complete.confirm")}
						</button>
					</div>
				</div>
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
			<div className="modal-backdrop" onClick={onClose}></div>
		</Modal>
	);
}
