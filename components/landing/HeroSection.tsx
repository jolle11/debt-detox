"use client";

import { useTranslations } from "next-intl";
import { BrandMark, BrandName } from "@/components/ui/BrandLogo";
import { hero } from "@/data/landing";
import { Link } from "@/i18n/routing";

interface HeroSectionProps {
	onRegisterClick: () => void;
}

export default function HeroSection({ onRegisterClick }: HeroSectionProps) {
	const tAuth = useTranslations("auth");
	const tLanding = useTranslations("landing");

	return (
		<section
			className="hero min-h-[80vh] pt-16"
			aria-labelledby="landing-title"
		>
			<div className="hero-content text-center">
				<div className="max-w-4xl">
					<header className="mb-8">
						<BrandMark className="h-24 w-24 mx-auto mb-6 text-(color:--color-primary)" />
						<h1 id="landing-title" className="text-5xl font-bold">
							<BrandName />
							<span className="block text-2xl font-semibold mt-3">
								{tLanding(hero.taglineKey)}
							</span>
						</h1>
						<p className="text-lg text-base-content/70 mt-4">
							{tLanding(hero.subtitleKey)}
						</p>
					</header>

					<div className="space-y-4">
						<div className="flex flex-col sm:flex-row gap-3 justify-center">
							<button
								className="btn btn-primary btn-lg px-8"
								onClick={onRegisterClick}
							>
								{tAuth("register.title")}
							</button>
							<Link href="/simulator" className="btn btn-outline btn-lg px-8">
								{tLanding("hero.simulate")}
							</Link>
						</div>
						<ul className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-base-content/70">
							{hero.pointKeys.map((key) => (
								<li key={key}>{tLanding(key)}</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</section>
	);
}
