import Skeleton from "./Skeleton";
import SkeletonPaymentsList from "./SkeletonPaymentsList";

/** Same blocks as the debt page: header, summary, terms and installments. */
export default function SkeletonDebtDetail() {
	return (
		<div className="container mx-auto px-4 py-6">
			<div className="flex items-center gap-3 mb-4">
				<Skeleton className="h-8 w-16" />
				<div className="space-y-2">
					<Skeleton className="h-6 w-48" />
					<Skeleton className="h-4 w-32" />
				</div>
			</div>

			<div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
				<div className="xl:col-span-3 space-y-4">
					<div className="card bg-base-100 border border-base-300">
						<div className="card-body gap-5 p-4 sm:p-5">
							<div className="flex flex-wrap items-end justify-between gap-4">
								<div className="space-y-2">
									<Skeleton className="h-4 w-32" />
									<Skeleton className="h-9 w-40" />
								</div>
								<Skeleton className="h-10 w-56" />
							</div>
							<div className="space-y-2">
								<Skeleton className="h-3 w-full rounded-full" />
								<div className="flex justify-between">
									<Skeleton className="h-4 w-28" />
									<Skeleton className="h-4 w-36" />
								</div>
							</div>
						</div>
					</div>

					<div className="card bg-base-100 border border-base-300">
						<div className="card-body p-4 sm:p-5">
							<Skeleton className="h-7 w-32" />
							<div className="grid gap-x-8 sm:grid-cols-2">
								{Array.from({ length: 5 }).map((_, index) => (
									<div
										key={index}
										className="flex justify-between border-b border-base-300 py-3"
									>
										<Skeleton className="h-4 w-24" />
										<Skeleton className="h-4 w-20" />
									</div>
								))}
							</div>
						</div>
					</div>

					<SkeletonPaymentsList />
				</div>

				<div className="space-y-4">
					<Skeleton className="h-80 rounded-box" />
					<Skeleton className="h-72 rounded-box" />
				</div>
			</div>
		</div>
	);
}
