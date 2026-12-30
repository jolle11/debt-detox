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
		<div className="panel min-w-0 p-3 sm:p-4 [overflow-wrap:anywhere]">
			<div className="text-sm text-base-content/70">{title}</div>
			<div className="mt-1 font-mono text-lg font-bold tabular-nums sm:text-2xl">
				{monetary ? <PrivateAmount>{value}</PrivateAmount> : value}
			</div>
			{description && (
				<div className="mt-1 text-xs text-base-content/70">{description}</div>
			)}
		</div>
	);
}
