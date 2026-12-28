"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import DebtPaymentsList from "@/components/dashboard/DebtPaymentsList";
import DebtStructure from "@/components/debt/detail/DebtStructure";
import DebtSummary from "@/components/debt/detail/DebtSummary";
import type { Debt } from "@/lib/types";
import { useDemoContext } from "./DemoProvider";

interface DemoDebtDetailProps {
	debt: Debt;
	onBack: () => void;
}

export default function DemoDebtDetail({ debt, onBack }: DemoDebtDetailProps) {
	const t = useTranslations();
	const { payments } = useDemoContext();
	const debtPayments = payments.filter((p) => p.debt_id === debt.id);

	return (
		<div className="w-full space-y-4">
			<div className="flex items-center gap-3">
				<button type="button" onClick={onBack} className="btn btn-ghost btn-sm">
					<ArrowLeftIcon className="w-4 h-4" />
					{t("common.back")}
				</button>
				<div className="min-w-0">
					<h3 className="truncate text-xl font-bold">{debt.name}</h3>
					<p className="truncate text-sm text-base-content/60">{debt.entity}</p>
				</div>
			</div>
			<DebtSummary
				debt={debt}
				payments={debtPayments}
				onMarkPaymentAsPaid={async () => alert(t("landing.demo.readOnly"))}
			/>
			<DebtStructure debt={debt} />
			<DebtPaymentsList debt={debt} payments={debtPayments} readOnly />
		</div>
	);
}
