"use client";
import { SlidersHorizontalIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import InvitationInbox from "@/components/collaboration/InvitationInbox";
import DebtEvolutionMini from "@/components/dashboard/DebtEvolutionMini";
import DebtsList from "@/components/dashboard/DebtsList";
import SummaryStats from "@/components/dashboard/SummaryStats";
import UpcomingPayments from "@/components/dashboard/UpcomingPayments";
import ExportMenu from "@/components/ui/ExportMenu";
import SkeletonDebtsList from "@/components/ui/skeletons/SkeletonDebtsList";
import SkeletonSummaryStats from "@/components/ui/skeletons/SkeletonSummaryStats";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { useDashboardWidgets } from "@/hooks/useDashboardWidgets";
import { usePayments } from "@/hooks/usePayments";
import type { Debt } from "@/lib/types";

// Only rendered for signed-out visitors, so signed-in users never download it.
const LandingPage = dynamic(() => import("@/components/landing/LandingPage"));

// Modals are only needed after user interaction, so keep them out of the
// initial dashboard bundle and mount them only while open.
const CreateDebtModal = dynamic(
	() => import("@/components/debt/CreateDebtModal"),
	{ ssr: false },
);
const EditDebtModal = dynamic(() => import("@/components/debt/EditDebtModal"), {
	ssr: false,
});
const DeleteDebtModal = dynamic(
	() => import("@/components/debt/DeleteDebtModal"),
	{ ssr: false },
);
const CompleteDebtModal = dynamic(
	() => import("@/components/debt/CompleteDebtModal"),
	{ ssr: false },
);
const ImportDebtsModal = dynamic(
	() => import("@/components/debt/ImportDebtsModal"),
	{ ssr: false },
);
const DashboardWidgetEditor = dynamic(
	() => import("@/components/dashboard/DashboardWidgetEditor"),
	{ ssr: false },
);

export default function Dashboard() {
	const [showCreateModal, setShowCreateModal] = useState(false);
	// CreateDebtModal stays mounted after closing its form while it shows the
	// historical-payments confirmation, so keep it mounted once opened.
	const [createModalMounted, setCreateModalMounted] = useState(false);
	const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
	const [deletingDebt, setDeletingDebt] = useState<Debt | null>(null);
	const [completingDebt, setCompletingDebt] = useState<Debt | null>(null);
	const [showWidgetEditor, setShowWidgetEditor] = useState(false);
	const [showImport, setShowImport] = useState(false);
	const t = useTranslations("dashboard.customize");
	const tImport = useTranslations("importDebts");
	const tExport = useTranslations("export");
	const { debts, isLoading, error } = useDebtsContext();
	const { widgets, saveWidgets, isSaving } = useDashboardWidgets();

	// Centralizar payments para todos los componentes del dashboard
	const {
		payments,
		isLoading: paymentsLoading,
		markPaymentAsPaid,
		markPaymentsAsPaid,
	} = usePayments();

	const authFallback = <LandingPage />;

	return (
		<ProtectedRoute fallback={authFallback}>
			<div className="space-y-4">
				<InvitationInbox />
				{isLoading || paymentsLoading ? (
					<>
						<SkeletonSummaryStats />
						<SkeletonDebtsList />
					</>
				) : error ? (
					<div className="alert alert-error">
						<span>{error}</span>
					</div>
				) : (
					<>
						<div className="flex flex-wrap justify-end gap-1">
							<button
								type="button"
								className="btn btn-ghost btn-sm"
								onClick={() => setShowImport(true)}
							>
								<UploadSimpleIcon className="w-4 h-4" />
								{tImport("button")}
							</button>
							{debts.length > 0 && (
								<ExportMenu
									debts={debts}
									payments={payments}
									filename="debt-detox"
									title={tExport("reportTitle")}
								/>
							)}
							<button
								type="button"
								className="btn btn-ghost btn-sm"
								onClick={() => setShowWidgetEditor(true)}
							>
								<SlidersHorizontalIcon className="w-4 h-4" />
								{widgets.length === 0 ? t("addWidgets") : t("button")}
							</button>
						</div>

						<SummaryStats debts={debts} payments={payments} widgets={widgets} />

						<UpcomingPayments
							debts={debts}
							payments={payments}
							onMarkPaid={markPaymentsAsPaid}
						/>

						<DebtEvolutionMini debts={debts} payments={payments} />

						{/* Debt List */}
						<DebtsList
							debts={debts}
							payments={payments}
							onMarkPaymentAsPaid={markPaymentAsPaid}
							onEdit={setEditingDebt}
							onDelete={setDeletingDebt}
							onComplete={setCompletingDebt}
							onAddDebt={() => {
								setCreateModalMounted(true);
								setShowCreateModal(true);
							}}
						/>
					</>
				)}
			</div>

			{/* Create Debt Modal */}
			{createModalMounted && (
				<CreateDebtModal
					isOpen={showCreateModal}
					onClose={() => setShowCreateModal(false)}
				/>
			)}

			{/* Edit Debt Modal */}
			{editingDebt && (
				<EditDebtModal
					debt={editingDebt}
					isOpen={!!editingDebt}
					onClose={() => setEditingDebt(null)}
				/>
			)}

			{/* Delete Debt Modal */}
			{deletingDebt && (
				<DeleteDebtModal
					debt={deletingDebt}
					isOpen={!!deletingDebt}
					onClose={() => setDeletingDebt(null)}
				/>
			)}

			{/* Complete Debt Modal */}
			{completingDebt && (
				<CompleteDebtModal
					debt={completingDebt}
					isOpen={!!completingDebt}
					onClose={() => setCompletingDebt(null)}
				/>
			)}

			{showImport && (
				<ImportDebtsModal debts={debts} onClose={() => setShowImport(false)} />
			)}

			{showWidgetEditor && (
				<DashboardWidgetEditor
					isOpen={showWidgetEditor}
					widgets={widgets}
					isSaving={isSaving}
					onClose={() => setShowWidgetEditor(false)}
					onSave={async (nextWidgets) => {
						try {
							await saveWidgets(nextWidgets);
							toast.success(t("saved"));
							setShowWidgetEditor(false);
						} catch {
							toast.error(t("saveError"));
						}
					}}
				/>
			)}
		</ProtectedRoute>
	);
}
