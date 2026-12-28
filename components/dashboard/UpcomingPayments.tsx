"use client";

import {
	ArrowsClockwiseIcon,
	CalendarCheckIcon,
	CheckCircleIcon,
} from "@phosphor-icons/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import PrivateAmount from "@/components/ui/PrivateAmount";
import { useCurrency } from "@/hooks/useCurrency";
import type { PaymentRef } from "@/hooks/usePayments";
import { useToast } from "@/hooks/useToast";
import { Link } from "@/i18n/routing";
import { displayDateOnly } from "@/lib/dateOnly";
import type { Debt, Payment } from "@/lib/types";
import {
	groupUpcomingPayments,
	type UpcomingPayment,
} from "@/lib/upcomingPayments";

const COLLAPSED_ROWS = 5;

interface UpcomingPaymentsProps {
	debts: Debt[];
	payments: Payment[];
	onMarkPaid: (items: PaymentRef[]) => Promise<void>;
}

const keyOf = ({ debt, period }: UpcomingPayment) => `${debt.id}-${period}`;

export default function UpcomingPayments({
	debts,
	payments,
	onMarkPaid,
}: UpcomingPaymentsProps) {
	const t = useTranslations("upcoming");
	const toast = useToast();
	const [busyKey, setBusyKey] = useState<string | null>(null);
	const groups = useMemo(
		() => groupUpcomingPayments(debts, payments),
		[debts, payments],
	);
	if (Object.values(groups).every((group) => group.length === 0)) return null;

	const markPaid = async (key: string, entries: UpcomingPayment[]) => {
		setBusyKey(key);
		try {
			await onMarkPaid(
				entries.map(({ debt, year, month }) => ({
					debt_id: debt.id ?? "",
					year,
					month,
				})),
			);
			toast.success("paymentMarkedPaid");
		} catch {
			toast.error("genericError");
		} finally {
			setBusyKey(null);
		}
	};
	const shared = { busyKey, onMarkPaid: markPaid };

	return (
		<section className="card bg-base-100 border border-base-300">
			<div className="card-body p-4 gap-4">
				<h2 className="card-title text-lg">
					<CalendarCheckIcon className="w-5 h-5" aria-hidden="true" />
					{t("title")}
				</h2>
				<Group id="overdue" entries={groups.overdue} {...shared} />
				<Group id="thisMonth" entries={groups.thisMonth} {...shared} />
				<Group id="nextMonth" entries={groups.nextMonth} {...shared} />
			</div>
		</section>
	);
}

interface GroupProps {
	id: "overdue" | "thisMonth" | "nextMonth";
	entries: UpcomingPayment[];
	busyKey: string | null;
	onMarkPaid: (key: string, entries: UpcomingPayment[]) => Promise<void>;
}

function Group({ id, entries, busyKey, onMarkPaid }: GroupProps) {
	const t = useTranslations("upcoming");
	const locale = useLocale();
	const { formatCurrency } = useCurrency();
	const [isExpanded, setIsExpanded] = useState(false);
	const [isConfirming, setIsConfirming] = useState(false);
	if (entries.length === 0) return null;

	const total = entries.reduce((sum, entry) => sum + entry.myAmount, 0);
	const visible = isExpanded ? entries : entries.slice(0, COLLAPSED_ROWS);
	// Next month is there to plan ahead, not to be paid yet.
	const canPay = id !== "nextMonth";

	return (
		<div>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h3
					className={`text-sm font-semibold ${id === "overdue" ? "text-error" : ""}`}
				>
					{t(id)} ({entries.length}) ·{" "}
					<PrivateAmount>{formatCurrency(total)}</PrivateAmount>
				</h3>
				{canPay &&
					entries.length > 1 &&
					(isConfirming ? (
						<span className="flex items-center gap-1">
							<span className="text-sm">
								{t("confirmAll", { count: entries.length })}
							</span>
							<button
								type="button"
								className="btn btn-xs btn-primary"
								disabled={busyKey !== null}
								onClick={async () => {
									await onMarkPaid(id, entries);
									setIsConfirming(false);
								}}
							>
								{busyKey === id && (
									<span className="loading loading-spinner loading-xs" />
								)}
								{t("confirm")}
							</button>
							<button
								type="button"
								className="btn btn-xs btn-ghost"
								disabled={busyKey === id}
								onClick={() => setIsConfirming(false)}
							>
								{t("cancel")}
							</button>
						</span>
					) : (
						<button
							type="button"
							className="btn btn-xs btn-outline"
							disabled={busyKey !== null}
							onClick={() => setIsConfirming(true)}
						>
							{t("markAll")}
						</button>
					))}
			</div>
			<ul className="mt-2 divide-y divide-base-300">
				{visible.map((entry) => {
					const key = keyOf(entry);
					const { debt } = entry;
					return (
						<li key={key} className="flex items-center gap-3 py-2">
							<span className="w-14 shrink-0 text-xs text-base-content/60">
								{displayDateOnly(entry.date, locale, {
									day: "numeric",
									month: "short",
									// Late payments can go back more than a year.
									...(id === "overdue" && { year: "2-digit" }),
								})}
							</span>
							<span className="min-w-0 flex-1">
								<Link
									href={`/debt/${debt.id}`}
									className="block truncate text-sm font-medium hover:text-primary hover:underline"
								>
									{debt.name}
								</Link>
								{(entry.isFinal || debt.autopay) && (
									<span className="flex items-center gap-1 text-xs text-base-content/60">
										{entry.isFinal ? (
											t("finalPayment")
										) : (
											<>
												<ArrowsClockwiseIcon aria-hidden="true" />
												{t("autopay")}
											</>
										)}
									</span>
								)}
							</span>
							<span className="text-sm font-semibold tabular-nums">
								<PrivateAmount>{formatCurrency(entry.myAmount)}</PrivateAmount>
							</span>
							{canPay && (
								<button
									type="button"
									className="btn btn-ghost btn-sm btn-square text-primary"
									disabled={busyKey !== null}
									onClick={() => onMarkPaid(key, [entry])}
									title={t("markOne", { name: debt.name })}
									aria-label={t("markOne", { name: debt.name })}
								>
									{busyKey === key ? (
										<span className="loading loading-spinner loading-xs" />
									) : (
										<CheckCircleIcon size={20} />
									)}
								</button>
							)}
						</li>
					);
				})}
			</ul>
			{entries.length > COLLAPSED_ROWS && (
				<button
					type="button"
					className="btn btn-ghost btn-xs"
					onClick={() => setIsExpanded((value) => !value)}
				>
					{isExpanded ? t("showLess") : t("showAll", { count: entries.length })}
				</button>
			)}
		</div>
	);
}
