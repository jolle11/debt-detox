"use client";

import { useTranslations } from "next-intl";
import { formatPercent } from "@/lib/format";

export default function ProgressBar({
	percentage,
	locale,
}: {
	percentage: number;
	locale: string;
}) {
	const t = useTranslations("share.debt");

	return (
		<div className="flex items-center gap-3">
			<progress
				className="progress progress-primary h-3 flex-1"
				value={percentage}
				max={100}
				aria-label={t("progress")}
			/>
			<span className="text-sm font-medium tabular-nums">
				{formatPercent(Math.round(percentage), locale)}
			</span>
		</div>
	);
}
