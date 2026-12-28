import Skeleton from "./Skeleton";

/** Same shape as DebtsList with its DebtRow entries. */
export default function SkeletonDebtsList() {
	return (
		<div className="card bg-base-100 shadow">
			<div className="card-body p-3 sm:p-5">
				<Skeleton className="h-7 w-48 mb-3 sm:mb-4" />
				<div className="flex flex-col gap-4 mb-4 lg:flex-row lg:justify-between sm:mb-6">
					<Skeleton className="h-11 w-full rounded-lg sm:w-80" />
					<Skeleton className="h-8 w-56" />
				</div>
				<div className="space-y-2">
					{Array.from({ length: 3 }).map((_, index) => (
						<div
							key={index}
							className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-base-300 p-3 sm:px-4"
						>
							<div className="w-full space-y-2 sm:w-auto sm:flex-1">
								<Skeleton className="h-5 w-40" />
								<Skeleton className="h-3 w-24" />
							</div>
							<div className="space-y-2">
								<Skeleton className="h-5 w-24" />
								<Skeleton className="h-3 w-24" />
							</div>
							<Skeleton className="h-8 w-28" />
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
