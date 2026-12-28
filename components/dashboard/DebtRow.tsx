import {
	ArrowsClockwiseIcon,
	CaretRightIcon,
	UsersThreeIcon,
} from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCurrency } from "@/hooks/useCurrency";
import type { DebtSortKey } from "@/lib/debtSorting";
import { calculateRemainingAmountWithPayments } from "@/lib/format";
import type { Debt, Payment } from "@/lib/types";
import {
	calculateMonthlyContribution,
	debtShare,
	hasParticipants,
	isSplitDebt,
	otherParticipantNames,
} from "@/utils/debtCalculations";

/** Stretches the name's link or button over the whole row. */
export const ROW_TARGET =
	"block max-w-full truncate text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary";

interface DebtRowProps {
	debt: Debt;
	/** Only the payments of this debt. */
	payments: Payment[];
	sortBy?: DebtSortKey;
	userId?: string;
	/** Link or button with the debt's name and the ROW_TARGET classes. */
	name: ReactNode;
	status: ReactNode;
	actions: ReactNode;
}

export default function DebtRow({
	debt,
	payments,
	sortBy,
	userId,
	name,
	status,
	actions,
}: DebtRowProps) {
	const t = useTranslations();
	const { formatCurrency } = useCurrency();
	const isMonthly = sortBy === "monthly";
	const isPartial = isMonthly ? isSplitDebt(debt) : hasParticipants(debt);
	const fullAmount = isMonthly
		? debt.monthly_amount
		: calculateRemainingAmountWithPayments(debt, payments);
	const amount = isMonthly
		? calculateMonthlyContribution(debt)
		: fullAmount * debtShare(debt);

	// The slots are positioned so they stay above the stretched link.
	return (
		<article className="relative grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-1 gap-y-2 rounded-xl border border-base-300 bg-base-100 p-3 transition-colors hover:bg-base-200 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] sm:gap-x-4 sm:px-4">
			<div className="min-w-0">
				<div className="flex items-center gap-2">
					<h3
						className={`min-w-0 text-sm font-semibold sm:text-base ${debt.completed_at ? "text-base-content/60" : ""}`}
					>
						{name}
					</h3>
					{debt.autopay && !debt.completed_at && (
						<ArrowsClockwiseIcon
							size={16}
							className="shrink-0 text-base-content/60"
							aria-label={t("debt.autopay")}
						/>
					)}
					{debt.is_shared && (
						<UsersThreeIcon
							size={16}
							className="shrink-0 text-base-content/60"
							aria-label={t("debt.shared.badge")}
						/>
					)}
				</div>
				<p className="truncate text-xs text-base-content/60">
					{debt.entity}
					{hasParticipants(debt) && (
						<>
							{" · "}
							{t("collaboration.with", {
								name: otherParticipantNames(
									debt,
									userId,
									t("collaboration.member"),
								),
							})}
						</>
					)}
				</p>
			</div>

			<div className="col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1 sm:text-right">
				<p className="text-sm font-semibold tabular-nums sm:text-base">
					<PrivateAmount>{formatCurrency(amount)}</PrivateAmount>
					{isPartial && (
						<span className="text-xs font-normal text-base-content/60">
							{" / "}
							<PrivateAmount>{formatCurrency(fullAmount)}</PrivateAmount>
						</span>
					)}
				</p>
				<p className="text-xs text-base-content/60">
					{t(
						isMonthly
							? isPartial
								? "collaboration.yourMonthly"
								: "dashboard.debt.monthlyAmount"
							: isPartial
								? "collaboration.yourRemaining"
								: "dashboard.debt.remainingAmount",
					)}
				</p>
			</div>

			<div className="relative col-span-2 col-start-2 row-start-2 justify-self-end sm:col-span-1 sm:col-start-3 sm:row-start-1">
				{status}
			</div>
			<div className="relative col-start-2 row-start-1 sm:col-start-4">
				{actions}
			</div>
			<CaretRightIcon
				size={18}
				className="col-start-3 row-start-1 text-base-content/40 sm:col-start-5"
				aria-hidden="true"
			/>
		</article>
	);
}
