import type { Debt, Payment } from "@/lib/types";

export interface PaymentStats {
	/** Monthly installments registered, without the separate final payment. */
	paidInstallments: number;
	/** Payments of the plan, the final one included. */
	paidPayments: number;
	totalPayments: number;
	pendingPayments: number;
	totalAmount: number;
	paidAmount: number;
	pendingAmount: number;
	/** The part of the pending amount owed through monthly installments. */
	pendingInstallmentsAmount: number;
}

export interface DebtDetailProps {
	debt: Debt;
	payments: Payment[];
	formatCurrency: (amount: number) => string;
	isLoading?: boolean;
}

export interface DebtHeaderProps extends DebtDetailProps {
	onEdit: () => void;
	onDelete: () => void;
	onComplete: () => void;
	onAddExtraPayment: () => void;
	onShare: () => void;
	onBack: () => void;
	exportAction?: React.ReactNode;
}

export interface DebtPaymentDetailsProps extends DebtDetailProps {
	paymentStats: PaymentStats;
}

export interface DebtProductImageProps extends DebtDetailProps {}
