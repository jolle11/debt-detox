"use client";

import { useTranslations } from "next-intl";
import { features } from "@/data/landing";
import FeatureCard from "./FeatureCard";

export default function DetailsSection() {
	const tLanding = useTranslations("landing");

	return (
		<section className="py-16 bg-base-100" aria-labelledby="features-title">
			<div className="container mx-auto px-4 max-w-5xl">
				<h2 id="features-title" className="text-2xl font-bold mb-8 text-center">
					{tLanding("features.heading")}
				</h2>
				<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
					{features.map((feature) => (
						<FeatureCard key={feature.titleKey} feature={feature} />
					))}
				</div>
			</div>
		</section>
	);
}
