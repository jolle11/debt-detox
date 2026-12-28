import { useTranslations } from "next-intl";
import type { DebtFilterType } from "@/hooks/useDebtFilter";

interface DebtFilterTabsProps {
	activeFilter: DebtFilterType;
	onFilterChange: (filter: DebtFilterType) => void;
	counts: {
		all: number;
		active: number;
		completed: number;
	};
}

export default function DebtFilterTabs({
	activeFilter,
	onFilterChange,
	counts,
}: DebtFilterTabsProps) {
	const t = useTranslations();

	const tabs = [
		{
			id: "all" as const,
			label: t("dashboard.tabs.all"),
			count: counts.all,
		},
		{
			id: "active" as const,
			label: t("dashboard.tabs.active"),
			count: counts.active,
		},
		{
			id: "completed" as const,
			label: t("dashboard.tabs.completed"),
			count: counts.completed,
		},
	];

	return (
		<div className="bg-base-200 p-1 rounded-lg mb-4 sm:mb-6 inline-flex gap-1 w-full sm:w-auto">
			{tabs.map((tab) => (
				<button
					type="button"
					key={tab.id}
					onClick={() => onFilterChange(tab.id)}
					aria-pressed={activeFilter === tab.id}
					className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
						activeFilter === tab.id
							? "bg-base-100 shadow-sm"
							: "text-base-content/60 hover:text-base-content"
					}`}
				>
					{tab.label}
					{tab.count > 0 && (
						<span className="ml-1.5 font-normal text-base-content/60">
							{tab.count}
						</span>
					)}
				</button>
			))}
		</div>
	);
}
