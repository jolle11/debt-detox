"use client";

import { PlusIcon, SignOutIcon, XIcon } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import LanguageSelector from "@/components/LanguageSelector";
import BrandLogo from "@/components/ui/BrandLogo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useSwipe } from "@/hooks/useSwipe";
import { Link } from "@/i18n/routing";
import UserAvatar from "../ui/UserAvatar";

const USER_LINKS = [
	{ href: "/profile", label: "nav.profile" },
	{ href: "/metrics", label: "nav.metrics" },
	{ href: "/strategy", label: "nav.strategy" },
	{ href: "/simulator", label: "nav.simulator" },
] as const;

interface MobileMenuProps {
	isOpen: boolean;
	onClose: () => void;
	onOpen: () => void;
	onAuthModalOpen: () => void;
	onCreateDebtModalOpen: () => void;
	onShareProfileModalOpen: () => void;
}

export default function MobileMenu({
	isOpen,
	onClose,
	onOpen,
	onAuthModalOpen,
	onCreateDebtModalOpen,
	onShareProfileModalOpen,
}: MobileMenuProps) {
	const t = useTranslations();
	const { user, logout } = useAuth();

	useSwipe({
		onSwipeLeft: onOpen,
		onSwipeRight: isOpen ? onClose : undefined,
		threshold: 50,
		edgeSize: 30,
	});

	const handleLogout = () => {
		logout();
		onClose();
	};

	const handleAuthModalOpen = () => {
		onAuthModalOpen();
		onClose();
	};

	const handleCreateDebtModalOpen = () => {
		onCreateDebtModalOpen();
		onClose();
	};

	const handleShareProfileModalOpen = () => {
		onShareProfileModalOpen();
		onClose();
	};

	return (
		<>
			{/* Overlay */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: overlay click is a pointer shortcut; the menu has its own close control */}
			<div
				className={`md:hidden fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${
					isOpen
						? "opacity-100 pointer-events-auto"
						: "opacity-0 pointer-events-none"
				}`}
				onClick={onClose}
			/>

			{/* Drawer */}
			<div
				className={`md:hidden fixed top-0 right-0 h-full w-72 bg-base-100 z-50 border-l border-base-300 transition-[transform,visibility] duration-300 ease-in-out ${
					isOpen ? "translate-x-0" : "invisible translate-x-full"
				}`}
			>
				<div className="flex flex-col h-full p-4 overflow-y-auto">
					{/* Header */}
					<div className="flex items-center justify-between mb-6">
						<span className="text-lg font-bold">
							<BrandLogo />
						</span>
						<button
							className="btn btn-ghost btn-sm btn-square"
							onClick={onClose}
							aria-label={t("auth.session.close")}
						>
							<XIcon className="h-5 w-5" />
						</button>
					</div>

					{/* Language & Theme */}
					<div className="flex items-center justify-between mb-4">
						<LanguageSelector />
						<ThemeToggle />
					</div>

					{user ? (
						<>
							<div className="mb-4 flex items-center gap-3">
								<UserAvatar user={user} size="sm" />
								<div className="min-w-0 flex-1">
									<div className="truncate font-semibold">
										{user.name || user.email}
									</div>
									{user.name && (
										<div className="truncate text-xs text-base-content/70">
											{user.email}
										</div>
									)}
								</div>
							</div>

							<button
								type="button"
								className="btn btn-primary w-full"
								onClick={handleCreateDebtModalOpen}
							>
								<PlusIcon className="h-4 w-4" />
								{t("nav.addDebt")}
							</button>

							<ul className="menu menu-lg -mx-2 mt-2 w-auto p-0 text-base">
								{USER_LINKS.map(({ href, label }) => (
									<li key={href}>
										<Link href={href} onClick={onClose}>
											{t(label)}
										</Link>
									</li>
								))}
								<li>
									<button type="button" onClick={handleShareProfileModalOpen}>
										{t("shareProfile.title")}
									</button>
								</li>
							</ul>

							<button
								type="button"
								onClick={handleLogout}
								className="btn btn-ghost mt-auto justify-start"
							>
								<SignOutIcon className="h-4 w-4" />
								{t("auth.logout")}
							</button>
						</>
					) : (
						<div className="space-y-3">
							<button
								type="button"
								className="btn btn-primary w-full"
								onClick={handleAuthModalOpen}
							>
								{t("auth.loginButton")}
							</button>
							<Link
								href="/simulator"
								className="btn btn-ghost w-full"
								onClick={onClose}
							>
								{t("nav.simulator")}
							</Link>
						</div>
					)}
				</div>
			</div>
		</>
	);
}
