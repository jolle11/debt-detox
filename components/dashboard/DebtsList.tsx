import { useTranslations } from "next-intl";
import DebtCard from "@/components/dashboard/DebtCard";
import DebtFilterTabs from "@/components/dashboard/DebtFilterTabs";
import DebtSortControl from "@/components/dashboard/DebtSortControl";
import EmptyState from "@/components/dashboard/EmptyState";
import { DEBT_FILTERS, useDebtFilter } from "@/hooks/useDebtFilter";
import { useDebtSorting } from "@/hooks/useDebtSorting";
import { useUrlState } from "@/hooks/useUrlState";
import type { Debt, Payment } from "@/lib/types";

interface DebtsListProps {
	debts: Debt[];
	payments: Payment[];
	onEdit?: (debt: Debt) => void;
	onDelete?: (debt: Debt) => void;
	onComplete?: (debt: Debt) => void;
	onAddDebt?: () => void;
}

export default function DebtsList({
	debts,
	payments,
	onEdit,
	onDelete,
	onComplete,
	onAddDebt,
}: DebtsListProps) {
	const t = useTranslations();
	const [activeFilter, setActiveFilter] = useUrlState(
		"status",
		DEBT_FILTERS,
		"active",
	);
	const { filteredDebts, counts } = useDebtFilter(debts, activeFilter);
	const { preference, sortedDebts, isSaving, saveSort } = useDebtSorting(
		filteredDebts,
		payments,
	);

	return (
		<div className="card panel">
			<div className="card-body gap-4 sm:p-5 p-4 sm:p-5">
				<h2 className="card-title text-lg">{t("dashboard.title")}</h2>

				<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
					<DebtFilterTabs
						activeFilter={activeFilter}
						onFilterChange={setActiveFilter}
						counts={counts}
					/>
					<DebtSortControl
						preference={preference}
						isSaving={isSaving}
						onChange={saveSort}
					/>
				</div>

				<div className="space-y-2">
					{sortedDebts.map((debt) => (
						<DebtCard
							key={debt.id}
							sortBy={preference.by}
							debt={debt}
							payments={payments}
							onEdit={onEdit}
							onDelete={onDelete}
							onComplete={onComplete}
						/>
					))}
				</div>

				{/* Empty state */}
				{filteredDebts.length === 0 && (
					<EmptyState filterType={activeFilter} onAddDebt={onAddDebt} />
				)}
			</div>
		</div>
	);
}
