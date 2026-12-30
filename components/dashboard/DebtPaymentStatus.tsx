"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { MarkPaymentAsPaidFn } from "@/hooks/usePayments";
import { useToast } from "@/hooks/useToast";
import { displayDateOnly } from "@/lib/dateOnly";
import { getMonthPaymentStatus } from "@/lib/paymentPlan";
import type { Debt, Payment } from "@/lib/types";

interface DebtPaymentStatusProps {
	debt: Debt;
	payments: Payment[];
	/** Without it only the status is shown, with no button. */
	onMarkPaymentAsPaid?: MarkPaymentAsPaidFn;
}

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
}: DebtPaymentStatusProps) {
	const [isProcessing, setIsProcessing] = useState(false);
	const t = useTranslations("paymentStatus");
	const locale = useLocale();
	const toast = useToast();
	const { status, due, overdueCount } = getMonthPaymentStatus(debt, payments);

	if (status === "due" && onMarkPaymentAsPaid) {
		const handleMarkAsPaid = async () => {
			if (isProcessing || !debt.id || !due) return;
			setIsProcessing(true);
			try {
				await onMarkPaymentAsPaid(debt.id, due.month, due.year);
			} catch {
				toast.error("markPaidError");
			} finally {
				setIsProcessing(false);
			}
		};

		return (
			<button
				onClick={handleMarkAsPaid}
				disabled={isProcessing}
				type="button"
				className="btn btn-outline btn-sm"
			>
				{isProcessing && (
					<span className="loading loading-spinner loading-sm"></span>
				)}
				{t("markAsPaid")}
			</button>
		);
	}

	if (overdueCount > 0 && (status === "overdue" || status === "due")) {
		return (
			<span className="badge badge-error badge-sm whitespace-nowrap">
				{t("overdue", { count: overdueCount })}
			</span>
		);
	}

	return (
		<span className="text-sm text-base-content/70">
			{status === "due"
				? t("dueOn", { date: displayDateOnly(due?.date, locale) })
				: t(LABELS[status], { count: overdueCount })}
		</span>
	);
}
