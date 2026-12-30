import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import DebtFilterTabs from "@/components/dashboard/DebtFilterTabs";
import DebtSortControl from "@/components/dashboard/DebtSortControl";
import EmptyState from "@/components/dashboard/EmptyState";
import { type DebtFilterType, useDebtFilter } from "@/hooks/useDebtFilter";
import {
	DEFAULT_SORT_DIRECTIONS,
	type DebtSortPreference,
	sortDebts,
} from "@/lib/debtSorting";
import type { Debt, Payment } from "@/lib/types";
import DemoDebtCard from "./DemoDebtCard";

interface DemoDebtsListProps {
	debts: Debt[];
	payments: Payment[];
	onDebtClick: (debt: Debt) => void;
	onReadOnly: () => void;
}

export default function DemoDebtsList({
	debts,
	payments,
	onDebtClick,
	onReadOnly,
}: DemoDebtsListProps) {
	const t = useTranslations();
	const locale = useLocale();
	const [preference, setPreference] = useState<DebtSortPreference>({
		by: "pending",
		direction: "asc",
	});
	const [activeFilter, setActiveFilter] = useState<DebtFilterType>("active");
	const { filteredDebts, counts } = useDebtFilter(debts, activeFilter);
	const sortedDebts = sortDebts(filteredDebts, payments, preference, locale);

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
						isSaving={false}
						onChange={async (next) => {
							setPreference((current) => ({
								...current,
								...next,
								direction:
									next.by && !next.direction
										? DEFAULT_SORT_DIRECTIONS[next.by]
										: (next.direction ?? current.direction),
							}));
						}}
					/>
				</div>

				<div className="space-y-2">
					{sortedDebts.map((debt) => (
						<DemoDebtCard
							key={debt.id}
							sortBy={preference.by}
							debt={debt}
							payments={payments}
							onDebtClick={onDebtClick}
							onReadOnly={onReadOnly}
						/>
					))}
				</div>

				{filteredDebts.length === 0 && (
					<EmptyState filterType={activeFilter} onAddDebt={onReadOnly} />
				)}
			</div>
		</div>
	);
}
