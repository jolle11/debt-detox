import { useTranslations } from "next-intl";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { DEBT_FILTERS, type DebtFilterType } from "@/hooks/useDebtFilter";

interface DebtFilterTabsProps {
	activeFilter: DebtFilterType;
	onFilterChange: (filter: DebtFilterType) => void;
	counts: Record<DebtFilterType, number>;
}

export default function DebtFilterTabs({
	activeFilter,
	onFilterChange,
	counts,
}: DebtFilterTabsProps) {
	const t = useTranslations("dashboard");

	return (
		<SegmentedControl
			label={t("title")}
			options={DEBT_FILTERS.map((id) => ({
				id,
				label: t(`tabs.${id}`),
				count: counts[id],
			}))}
			value={activeFilter}
			onChange={onFilterChange}
			size="md"
			className="w-full sm:w-auto"
		/>
	);
}
