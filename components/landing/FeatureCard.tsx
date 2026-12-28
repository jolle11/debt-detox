"use client";

import { useTranslations } from "next-intl";
import type { LandingFeature } from "@/data/landing";

interface FeatureCardProps {
	feature: LandingFeature;
}

export default function FeatureCard({ feature }: FeatureCardProps) {
	const tLanding = useTranslations("landing");

	return (
		<div>
			<h3 className="font-semibold">{tLanding(feature.titleKey)}</h3>
			<p className="mt-1 text-base-content/70">
				{tLanding(feature.descriptionKey)}
			</p>
		</div>
	);
}
