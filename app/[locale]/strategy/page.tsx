"use client";

import PayoffPlanner from "@/components/strategy/PayoffPlanner";
import SkeletonDebtsList from "@/components/ui/skeletons/SkeletonDebtsList";
import SkeletonSummaryStats from "@/components/ui/skeletons/SkeletonSummaryStats";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";

export default function StrategyPage() {
	const { user, loading } = useAuthRedirect();

	if (loading) {
		return (
			<div className="space-y-4">
				<SkeletonSummaryStats />
				<SkeletonDebtsList />
			</div>
		);
	}

	if (!user) {
		return null;
	}

	return <PayoffPlanner />;
}
