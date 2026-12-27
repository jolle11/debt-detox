"use client";

import {
	ArrowLeftIcon,
	ArrowsClockwiseIcon,
	CheckCircleIcon,
	DotsThree,
	PencilIcon,
	PlusCircle,
	ShareNetwork,
	TrashIcon,
	UsersThreeIcon,
} from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useAuth } from "@/contexts/AuthContext";
import { type DebtHeaderProps, debtStatusConfig } from "@/data/debtDetail";
import { calculateDebtLifecycleStatus } from "@/lib/format";

export default function DebtHeader({
	debt,
	payments,
	onEdit,
	onDelete,
	onComplete,
	onAddExtraPayment,
	onShare,
	onBack,
	exportAction,
}: DebtHeaderProps) {
	const t = useTranslations();
	const { user } = useAuth();
	const canManage = debt.user_id === user?.id;
	const status = calculateDebtLifecycleStatus(
		debt.completed_at,
		debt.first_payment_date,
		payments,
	);
	const statusConfig = debtStatusConfig[status];

	return (
		<div className="flex items-center justify-between mb-4 gap-3">
			<div className="flex items-center gap-3 flex-1 min-w-0">
				<button onClick={onBack} className="btn btn-ghost btn-sm flex-shrink-0">
					<ArrowLeftIcon className="w-4 h-4" />
					<span className="hidden sm:inline">{t("common.back")}</span>
				</button>
				<div className="flex items-center gap-2 min-w-0 flex-1">
					<div className="min-w-0 flex-1">
						<h1 className="text-xl font-bold truncate">{debt.name}</h1>
						<p className="text-sm text-base-content/70 truncate">
							{debt.entity}
						</p>
					</div>
					{exportAction && <div className="flex-shrink-0">{exportAction}</div>}
					{canManage && (
						<>
							{/* Desktop Action Buttons */}
							<div className="hidden md:flex items-center gap-1 flex-shrink-0">
								{status !== "completed" && (
									<>
										<div
											className="tooltip tooltip-bottom"
											data-tip={t("debt.extraPayment.title")}
										>
											<button
												onClick={onAddExtraPayment}
												className="btn btn-ghost btn-sm text-primary hover:bg-primary/10"
												aria-label={t("debt.extraPayment.title")}
											>
												<PlusCircle className="w-4 h-4" />
											</button>
										</div>
										<div
											className="tooltip tooltip-bottom"
											data-tip={t("debt.complete.title")}
										>
											<button
												onClick={onComplete}
												className="btn btn-ghost btn-sm text-success hover:bg-success/10"
												aria-label={t("debt.complete.title")}
											>
												<CheckCircleIcon className="w-4 h-4" />
											</button>
										</div>
									</>
								)}
								<div
									className="tooltip tooltip-bottom"
									data-tip={t("share.title")}
								>
									<button
										onClick={onShare}
										className="btn btn-ghost btn-sm text-info hover:bg-info/10"
										aria-label={t("share.title")}
									>
										<ShareNetwork className="w-4 h-4" />
									</button>
								</div>
								<div
									className="tooltip tooltip-bottom"
									data-tip={t("common.edit")}
								>
									<button
										onClick={onEdit}
										className="btn btn-ghost btn-sm"
										aria-label={t("common.edit")}
									>
										<PencilIcon className="w-4 h-4" />
									</button>
								</div>
								<div
									className="tooltip tooltip-bottom"
									data-tip={t("common.delete")}
								>
									<button
										onClick={onDelete}
										className="btn btn-ghost btn-sm text-error hover:bg-error/10"
										aria-label={t("common.delete")}
									>
										<TrashIcon className="w-4 h-4" />
									</button>
								</div>
							</div>
							{/* Mobile Dropdown Menu */}
							<div className="dropdown dropdown-end md:hidden flex-shrink-0">
								{/* biome-ignore lint/a11y/useSemanticElements: iOS Safari does not focus <button> on tap, which DaisyUI focus dropdowns need */}
								<div
									tabIndex={0}
									role="button"
									className="btn btn-ghost btn-sm"
								>
									<DotsThree className="w-5 h-5" weight="bold" />
								</div>
								<ul
									tabIndex={-1}
									onClick={() =>
										(document.activeElement as HTMLElement | null)?.blur()
									}
									className="dropdown-content z-50 menu p-2 shadow-lg bg-base-100 rounded-box w-52 border border-base-300"
								>
									{status !== "completed" && (
										<>
											<li>
												<button
													onClick={onAddExtraPayment}
													className="text-primary"
												>
													<PlusCircle className="w-4 h-4" />
													{t("debt.extraPayment.title")}
												</button>
											</li>
											<li>
												<button onClick={onComplete} className="text-success">
													<CheckCircleIcon className="w-4 h-4" />
													{t("debt.complete.title")}
												</button>
											</li>
										</>
									)}
									<li>
										<button onClick={onShare} className="text-info">
											<ShareNetwork className="w-4 h-4" />
											{t("share.title")}
										</button>
									</li>
									<li>
										<button onClick={onEdit}>
											<PencilIcon className="w-4 h-4" />
											{t("common.edit")}
										</button>
									</li>
									<li>
										<button onClick={onDelete} className="text-error">
											<TrashIcon className="w-4 h-4" />
											{t("common.delete")}
										</button>
									</li>
								</ul>
							</div>
						</>
					)}
				</div>
			</div>
			<div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 flex-shrink-0">
				{debt.autopay && !debt.completed_at && (
					<div className="badge badge-info gap-1">
						<ArrowsClockwiseIcon className="w-3.5 h-3.5" />
						{t("debt.autopay")}
					</div>
				)}
				{debt.is_shared && (
					<div className="badge badge-secondary gap-1">
						<UsersThreeIcon className="w-3.5 h-3.5" />
						{t("debt.shared.badge")}
					</div>
				)}
				<div className={`badge ${statusConfig.badge}`}>
					{t(statusConfig.key)}
				</div>
			</div>
		</div>
	);
}
