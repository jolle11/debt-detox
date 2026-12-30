"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import AuthModal from "@/components/auth/AuthModal";
import LanguageSelector from "@/components/LanguageSelector";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "@/i18n/routing";
import CTASection from "./CTASection";
import DemoSection from "./DemoSection";
import DetailsSection from "./DetailsSection";
import Footer from "./Footer";
import HeroSection from "./HeroSection";

export default function LandingPage() {
	const t = useTranslations("auth");
	const [showAuthModal, setShowAuthModal] = useState(false);
	const [authMode, setAuthMode] = useState<"login" | "register">("login");
	const openAuth = (mode: "login" | "register") => {
		setAuthMode(mode);
		setShowAuthModal(true);
	};
	const { user, loading } = useAuth();
	const router = useRouter();

	useEffect(() => {
		if (!loading && user) {
			router.replace("/dashboard");
		}
	}, [loading, router, user]);

	if (user) {
		return null;
	}

	return (
		<main className="min-h-screen bg-base-200">
			{/* Header with Language and Theme Selectors */}
			<div className="absolute top-4 left-4 z-10 flex h-10 items-center">
				<LanguageSelector />
			</div>
			<div className="absolute top-4 right-4 z-10 flex items-center gap-1">
				<button
					type="button"
					className="btn btn-ghost btn-sm"
					onClick={() => openAuth("login")}
				>
					{t("loginButton")}
				</button>
				<ThemeToggle />
			</div>

			<HeroSection onRegisterClick={() => openAuth("register")} />
			<DetailsSection />
			<DemoSection />
			<CTASection onRegisterClick={() => openAuth("register")} />
			<Footer />

			<AuthModal
				isOpen={showAuthModal}
				initialMode={authMode}
				onClose={() => setShowAuthModal(false)}
			/>
		</main>
	);
}
