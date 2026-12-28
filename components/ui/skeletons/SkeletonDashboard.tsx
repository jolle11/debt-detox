import { summaryGridClass } from "@/lib/dashboardWidgets";
import Skeleton from "./Skeleton";
import SkeletonDebtsList from "./SkeletonDebtsList";
import SkeletonSummaryStats from "./SkeletonSummaryStats";

/** The dashboard's blocks, in the same order. */
export default function SkeletonDashboard({ widgets = 4 }) {
	return (
		<div className="space-y-4">
			<div className="flex justify-end gap-1">
				<Skeleton className="h-8 w-24" />
				<Skeleton className="h-8 w-24" />
				<Skeleton className="h-8 w-28" />
			</div>
			{widgets > 0 && (
				<SkeletonSummaryStats
					count={widgets}
					className={summaryGridClass(widgets)}
				/>
			)}
			<div className="card bg-base-100 border border-base-300">
				<div className="card-body p-4 gap-4">
					<Skeleton className="h-7 w-40" />
					<Skeleton className="h-5 w-48" />
					{Array.from({ length: 2 }).map((_, index) => (
						<div key={index} className="flex items-center gap-3">
							<Skeleton className="h-4 w-14" />
							<Skeleton className="h-5 flex-1" />
							<Skeleton className="h-5 w-16" />
							<Skeleton className="h-8 w-8" />
						</div>
					))}
				</div>
			</div>
			<Skeleton className="h-[74px] w-full rounded-box" />
			<SkeletonDebtsList />
		</div>
	);
}
