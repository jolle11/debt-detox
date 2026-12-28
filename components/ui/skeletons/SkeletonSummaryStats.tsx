import Skeleton from "./Skeleton";

interface SkeletonSummaryStatsProps {
	count?: number;
	className?: string;
}

/** Same shape as a grid of StatCard. */
export default function SkeletonSummaryStats({
	count = 4,
	className = "grid-cols-2 lg:grid-cols-4",
}: SkeletonSummaryStatsProps) {
	return (
		<div className={`grid gap-2 sm:gap-4 ${className}`}>
			{Array.from({ length: count }).map((_, index) => (
				<div
					key={index}
					className="bg-base-100 rounded-xl border border-base-300 p-3 sm:p-4"
				>
					<Skeleton className="h-4 w-24 sm:h-5" />
					<Skeleton className="mt-1 h-6 w-20 sm:h-7 lg:h-8" />
					<Skeleton className="mt-1 h-4 w-24" />
				</div>
			))}
		</div>
	);
}
