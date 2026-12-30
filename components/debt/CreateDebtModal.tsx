"use client";

import { XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import {
	type HistoricalPaymentInfo,
	useCreateDebt,
} from "@/hooks/useCreateDebt";
import type { CreateDebtFormData } from "@/lib/schemas";
import type { Debt } from "@/lib/types";
import ConfirmHistoricalPaymentsModal from "./ConfirmHistoricalPaymentsModal";
import CreateDebtForm from "./CreateDebtForm";

interface CreateDebtModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
	initialValues?: Partial<CreateDebtFormData>;
}

export default function CreateDebtModal({
	isOpen,
	onClose,
	onSuccess,
	initialValues,
}: CreateDebtModalProps) {
	const t = useTranslations();
	const { createDebt, isLoading } = useCreateDebt();
	const [historicalInfo, setHistoricalInfo] =
		useState<HistoricalPaymentInfo | null>(null);
	const [showHistoricalModal, setShowHistoricalModal] = useState(false);

	const handleSubmit = async (
		debtData: Omit<Debt, "id" | "user_id" | "created" | "updated" | "deleted">,
	) => {
		try {
			const result = await createDebt(debtData);
			if (result) {
				// Hay cuotas históricas, preguntar al usuario
				setHistoricalInfo(result);
				setShowHistoricalModal(true);
			} else {
				// No hay cuotas históricas, cerrar directamente
				onSuccess?.();
				onClose();
			}
		} catch (_err) {
			toast.error(t("debt.create.error"));
		}
	};

	const handleHistoricalClose = () => {
		setShowHistoricalModal(false);
		setHistoricalInfo(null);
		onSuccess?.();
		onClose();
	};

	if (!isOpen && !showHistoricalModal) return null;

	return (
		<>
			{isOpen && !showHistoricalModal && (
				<Modal onClose={onClose}>
					<div className="modal-box w-11/12 max-w-4xl">
						<div className="flex justify-between items-center mb-4">
							<h3 className="text-lg font-bold">{t("debt.create.title")}</h3>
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

						<CreateDebtForm
							onSubmit={handleSubmit}
							onCancel={onClose}
							isSubmitting={isLoading}
							initialValues={initialValues}
						/>
					</div>
					{/* biome-ignore lint/a11y/noStaticElementInteractions: backdrop click is a pointer shortcut; the modal has its own close controls */}
					<div className="modal-backdrop" onClick={onClose}></div>
				</Modal>
			)}

			<ConfirmHistoricalPaymentsModal
				info={historicalInfo}
				isOpen={showHistoricalModal}
				onClose={handleHistoricalClose}
			/>
		</>
	);
}
