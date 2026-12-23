"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import pb from "@/lib/pocketbase";
import type { SharedProfile } from "@/lib/types";
import { COLLECTIONS } from "@/lib/types";

export type ExpiresIn = "24h" | "7d" | "30d" | "never";

interface ShareProfileOptions {
	expiresIn: ExpiresIn;
	showAmounts: boolean;
	showDebtList: boolean;
	showCompleted: boolean;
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

export function useShareProfile(enabled = true) {
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const queryKey = ["sharedProfiles", user?.id];

	const linksQuery = useQuery({
		queryKey,
		queryFn: async () => {
			try {
				const records = await pb
					.collection(COLLECTIONS.SHARED_PROFILES)
					.getFullList({
						filter: pb.filter(
							"user_id = {:userId} && deleted = null && expires_at > @now",
							{ userId: user?.id },
						),
						sort: "-created",
					});
				return records as unknown as SharedProfile[];
			} catch {
				return [];
			}
		},
		enabled: enabled && Boolean(user),
		staleTime: 30_000,
	});

	const createMutation = useMutation({
		mutationFn: async (options: ShareProfileOptions): Promise<string> => {
			if (!user) throw new Error("Missing user");
			const token = crypto.randomUUID();
			await pb.collection(COLLECTIONS.SHARED_PROFILES).create({
				token,
				user_id: user.id,
				expires_at: getExpirationDate(options.expiresIn),
				show_amounts: options.showAmounts,
				show_debt_list: options.showDebtList,
				show_completed: options.showCompleted,
			});

			const baseUrl = window.location.origin;
			return `${baseUrl}/share/profile/${token}`;
		},
	});

	const revokeMutation = useMutation({
		mutationFn: (id: string) =>
			pb.collection(COLLECTIONS.SHARED_PROFILES).update(id, {
				deleted: new Date().toISOString(),
			}),
		onSuccess: (_record, id) => {
			queryClient.setQueryData<SharedProfile[]>(queryKey, (prev) =>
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
