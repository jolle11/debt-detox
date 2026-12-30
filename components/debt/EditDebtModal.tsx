"use client";

import { XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import { type EditDebtInput, useEditDebt } from "@/hooks/useEditDebt";
import type { Debt } from "@/lib/types";
import EditDebtForm from "./EditDebtForm";

interface EditDebtModalProps {
	debt: Debt | null;
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export default function EditDebtModal({
	debt,
	isOpen,
	onClose,
	onSuccess,
}: EditDebtModalProps) {
	const t = useTranslations();
	const { editDebt, isLoading } = useEditDebt();

	const handleSubmit = async (debtData: EditDebtInput) => {
		if (!debt?.id) return;

		try {
			await editDebt(debt.id, debtData);
			onSuccess?.();
			onClose();
		} catch (_err) {
			toast.error(t("debt.edit.error"));
		}
	};

	if (!isOpen || !debt) return null;

	return (
		<Modal onClose={onClose}>
			<div className="modal-box w-11/12 max-w-4xl">
				<div className="flex justify-between items-center mb-4">
					<h3 className="text-lg font-bold">{t("debt.edit.title")}</h3>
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

				<EditDebtForm
					debt={debt}
					onSubmit={handleSubmit}
					onCancel={onClose}
					isSubmitting={isLoading}
				/>
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
			<div className="modal-backdrop" onClick={onClose}></div>
		</Modal>
	);
}
