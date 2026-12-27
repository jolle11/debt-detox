"use client";

import {
	CalculatorIcon,
	ShareNetwork,
	SignOutIcon,
} from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import AuthModal from "@/components/auth/AuthModal";
import ShareProfileModal from "@/components/dashboard/ShareProfileModal";
import CreateDebtModal from "@/components/debt/CreateDebtModal";
import LanguageSelector from "@/components/LanguageSelector";
import MobileMenu from "@/components/layout/MobileMenu";
import MobileMenuButton from "@/components/layout/MobileMenuButton";
import AmountPrivacyToggle from "@/components/ui/AmountPrivacyToggle";
import BrandLogo from "@/components/ui/BrandLogo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import UserAvatar from "@/components/ui/UserAvatar";
import { useAuth } from "@/contexts/AuthContext";
import { useDebtsContext } from "@/contexts/DebtsContext";
import { Link } from "@/i18n/routing";

export default function Header() {
	const t = useTranslations();
	const { user, logout } = useAuth();
	const { refetch } = useDebtsContext();
	const [showAuthModal, setShowAuthModal] = useState(false);
	const [showCreateDebtModal, setShowCreateDebtModal] = useState(false);
	const [showShareProfileModal, setShowShareProfileModal] = useState(false);
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

	return (
		<>
			<header className="sticky top-0 z-30 bg-base-200 shadow-lg">
				<div className="navbar container mx-auto gap-2">
					<div className="flex-1">
						<Link
							href={user ? "/dashboard" : "/"}
							className="btn btn-ghost text-xl font-bold"
						>
							<BrandLogo />
						</Link>
					</div>

					<AmountPrivacyToggle />

					{/* Desktop Navigation */}
					<div className="flex-none hidden md:flex items-center gap-2">
						<LanguageSelector />
						{user ? (
							<>
								<button
									className="btn btn-ghost btn-sm gap-1"
									onClick={() => setShowShareProfileModal(true)}
									title={t("shareProfile.title")}
								>
									<ShareNetwork className="w-4 h-4" />
									{t("shareProfile.button")}
								</button>
								<Link
									href="/simulator"
									className="btn btn-ghost btn-sm btn-square"
									title={t("nav.simulator")}
									aria-label={t("nav.simulator")}
								>
									<CalculatorIcon className="w-4 h-4" />
								</Link>
								<button
									className="btn btn-primary btn-sm"
									onClick={() => setShowCreateDebtModal(true)}
								>
									+ {t("nav.addDebt")}
								</button>
								<div className="dropdown dropdown-end">
									<button type="button" className="btn btn-ghost btn-sm gap-2">
										<UserAvatar user={user} size="xs" />
										<span className="hidden sm:inline truncate max-w-24">
											{user.name || user.email}
										</span>
									</button>
									<ul
										tabIndex={-1}
										className="dropdown-content menu bg-base-100 rounded-box z-[1] w-52 p-2 shadow-xl border-2 border-primary/20"
									>
										<li className="menu-title">
											<span className="font-bold text-primary text-sm">
												{user.email}
											</span>
										</li>
										<li>
											<Link
												href="/profile"
												className="font-medium hover:bg-primary hover:text-primary-content active:bg-primary/90 transition-all duration-200 hover:scale-[1.02]"
											>
												{t("nav.profile") || "Profile"}
											</Link>
										</li>
										<li>
											<Link
												href="/metrics"
												className="font-medium hover:bg-primary hover:text-primary-content active:bg-primary/90 transition-all duration-200 hover:scale-[1.02]"
											>
												{t("nav.metrics")}
											</Link>
										</li>
										<li>
											<Link
												href="/strategy"
												className="font-medium hover:bg-primary hover:text-primary-content active:bg-primary/90 transition-all duration-200 hover:scale-[1.02]"
											>
												{t("nav.strategy")}
											</Link>
										</li>
										<li>
											<Link
												href="/simulator"
												className="font-medium hover:bg-primary hover:text-primary-content active:bg-primary/90 transition-all duration-200 hover:scale-[1.02]"
											>
												{t("nav.simulator")}
											</Link>
										</li>
										<li>
											<button
												onClick={logout}
												className="text-error font-bold hover:bg-error hover:text-error-content active:bg-error/90 transition-all duration-200 hover:scale-[1.02]"
											>
												<SignOutIcon className="h-4 w-4" />
												{t("auth.logout")}
											</button>
										</li>
									</ul>
								</div>
							</>
						) : (
							<button
								className="btn btn-primary btn-sm"
								onClick={() => setShowAuthModal(true)}
							>
								{t("auth.loginButton")}
							</button>
						)}
						<ThemeToggle />
					</div>

					<MobileMenuButton
						isOpen={isMobileMenuOpen}
						onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
					/>
				</div>
			</header>

			<MobileMenu
				isOpen={isMobileMenuOpen}
				onClose={() => setIsMobileMenuOpen(false)}
				onOpen={() => setIsMobileMenuOpen(true)}
				onAuthModalOpen={() => setShowAuthModal(true)}
				onCreateDebtModalOpen={() => setShowCreateDebtModal(true)}
				onShareProfileModalOpen={() => setShowShareProfileModal(true)}
			/>

			<AuthModal
				isOpen={showAuthModal}
				onClose={() => setShowAuthModal(false)}
			/>

			<CreateDebtModal
				isOpen={showCreateDebtModal}
				onClose={() => setShowCreateDebtModal(false)}
				onSuccess={() => {
					refetch();
				}}
			/>

			<ShareProfileModal
				isOpen={showShareProfileModal}
				onClose={() => setShowShareProfileModal(false)}
			/>
		</>
	);
}
