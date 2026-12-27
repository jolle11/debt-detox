import { cache } from "react";

export type ShareResult<T> =
	| { status: "ok"; data: T }
	| { status: "expired" }
	| { status: "unavailable" };

/** Only what the owner chose to show; the server leaves the rest out. */
export interface SharedInstallment {
	is_final: boolean;
	status: "paid" | "settled" | "overdue" | "pending";
	/** "YYYY-MM", only with dates shown. */
	period?: string;
	paid_date?: string;
	planned?: number;
	actual?: number;
}

export interface SharedDebtData {
	name: string;
	currency: string;
	show: { amounts: boolean; entity: boolean; dates: boolean };
	completed: boolean;
	progress: { percentage: number; paid: number; total: number };
	installments: SharedInstallment[];
	extras: Array<{ paid_date?: string; amount?: number }>;
	entity?: string;
	first_payment_date?: string;
	final_payment_date?: string;
	amounts?: {
		total: number;
		paid: number;
		remaining: number;
		monthly: number;
		down_payment: number;
		final_payment: number;
	};
}

export interface SharedProfileDebt {
	name: string;
	entity: string;
	progress: { percentage: number; paid: number; total: number };
	total?: number;
	remaining?: number;
	monthly?: number;
}

export interface SharedProfileData {
	name: string;
	currency: string;
	show: { amounts: boolean; debt_list: boolean; completed: boolean };
	active_count: number;
	average_progress: number;
	completed_count?: number;
	amounts?: {
		total: number;
		remaining: number;
		paid: number;
		monthly: number;
		completed?: number;
	};
	active?: SharedProfileDebt[];
	completed?: SharedProfileDebt[];
}

async function fetchShared<T>(
	kind: "debt" | "profile",
	token: string,
): Promise<ShareResult<T>> {
	const base =
		process.env.POCKETBASE_URL ||
		process.env.NEXT_PUBLIC_POCKETBASE_URL ||
		"http://127.0.0.1:8090";
	try {
		const response = await fetch(
			`${base.replace(/\/$/, "")}/api/debt-detox/share/${kind}`,
			{
				headers: { "x-share-token": token },
				cache: "no-store",
				signal: AbortSignal.timeout(10_000),
			},
		);
		if (response.status === 404) return { status: "expired" };
		if (!response.ok) return { status: "unavailable" };
		return { status: "ok", data: (await response.json()) as T };
	} catch {
		return { status: "unavailable" };
	}
}

// The metadata and the page of one visit share the request.
export const getSharedDebt = cache((token: string) =>
	fetchShared<SharedDebtData>("debt", token),
);

export const getSharedProfile = cache((token: string) =>
	fetchShared<SharedProfileData>("profile", token),
);
