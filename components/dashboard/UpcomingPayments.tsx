"use client";

import { ArrowsClockwiseIcon, CheckIcon } from "@phosphor-icons/react";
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
		} catch {
			toast.error("markPaidError");
		} finally {
			setBusyKey(null);
		}
	};
	const shared = { busyKey, onMarkPaid: markPaid };

	return (
		<section className="card panel">
			<div className="card-body p-4 sm:p-5 gap-4">
				<h2 className="card-title text-lg">{t("title")}</h2>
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
					{t(id)}
					<span className="ml-2 font-normal text-base-content/70">
						<PrivateAmount>{formatCurrency(total)}</PrivateAmount>
					</span>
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
								className="btn btn-sm btn-neutral"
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
								className="btn btn-sm btn-ghost"
								disabled={busyKey === id}
								onClick={() => setIsConfirming(false)}
							>
								{t("cancel")}
							</button>
						</span>
					) : (
						<button
							type="button"
							className="btn btn-sm btn-ghost"
							disabled={busyKey !== null}
							onClick={() => setIsConfirming(true)}
						>
							{t("markAll")}
						</button>
					))}
			</div>
			<ul className="mt-1">
				{visible.map((entry) => {
					const key = keyOf(entry);
					const { debt } = entry;
					return (
						<li
							key={key}
							className="relative -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-base-200"
						>
							<span className="hidden w-24 shrink-0 text-sm text-base-content/70 sm:block">
								{displayDateOnly(entry.date, locale)}
							</span>
							<span className="min-w-0 flex-1">
								<Link
									href={`/debt/${debt.id}`}
									className="block truncate font-medium after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2"
								>
									{debt.name}
								</Link>
								<span className="block text-xs text-base-content/70 sm:hidden">
									{displayDateOnly(entry.date, locale)}
								</span>
								{(entry.isFinal || debt.autopay) && (
									<span className="flex items-center gap-1 text-xs text-base-content/70">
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
							<span className="font-semibold">
								<PrivateAmount>{formatCurrency(entry.myAmount)}</PrivateAmount>
							</span>
							{canPay && (
								<button
									type="button"
									className="btn btn-outline btn-sm relative max-sm:btn-square"
									disabled={busyKey !== null}
									onClick={() => onMarkPaid(key, [entry])}
									title={t("markOne", { name: debt.name })}
									aria-label={t("markOne", { name: debt.name })}
								>
									{busyKey === key ? (
										<span className="loading loading-spinner loading-xs" />
									) : (
										<CheckIcon size={16} className="sm:hidden" />
									)}
									<span className="hidden sm:inline">{t("markPaid")}</span>
								</button>
							)}
						</li>
					);
				})}
			</ul>
			{entries.length > COLLAPSED_ROWS && (
				<button
					type="button"
					className="btn btn-ghost btn-sm"
					onClick={() => setIsExpanded((value) => !value)}
				>
					{isExpanded ? t("showLess") : t("showAll", { count: entries.length })}
				</button>
			)}
		</div>
	);
}
