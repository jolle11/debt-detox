"use client";

import MetricsDashboard from "@/components/metrics/MetricsDashboard";
import SkeletonMetrics from "@/components/ui/skeletons/SkeletonMetrics";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";

export default function MetricsPage() {
	const { user, loading } = useAuthRedirect();

	if (loading) {
		return <SkeletonMetrics />;
	}

	if (!user) {
		return null;
	}

	return <MetricsDashboard />;
}
