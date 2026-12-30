"use client";

import { useState } from "react";

/**
 * State kept in the query string, so a reload, the back button or a copied link
 * bring back the same view. Only read it from components rendered after the
 * data loads: the server doesn't know the value.
 */
export function useUrlState<T extends string>(
	key: string,
	allowed: readonly T[],
	fallback: T,
) {
	const [value, setValue] = useState<T>(() => {
		if (typeof window === "undefined") return fallback;
		const found = new URLSearchParams(window.location.search).get(key);
		return allowed.find((option) => option === found) ?? fallback;
	});

	const update = (next: T) => {
		setValue(next);
		const url = new URL(window.location.href);
		if (next === fallback) url.searchParams.delete(key);
		else url.searchParams.set(key, next);
		window.history.replaceState(null, "", url);
	};

	return [value, update] as const;
}
