"use client";

import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { MarkPaymentAsPaidFn } from "@/hooks/usePayments";
import { Link } from "@/i18n/routing";
import type { DebtSortKey } from "@/lib/debtSorting";
import type { Debt, Payment } from "@/lib/types";
import DebtActions from "./DebtActions";
import DebtPaymentStatus from "./DebtPaymentStatus";
import DebtRow, { ROW_TARGET } from "./DebtRow";

interface DebtCardProps {
	sortBy?: DebtSortKey;
	debt: Debt;
	payments: Payment[];
	onMarkPaymentAsPaid: MarkPaymentAsPaidFn;
	onEdit?: (debt: Debt) => void;
	onDelete?: (debt: Debt) => void;
	onComplete?: (debt: Debt) => void;
}

export default function DebtCard({
	sortBy,
	debt,
	payments,
	onMarkPaymentAsPaid,
	onEdit,
	onDelete,
	onComplete,
}: DebtCardProps) {
	const { user } = useAuth();
	const debtPayments = useMemo(
		() => payments.filter((p) => p.debt_id === debt.id),
		[payments, debt.id],
	);

	return (
		<DebtRow
			debt={debt}
			payments={debtPayments}
			sortBy={sortBy}
			userId={user?.id}
			name={
				<Link href={`/debt/${debt.id}`} className={ROW_TARGET}>
					{debt.name}
				</Link>
			}
			status={
				<DebtPaymentStatus
					debt={debt}
					payments={debtPayments}
					onMarkPaymentAsPaid={onMarkPaymentAsPaid}
					compact
				/>
			}
			actions={
				<DebtActions
					debt={debt}
					onEdit={onEdit}
					onDelete={onDelete}
					onComplete={onComplete}
				/>
			}
		/>
	);
}
