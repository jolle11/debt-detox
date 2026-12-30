"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import SkeletonDashboard from "@/components/ui/skeletons/SkeletonDashboard";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
	children: ReactNode;
	fallback?: ReactNode;
}

export default function ProtectedRoute({
	children,
	fallback,
}: ProtectedRouteProps) {
	const { user, loading } = useAuth();
	const t = useTranslations("auth.restricted");

	if (loading) {
		return <SkeletonDashboard />;
	}

	if (!user) {
		return (
			fallback || (
				<div className="flex items-center justify-center min-h-screen">
					<div className="text-center">
						<h2 className="text-lg font-bold mb-2">{t("title")}</h2>
						<p className="text-base-content/70">{t("message")}</p>
					</div>
				</div>
			)
		);
	}

	return <>{children}</>;
}
