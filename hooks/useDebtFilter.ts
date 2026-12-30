import { useMemo } from "react";
import { calculateDebtStatus } from "@/lib/format";
import type { Debt } from "@/lib/types";

export const DEBT_FILTERS = ["all", "active", "completed"] as const;
export type DebtFilterType = (typeof DEBT_FILTERS)[number];

export function useDebtFilter(debts: Debt[], activeFilter: DebtFilterType) {
	return useMemo(() => {
		const byStatus = {
			all: debts,
			active: debts.filter(
				(debt) => calculateDebtStatus(debt.completed_at) === "active",
			),
			completed: debts.filter(
				(debt) => calculateDebtStatus(debt.completed_at) === "completed",
			),
		};
		return {
			filteredDebts: byStatus[activeFilter],
			counts: {
				all: byStatus.all.length,
				active: byStatus.active.length,
				completed: byStatus.completed.length,
			},
		};
	}, [debts, activeFilter]);
}
