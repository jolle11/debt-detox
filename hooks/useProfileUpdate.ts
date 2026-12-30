"use client";

import type { RecordModel } from "pocketbase";
import { useState } from "react";
import { toast } from "sonner";
import pb from "@/lib/pocketbase";

interface UseProfileUpdateOptions {
	user: RecordModel;
	refreshUser?: () => Promise<void>;
	/** Only when the page itself doesn't show the change. */
	successMessage?: string;
	errorMessage: string;
}

export function useProfileUpdate({
	user,
	refreshUser,
	successMessage,
	errorMessage,
}: UseProfileUpdateOptions) {
	const [isEditing, setIsEditing] = useState(false);
	const [loading, setLoading] = useState(false);

	const handleUpdate = async (updateData: Record<string, unknown>) => {
		setLoading(true);

		try {
			await pb
				.collection(user?.collectionName || "users")
				.update(user?.id, updateData);

			if (refreshUser) {
				await refreshUser();
			}

			if (successMessage) toast.success(successMessage);
			setIsEditing(false);
			return true;
		} catch {
			toast.error(errorMessage);
			return false;
		} finally {
			setLoading(false);
		}
	};

	const startEditing = () => setIsEditing(true);

	const cancelEditing = () => setIsEditing(false);

	return {
		isEditing,
		loading,
		handleUpdate,
		startEditing,
		cancelEditing,
	};
}
