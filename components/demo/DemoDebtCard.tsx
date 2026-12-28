"use client";

import { PencilIcon, TrashIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import DebtPaymentStatus from "@/components/dashboard/DebtPaymentStatus";
import DebtRow, { ROW_TARGET } from "@/components/dashboard/DebtRow";
import type { DebtSortKey } from "@/lib/debtSorting";
import type { Debt, Payment } from "@/lib/types";

interface DemoDebtCardProps {
	debt: Debt;
	payments: Payment[];
	sortBy?: DebtSortKey;
	onDebtClick: (debt: Debt) => void;
	/** Every change is refused with a notice: the demo is read-only. */
	onReadOnly: () => void;
}

export default function DemoDebtCard({
	debt,
	payments,
	sortBy,
	onDebtClick,
	onReadOnly,
}: DemoDebtCardProps) {
	const t = useTranslations("dashboard.debt.actions");
	const debtPayments = payments.filter(
		(payment) => payment.debt_id === debt.id,
	);

	return (
		<DebtRow
			debt={debt}
			payments={debtPayments}
			sortBy={sortBy}
			userId="demo-user"
			name={
				<button
					type="button"
					className={`${ROW_TARGET} cursor-pointer`}
					onClick={() => onDebtClick(debt)}
				>
					{debt.name}
				</button>
			}
			status={
				<DebtPaymentStatus
					debt={debt}
					payments={debtPayments}
					onMarkPaymentAsPaid={async () => onReadOnly()}
					compact
				/>
			}
			actions={
				<div className="flex">
					<button
						type="button"
						className="btn btn-ghost btn-sm btn-square"
						aria-label={`${t("edit")}: ${debt.name}`}
						onClick={onReadOnly}
					>
						<PencilIcon size={16} />
					</button>
					<button
						type="button"
						className="btn btn-ghost btn-sm btn-square"
						aria-label={`${t("delete")}: ${debt.name}`}
						onClick={onReadOnly}
					>
						<TrashIcon size={16} />
					</button>
				</div>
			}
		/>
	);
}
