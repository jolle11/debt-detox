import Skeleton from "./Skeleton";

/** The strategy page: the extra amount the two plans and the order. */
export default function SkeletonStrategy() {
	return (
		<div className="space-y-4">
			<div className="space-y-2">
				<Skeleton className="h-8 w-48" />
				<Skeleton className="h-4 w-64" />
			</div>
			<Skeleton className="h-40 w-full rounded-box" />
			<div className="grid gap-4 md:grid-cols-2">
				<Skeleton className="h-44 rounded-box" />
				<Skeleton className="h-44 rounded-box" />
			</div>
			<Skeleton className="h-52 w-full rounded-box" />
		</div>
	);
}
