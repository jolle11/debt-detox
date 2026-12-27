"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import pb from "@/lib/pocketbase";
import {
	COLLECTIONS,
	type ExtraPaymentStrategy,
	type Payment,
} from "@/lib/types";

export interface PaymentRef {
	debt_id: string;
	year: number;
	month: number;
}

interface UsePaymentsReturn {
	payments: Payment[];
	isLoading: boolean;
	error: string | null;
	refetch: () => void;
	/** The server sets the amount: the planned one, or less if less is owed. */
	markPaymentAsPaid: (
		debtId: string,
		month: number,
		year: number,
	) => Promise<void>;
	markPaymentsAsPaid: (items: PaymentRef[]) => Promise<void>;
	confirmHistoricalPayments: (debtId: string) => Promise<void>;
	unmarkPaymentAsPaid: (paymentId: string) => Promise<void>;
	reactivateDebt: (paymentId: string) => Promise<void>;
	updatePaymentAmount: (paymentId: string, amount: number) => Promise<void>;
	/** `planRestored` is false if the plan had been edited since. */
	deleteExtraPayment: (paymentId: string) => Promise<{ planRestored: boolean }>;
	addExtraPayment: (
		debtId: string,
		amount: number,
		strategy?: ExtraPaymentStrategy,
	) => Promise<void>;
}

export type MarkPaymentAsPaidFn = UsePaymentsReturn["markPaymentAsPaid"];

const fetchPayments = async (): Promise<Payment[]> => {
	if (!pb.authStore.isValid) return [];
	// The collection rules already limit this to the user's own debts.
	const records = await pb
		.collection(COLLECTIONS.PAYMENTS)
		.getFullList({ filter: "deleted = null", sort: "-year,-month" });
	return records as unknown as Payment[];
};

// Same limit as the bulk route in pocketbase/pb_hooks/payments.pb.js.
const MAX_BULK = 500;
const NO_PAYMENTS: Payment[] = [];

/** The user's payments, or only those of one debt. All share one request. */
export function usePayments(debtId?: string): UsePaymentsReturn {
	const queryClient = useQueryClient();
	const { user } = useAuth();

	const {
		data = NO_PAYMENTS,
		isLoading,
		error,
		refetch,
	} = useQuery({
		queryKey: ["payments", user?.id],
		queryFn: fetchPayments,
		enabled: !!user?.id,
	});
	const payments = useMemo(
		() =>
			debtId ? data.filter((payment) => payment.debt_id === debtId) : data,
		[data, debtId],
	);

	// Payments move the plan and the status of their debt.
	const send = async <T>(url: string, method: string, body?: object) => {
		if (!user?.id) throw new Error("Usuario no autenticado");
		const result = await pb.send<T>(`/api/debt-detox/${url}`, { method, body });
		void queryClient.invalidateQueries({ queryKey: ["payments"] });
		void queryClient.invalidateQueries({ queryKey: ["debts"] });
		return result;
	};

	return {
		payments,
		isLoading,
		error: error?.message || null,
		refetch,
		markPaymentAsPaid: async (id, month, year) => {
			await send(`debts/${id}/payments/${year}/${month}`, "PUT", {});
		},
		markPaymentsAsPaid: async (items) => {
			for (let start = 0; start < items.length; start += MAX_BULK)
				await send("payments/bulk", "POST", {
					items: items.slice(start, start + MAX_BULK),
				});
		},
		confirmHistoricalPayments: async (id) => {
			await send(`debts/${id}/historical-payments`, "POST");
		},
		unmarkPaymentAsPaid: async (id) => {
			await send(`payments/${id}/unmark`, "POST");
		},
		reactivateDebt: async (id) => {
			await send(`payments/${id}/reactivate`, "POST");
		},
		updatePaymentAmount: async (id, amount) => {
			await send(`payments/${id}/amount`, "PATCH", { amount });
		},
		deleteExtraPayment: async (id) => {
			const result = await send<{ planRestored: boolean }>(
				`payments/${id}/extra`,
				"DELETE",
			);
			return { planRestored: result.planRestored !== false };
		},
		addExtraPayment: async (id, amount, strategy = "none") => {
			await send(`debts/${id}/extra-payment`, "POST", { amount, strategy });
		},
	};
}
