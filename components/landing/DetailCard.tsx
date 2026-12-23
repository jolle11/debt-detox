"use client";

import { useTranslations } from "next-intl";
import type { LandingDetail } from "@/data/landing";

interface DetailCardProps {
	detail: LandingDetail;
}

export default function DetailCard({ detail }: DetailCardProps) {
	const tLanding = useTranslations("landing");

	return (
		<div className="text-center">
			<div className="bg-primary/10 text-primary w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
				<detail.icon className="w-7 h-7" />
			</div>
			<h3 className="font-semibold mb-2">{tLanding(detail.titleKey)}</h3>
			<p className="text-sm text-base-content/70">
				{tLanding(detail.descriptionKey)}
			</p>
		</div>
	);
}
