import Skeleton from "./Skeleton";
import SkeletonSummaryStats from "./SkeletonSummaryStats";

/** The metrics page: two rows of figures and three charts. */
export default function SkeletonMetrics() {
	return (
		<div className="space-y-4">
			<div className="space-y-2">
				<Skeleton className="h-8 w-40" />
				<Skeleton className="h-4 w-64" />
			</div>
			<SkeletonSummaryStats />
			<SkeletonSummaryStats count={2} className="grid-cols-2" />
			<Skeleton className="h-96 w-full rounded-box" />
			<div className="grid gap-4 lg:grid-cols-2">
				<Skeleton className="h-72 rounded-box" />
				<Skeleton className="h-72 rounded-box" />
			</div>
		</div>
	);
}
