"use client";

import { XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import { useDeleteDebt } from "@/hooks/useDeleteDebt";
import type { Debt } from "@/lib/types";

interface DeleteDebtModalProps {
	debt: Debt | null;
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export default function DeleteDebtModal({
	debt,
	isOpen,
	onClose,
	onSuccess,
}: DeleteDebtModalProps) {
	const t = useTranslations();
	const { deleteDebt, isLoading } = useDeleteDebt();

	const handleDelete = async () => {
		if (!debt?.id) return;

		try {
			await deleteDebt(debt.id);
			onSuccess?.();
			onClose();
		} catch (_err) {
			toast.error(t("debt.delete.error"));
		}
	};

	if (!isOpen || !debt) return null;

	return (
		<Modal onClose={onClose}>
			<div className="modal-box">
				<div className="flex justify-between items-center mb-4">
					<h3 className="text-lg font-bold">{t("debt.delete.title")}</h3>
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

				<p>{t("debt.delete.description", { name: debt.name })}</p>
				<p className="mt-2 text-sm text-base-content/70">
					{t("debt.delete.warning")}
				</p>

				<div className="modal-action">
					<button
						className="btn btn-ghost"
						onClick={onClose}
						disabled={isLoading}
					>
						{t("debt.delete.cancel")}
					</button>
					<button
						className="btn btn-error"
						onClick={handleDelete}
						disabled={isLoading}
					>
						{isLoading && (
							<span className="loading loading-spinner loading-sm"></span>
						)}
						{t("debt.delete.confirm")}
					</button>
				</div>
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
			<div className="modal-backdrop" onClick={onClose}></div>
		</Modal>
	);
}
