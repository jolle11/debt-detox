"use client";

import { useTranslations } from "next-intl";
import type { LandingFeature } from "@/data/landing";

interface FeatureCardProps {
	feature: LandingFeature;
}

export default function FeatureCard({ feature }: FeatureCardProps) {
	const tLanding = useTranslations("landing");

	return (
		<div className="card bg-base-100 border border-base-300">
			<div className="card-body items-center text-center">
				<feature.icon className="w-10 h-10 mb-2 text-primary" />
				<h3 className="card-title">{tLanding(feature.titleKey)}</h3>
				<p className="text-sm">{tLanding(feature.descriptionKey)}</p>
			</div>
		</div>
	);
}
