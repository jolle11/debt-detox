"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import pb from "@/lib/pocketbase";
import type { SharedDebt } from "@/lib/types";
import { COLLECTIONS } from "@/lib/types";

export type ExpiresIn = "24h" | "7d" | "30d" | "never";

interface ShareOptions {
	expiresIn: ExpiresIn;
	showAmounts: boolean;
	showEntity: boolean;
	showDates: boolean;
}

function getExpirationDate(expiresIn: ExpiresIn): string {
	if (expiresIn === "never") {
		return new Date("9999-12-31T23:59:59.999Z").toISOString();
	}
	const now = new Date();
	switch (expiresIn) {
		case "24h":
			now.setHours(now.getHours() + 24);
			break;
		case "7d":
			now.setDate(now.getDate() + 7);
			break;
		case "30d":
			now.setDate(now.getDate() + 30);
			break;
	}
	return now.toISOString();
}

export function useShareDebt(debtId?: string, enabled = true) {
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const queryKey = ["sharedDebts", user?.id, debtId];

	const linksQuery = useQuery({
		queryKey,
		queryFn: async () => {
			try {
				const records = await pb
					.collection(COLLECTIONS.SHARED_DEBTS)
					.getFullList({
						filter: pb.filter(
							"debt_id = {:debtId} && user_id = {:userId} && deleted = null && expires_at > @now",
							{ debtId, userId: user?.id },
						),
						sort: "-created",
					});
				return records as unknown as SharedDebt[];
			} catch {
				return [];
			}
		},
		enabled: enabled && Boolean(user && debtId),
		staleTime: 30_000,
	});

	const createMutation = useMutation({
		mutationFn: async (options: ShareOptions): Promise<string> => {
			if (!user || !debtId) throw new Error("Missing user or debt ID");
			const token = crypto.randomUUID();
			await pb.collection(COLLECTIONS.SHARED_DEBTS).create({
				token,
				debt_id: debtId,
				user_id: user.id,
				expires_at: getExpirationDate(options.expiresIn),
				show_amounts: options.showAmounts,
				show_entity: options.showEntity,
				show_dates: options.showDates,
			});

			const baseUrl = window.location.origin;
			return `${baseUrl}/share/${token}`;
		},
	});

	const revokeMutation = useMutation({
		mutationFn: (id: string) =>
			pb.collection(COLLECTIONS.SHARED_DEBTS).update(id, {
				deleted: new Date().toISOString(),
			}),
		onSuccess: (_record, id) => {
			queryClient.setQueryData<SharedDebt[]>(queryKey, (prev) =>
				prev?.filter((link) => link.id !== id),
			);
		},
	});

	const fetchActiveLinks = async () => {
		await queryClient.invalidateQueries({ queryKey });
	};

	return {
		createShareLink: createMutation.mutateAsync,
		fetchActiveLinks,
		revokeLink: async (id: string) => {
			await revokeMutation.mutateAsync(id);
		},
		activeLinks: linksQuery.data ?? [],
		isLoading: createMutation.isPending,
		isLoadingLinks: linksQuery.isFetching,
	};
}
