"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { MarkPaymentAsPaidFn } from "@/hooks/usePayments";
import { useToast } from "@/hooks/useToast";
import { getMonthPaymentStatus } from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";

interface DebtPaymentStatusProps {
	debt: Debt;
	payments: Payment[];
	onMarkPaymentAsPaid: MarkPaymentAsPaidFn;
	compact?: boolean;
}

const BADGES = {
	completed: "badge-success",
	notStarted: "badge-neutral",
	overdue: "badge-error",
	paid: "badge-success",
	none: "badge-ghost",
} as const;

const LABELS = {
	completed: "completed",
	notStarted: "pendingStart",
	overdue: "overdue",
	paid: "monthlyPaid",
	none: "nothingDue",
} as const;

export default function DebtPaymentStatus({
	debt,
	payments,
	onMarkPaymentAsPaid,
	compact = false,
}: DebtPaymentStatusProps) {
	const [isProcessing, setIsProcessing] = useState(false);
	const t = useTranslations("paymentStatus");
	const toast = useToast();
	const { status, due, overdueCount } = getMonthPaymentStatus(debt, payments);

	if (status !== "due") {
		return (
			<div
				className={`badge ${BADGES[status]} ${compact ? "badge-sm whitespace-nowrap" : "badge-lg"}`}
			>
				{t(LABELS[status], { count: overdueCount })}
			</div>
		);
	}

	const handleMarkAsPaid = async () => {
		if (isProcessing || !debt.id || !due) return;
		setIsProcessing(true);
		try {
			await onMarkPaymentAsPaid(debt.id, due.month, due.year);
		} catch {
			toast.error("genericError");
		} finally {
			setIsProcessing(false);
		}
	};

	return (
		<button
			onClick={handleMarkAsPaid}
			disabled={isProcessing}
			type="button"
			className={`btn btn-primary ${compact ? "btn-sm whitespace-nowrap" : "btn-sm sm:btn-md"}`}
		>
			{isProcessing ? (
				<span className="loading loading-spinner loading-sm"></span>
			) : (
				t(compact ? "payInstallment" : "markAsPaid")
			)}
		</button>
	);
}
