"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import SessionGuard from "@/components/auth/SessionGuard";
import Header from "@/components/layout/Header";
import ServiceWorkerRegistration from "@/components/pwa/ServiceWorkerRegistration";
import BrandLogo from "@/components/ui/BrandLogo";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { DebtsProvider } from "@/contexts/DebtsContext";
import { useAuthSync } from "@/hooks/useAuthSync";
import { useCollaborationSync } from "@/hooks/useCollaborationSync";
import { routing } from "@/i18n/routing";
import { makeQueryClient } from "@/lib/query-client";

interface ClientLayoutProps {
	children: React.ReactNode;
}

function AppToaster() {
	const [theme, setTheme] = useState<"light" | "dark">("light");

	useEffect(() => {
		const html = document.documentElement;
		const syncTheme = () => {
			setTheme(html.getAttribute("data-theme") === "dark" ? "dark" : "light");
		};
		const observer = new MutationObserver(syncTheme);
		observer.observe(html, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});
		syncTheme();
		return () => observer.disconnect();
	}, []);

	return (
		<Toaster
			position="bottom-right"
			theme={theme}
			richColors
			closeButton
			toastOptions={{ style: { fontFamily: "var(--font-sans)" } }}
		/>
	);
}

const LOCALE_PATTERN = routing.locales.join("|");
const LANDING_ROUTE = new RegExp(`^/(?:(${LOCALE_PATTERN}))?/?$`);
const SIMULATOR_ROUTE = new RegExp(`^/(?:(${LOCALE_PATTERN})/)?simulator/?$`);

function AppLayout({ children }: ClientLayoutProps) {
	const { user, loading } = useAuth();
	const pathname = usePathname();
	const isPublicLandingRoute =
		pathname !== null && LANDING_ROUTE.test(pathname);

	// Sync queries with auth state changes
	useAuthSync();
	useCollaborationSync();

	const isPublicToolRoute = pathname !== null && SIMULATOR_ROUTE.test(pathname);

	// Keep the landing indexable and visible while auth initializes.
	if (isPublicLandingRoute) {
		return <>{children}</>;
	}

	// Public tools render their guest view while auth initializes, so the
	// server HTML contains real content instead of a spinner.
	if (loading && isPublicToolRoute) {
		return <>{children}</>;
	}

	// The pages show their own skeleton until the auth check ends.
	if (loading) {
		return (
			<div className="min-h-screen bg-base-200">
				<div className="border-b border-base-300 bg-base-100">
					<div className="navbar container mx-auto px-6 text-lg font-bold">
						<BrandLogo />
					</div>
				</div>
				<main className="container mx-auto p-4">{children}</main>
			</div>
		);
	}

	// If user is authenticated, show the normal app layout
	if (user) {
		return (
			<div className="min-h-screen bg-base-200">
				<Header />
				<main className="container mx-auto p-4">{children}</main>
				<SessionGuard />
			</div>
		);
	}

	// If no user, show children directly (landing page)
	return <>{children}</>;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
	const [queryClient] = useState(() => makeQueryClient());

	return (
		<QueryClientProvider client={queryClient}>
			<ServiceWorkerRegistration />
			<AuthProvider>
				<DebtsProvider>
					<AppLayout>{children}</AppLayout>
					<AppToaster />
				</DebtsProvider>
			</AuthProvider>
		</QueryClientProvider>
	);
}
