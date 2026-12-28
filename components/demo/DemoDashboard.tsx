"use client";

import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import DashboardWidgetEditor from "@/components/dashboard/DashboardWidgetEditor";
import SummaryStats from "@/components/dashboard/SummaryStats";
import type { DashboardWidgetId } from "@/lib/dashboardWidgets";
import type { Debt } from "@/lib/types";
import DemoDebtsList from "./DemoDebtsList";
import { useDemoContext } from "./DemoProvider";

interface DemoDashboardProps {
	onDebtClick?: (debt: Debt) => void;
}

export default function DemoDashboard({ onDebtClick }: DemoDashboardProps) {
	const t = useTranslations();
	const tLanding = useTranslations("landing");
	const { debts, payments } = useDemoContext();
	const [showWidgetEditor, setShowWidgetEditor] = useState(false);
	const [widgets, setWidgets] = useState<DashboardWidgetId[]>([
		"remainingDebt",
		"monthlyPayment",
		"completedDebts",
		"averageProgress",
	]);

	const notifyReadOnly = () => alert(tLanding("demo.readOnly"));

	return (
		<div className="w-full">
			{/* Demo Dashboard Content */}
			<div className="space-y-4">
				<div className="flex justify-end">
					<button
						type="button"
						className="btn btn-ghost btn-sm"
						onClick={() => setShowWidgetEditor(true)}
					>
						<SlidersHorizontalIcon className="h-4 w-4" />
						{t("dashboard.customize.button")}
					</button>
				</div>
				{/* Summary Cards */}
				<SummaryStats debts={debts} payments={payments} widgets={widgets} />

				{/* Debt List */}
				<DemoDebtsList
					debts={debts}
					payments={payments}
					onDebtClick={onDebtClick || (() => {})}
					onReadOnly={notifyReadOnly}
				/>
			</div>
			<DashboardWidgetEditor
				isOpen={showWidgetEditor}
				widgets={widgets}
				isSaving={false}
				onClose={() => setShowWidgetEditor(false)}
				onSave={async (nextWidgets) => {
					setWidgets(nextWidgets);
					setShowWidgetEditor(false);
				}}
			/>
		</div>
	);
}
