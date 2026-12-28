"use client";

import { CalculatorIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { BrandMark, BrandName } from "@/components/ui/BrandLogo";
import { hero } from "@/data/landing";
import { Link } from "@/i18n/routing";

interface HeroSectionProps {
	onLoginClick: () => void;
}

export default function HeroSection({ onLoginClick }: HeroSectionProps) {
	const tAuth = useTranslations("auth");
	const tLanding = useTranslations("landing");

	return (
		<section className="hero min-h-screen" aria-labelledby="landing-title">
			<div className="hero-content text-center">
				<div className="max-w-4xl">
					<header className="mb-8">
						<BrandMark className="h-24 w-24 mx-auto mb-6 text-(color:--color-primary)" />
						<h1 id="landing-title" className="text-5xl font-bold">
							<BrandName />
							<span className="block text-2xl font-semibold text-base-content/90 mt-3">
								{tLanding(hero.taglineKey)}
							</span>
						</h1>
						<p className="text-xl text-base-content/80 mt-4">
							{tLanding(hero.subtitleKey)}
						</p>
					</header>

					<div className="space-y-4">
						<div className="flex flex-col sm:flex-row gap-3 justify-center">
							<button
								className="btn btn-primary btn-lg px-8"
								onClick={onLoginClick}
							>
								{tAuth("loginRegisterButton")}
							</button>
							<Link
								href="/simulator"
								className="btn btn-outline btn-lg px-8 gap-2"
							>
								<CalculatorIcon className="w-5 h-5" />
								{tLanding("hero.simulate")}
							</Link>
						</div>
						<p className="text-sm text-base-content/60">
							{tLanding(hero.featuresKey)}
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
