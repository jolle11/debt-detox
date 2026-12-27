"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ImportedDebt } from "@/lib/importDebts";
import pb from "@/lib/pocketbase";

interface ImportInput {
	debts: ImportedDebt[];
	/** Registers every installment due before this month as paid. */
	markHistory: boolean;
}

export function useImportDebts() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ debts, markHistory }: ImportInput) =>
			pb.send<{ created: number }>("/api/debt-detox/debts/import", {
				method: "POST",
				body: { debts, mark_history: markHistory },
			}),
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["debts"] });
			void queryClient.invalidateQueries({ queryKey: ["payments"] });
		},
	});
}
