import Skeleton from "./Skeleton";

/** Same shape as DebtPaymentsList. */
export default function SkeletonPaymentsList() {
	return (
		<div className="card bg-base-100 shadow-sm">
			<div className="card-body p-4">
				<Skeleton className="h-7 w-40 mb-2" />
				<div className="divide-y divide-base-300">
					{Array.from({ length: 7 }).map((_, index) => (
						<div key={index} className="flex justify-between gap-4 py-3">
							<Skeleton className="h-4 w-28" />
							<Skeleton className="h-4 w-16" />
							<Skeleton className="h-4 w-16" />
							<Skeleton className="hidden h-4 w-16 sm:block" />
							<Skeleton className="hidden h-4 w-24 sm:block" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
