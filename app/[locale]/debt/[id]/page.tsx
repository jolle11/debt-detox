"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import DebtCollaboration from "@/components/collaboration/DebtCollaboration";
import DebtPaymentsList from "@/components/dashboard/DebtPaymentsList";
import AddExtraPaymentModal from "@/components/debt/AddExtraPaymentModal";
import CompleteDebtModal from "@/components/debt/CompleteDebtModal";
import DeleteDebtModal from "@/components/debt/DeleteDebtModal";
import DebtFinancing from "@/components/debt/detail/DebtFinancing";
import DebtHeader from "@/components/debt/detail/DebtHeader";
import DebtNotFound from "@/components/debt/detail/DebtNotFound";
import DebtProductImage from "@/components/debt/detail/DebtProductImage";
import DebtSavingsCalculator from "@/components/debt/detail/DebtSavingsCalculator";
import DebtSimulator from "@/components/debt/detail/DebtSimulator";
import DebtStructure from "@/components/debt/detail/DebtStructure";
import DebtSummary from "@/components/debt/detail/DebtSummary";
import EditDebtModal from "@/components/debt/EditDebtModal";
import ShareDebtModal from "@/components/debt/ShareDebtModal";
import ExportMenu from "@/components/ui/ExportMenu";
import SkeletonDebtDetail from "@/components/ui/skeletons/SkeletonDebtDetail";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useCurrency } from "@/hooks/useCurrency";
import { usePayments } from "@/hooks/usePayments";
import { useRouter } from "@/i18n/routing";
import type { Debt } from "@/lib/types";
import { calculatePaymentStats } from "@/utils/debtCalculations";

export default function DebtDetailPage() {
	const t = useTranslations();
	const params = useParams();
	const router = useRouter();
	const { user, loading: authLoading } = useAuthRedirect();
	const { debts, isLoading: debtsLoading } = useDebtsContext();
	const { formatCurrency } = useCurrency();
	const [debt, setDebt] = useState<Debt | null>(null);
	const [showEditModal, setShowEditModal] = useState(false);
	const [showDeleteModal, setShowDeleteModal] = useState(false);
	const [showCompleteModal, setShowCompleteModal] = useState(false);
	const [showExtraPaymentModal, setShowExtraPaymentModal] = useState(false);
	const [showShareModal, setShowShareModal] = useState(false);
	const [isClient, setIsClient] = useState(false);
	const {
		payments,
		isLoading: paymentsLoading,
		markPaymentAsPaid,
	} = usePayments(debt?.id);

	useEffect(() => {
		setIsClient(true);
	}, []);

	useEffect(() => {
		const debtId = params.id as string;
		const foundDebt = debts.find((d) => d.id === debtId);
		setDebt(foundDebt || null);
	}, [params.id, debts]);

	// Show loading skeleton during SSR or while loading
	if (!isClient || authLoading || debtsLoading || paymentsLoading || !user) {
		return <SkeletonDebtDetail />;
	}

	// Show not found only after client-side hydration
	if (!debt) {
		return <DebtNotFound onBack={() => router.back()} />;
	}

	const paymentStats = calculatePaymentStats(debt, payments);
	const isFullyPaid = paymentStats.pendingAmount === 0;
	const isCompleted = Boolean(debt.completed_at);

	return (
		<div>
			<DebtHeader
				debt={debt}
				payments={payments}
				formatCurrency={formatCurrency}
				onEdit={() => setShowEditModal(true)}
				onDelete={() => setShowDeleteModal(true)}
				onComplete={() => setShowCompleteModal(true)}
				onAddExtraPayment={() => setShowExtraPaymentModal(true)}
				onShare={() => setShowShareModal(true)}
				onBack={() => router.back()}
				exportAction={
					<ExportMenu
						iconOnly
						debts={[debt]}
						payments={payments}
						filename={`debt-detox-${debt.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
						title={debt.name}
					/>
				}
			/>

			{/* Alert when debt is fully paid but not marked as completed */}
			{isFullyPaid && !isCompleted && debt.user_id === user.id && (
				<div className="card panel mb-4 flex-row flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
					<div>
						<h2 className="font-semibold">
							{t("debtDetail.fullyPaidAlert.title")}
						</h2>
						<p className="text-sm text-base-content/70">
							{t("debtDetail.fullyPaidAlert.description")}
						</p>
					</div>
					<button
						type="button"
						className="btn btn-outline btn-sm"
						onClick={() => setShowCompleteModal(true)}
					>
						{t("debtDetail.fullyPaidAlert.completeButton")}
					</button>
				</div>
			)}

			<div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
				<div className="xl:col-span-3 space-y-4">
					<DebtSummary
						debt={debt}
						payments={payments}
						onMarkPaymentAsPaid={markPaymentAsPaid}
					/>

					<DebtStructure debt={debt} />

					<DebtCollaboration debt={debt} />

					<DebtFinancing
						debt={debt}
						payments={payments}
						formatCurrency={formatCurrency}
					/>

					{/* Payments List */}
					<DebtPaymentsList
						debt={debt}
						payments={payments}
						isLoading={paymentsLoading}
					/>

					<DebtProductImage
						debt={debt}
						payments={payments}
						formatCurrency={formatCurrency}
					/>
				</div>

				<div className="space-y-4">
					<DebtSimulator
						debt={debt}
						payments={payments}
						formatCurrency={formatCurrency}
						paymentStats={paymentStats}
					/>

					<DebtSavingsCalculator
						debt={debt}
						payments={payments}
						formatCurrency={formatCurrency}
						paymentStats={paymentStats}
					/>
				</div>
			</div>

			{/* Edit Modal */}
			<EditDebtModal
				debt={debt}
				isOpen={showEditModal}
				onClose={() => setShowEditModal(false)}
				onSuccess={() => {
					setShowEditModal(false);
				}}
			/>

			{/* Delete Modal */}
			<DeleteDebtModal
				debt={debt}
				isOpen={showDeleteModal}
				onClose={() => setShowDeleteModal(false)}
				onSuccess={() => {
					router.push("/dashboard");
				}}
			/>

			{/* Complete Modal */}
			<CompleteDebtModal
				debt={debt}
				isOpen={showCompleteModal}
				onClose={() => setShowCompleteModal(false)}
				onSuccess={() => {
					setShowCompleteModal(false);
				}}
			/>

			{/* Extra Payment Modal */}
			<AddExtraPaymentModal
				debt={debt}
				isOpen={showExtraPaymentModal}
				onClose={() => setShowExtraPaymentModal(false)}
				onSuccess={() => {
					setShowExtraPaymentModal(false);
				}}
			/>

			{/* Share Modal */}
			<ShareDebtModal
				debt={debt}
				isOpen={showShareModal}
				onClose={() => setShowShareModal(false)}
			/>
		</div>
	);
}
