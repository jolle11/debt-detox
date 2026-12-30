"use client";

import { useTranslations } from "next-intl";

interface CTASectionProps {
	onRegisterClick: () => void;
}

export default function CTASection({ onRegisterClick }: CTASectionProps) {
	const tAuth = useTranslations("auth");
	const tLanding = useTranslations("landing");

	return (
		<section className="py-16 bg-base-100" aria-labelledby="cta-title">
			<div className="container mx-auto px-4 text-center">
				<h2 id="cta-title" className="text-2xl font-bold mb-4">
					{tLanding("cta.title")}
				</h2>
				<p className="text-lg text-base-content/70 mb-8">
					{tLanding("cta.subtitle")}
				</p>
				<button
					className="btn btn-primary btn-lg px-8"
					onClick={onRegisterClick}
				>
					{tAuth("register.title")}
				</button>
			</div>
		</section>
	);
}
