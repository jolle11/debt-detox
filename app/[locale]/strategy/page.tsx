"use client";

import PayoffPlanner from "@/components/strategy/PayoffPlanner";
import SkeletonStrategy from "@/components/ui/skeletons/SkeletonStrategy";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";

export default function StrategyPage() {
	const { user, loading } = useAuthRedirect();

	if (loading) {
		return <SkeletonStrategy />;
	}

	if (!user) {
		return null;
	}

	return <PayoffPlanner />;
}
