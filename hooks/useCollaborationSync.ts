"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import pb from "@/lib/pocketbase";

// One action can change dozens of records (completing a debt, for example).
const DEBOUNCE_MS = 500;
const POLL_MS = 30_000;
const BACKUP_POLL_MS = 5 * 60_000;

/** What to reload when a collection changes. */
const QUERIES: Record<string, string[]> = {
	debts: ["debts"],
	payments: ["payments"],
	// Joining or leaving a debt also changes what the user can see.
	debt_invitations: ["invitations", "debts", "payments"],
	// Sent on each (re)connection: something may have changed in between.
	PB_CONNECT: ["invitations", "debts", "payments"],
};
const ALL_QUERIES = QUERIES.PB_CONNECT;

/** Keeps the data fresh with realtime events; polls while they are down. */
export function useCollaborationSync() {
	const { user } = useAuth();
	const client = useQueryClient();
	useEffect(() => {
		if (!user?.id) return;
		let disposed = false;
		let connectedOnce = false;
		let lastRefresh = Date.now();
		let timer: ReturnType<typeof setTimeout> | undefined;
		const pending = new Set<string>();
		const unsubscribers: (() => void)[] = [];

		const refresh = (keys: string[]) => {
			for (const key of keys) pending.add(key);
			clearTimeout(timer);
			timer = setTimeout(() => {
				if (disposed) return;
				for (const key of pending)
					void client.invalidateQueries({ queryKey: [key] });
				pending.clear();
				lastRefresh = Date.now();
			}, DEBOUNCE_MS);
		};
		const keep = (subscription: Promise<() => void>) => {
			void subscription
				.then((unsubscribe) => {
					if (disposed) unsubscribe();
					else unsubscribers.push(unsubscribe);
				})
				.catch(() => {
					// Polling below covers it.
				});
		};

		keep(
			pb.realtime.subscribe("PB_CONNECT", () => {
				// The first one arrives with the data just loaded.
				if (connectedOnce) refresh(ALL_QUERIES);
				connectedOnce = true;
			}),
		);
		for (const collection of ["debts", "payments", "debt_invitations"])
			keep(
				pb
					.collection(collection)
					.subscribe("*", () => refresh(QUERIES[collection])),
			);

		const interval = setInterval(() => {
			if (document.visibilityState !== "visible") return;
			const wait = pb.realtime.isConnected ? BACKUP_POLL_MS : POLL_MS;
			if (Date.now() - lastRefresh >= wait - DEBOUNCE_MS) refresh(ALL_QUERIES);
		}, POLL_MS);
		return () => {
			disposed = true;
			clearTimeout(timer);
			clearInterval(interval);
			for (const unsubscribe of unsubscribers) unsubscribe();
		};
	}, [user?.id, client]);
}
