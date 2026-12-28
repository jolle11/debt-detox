import PrivateAmount from "@/components/ui/PrivateAmount";

interface StatCardProps {
	title: string;
	monetary?: boolean;
	value: string | number;
	/** Only when it adds something the title doesn't say. */
	description?: string;
}

export default function StatCard({
	title,
	monetary = false,
	value,
	description,
}: StatCardProps) {
	return (
		<div className="min-w-0 bg-base-100 rounded-xl border border-base-300 p-3 sm:p-4 [overflow-wrap:anywhere]">
			<div className="text-xs sm:text-sm text-base-content/60">{title}</div>
			<div className="mt-1 text-base sm:text-xl lg:text-2xl font-bold tabular-nums">
				{monetary ? <PrivateAmount>{value}</PrivateAmount> : value}
			</div>
			{description && (
				<div className="mt-1 text-xs text-base-content/60">{description}</div>
			)}
		</div>
	);
}
