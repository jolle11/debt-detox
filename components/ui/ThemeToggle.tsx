"use client";

import {
	DesktopIcon,
	type Icon,
	MoonIcon,
	SunIcon,
} from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { type ThemeMode, useTheme } from "@/hooks/useTheme";

export default function ThemeToggle() {
	const { theme, changeTheme } = useTheme();
	const t = useTranslations("theme");

	const themes: { value: ThemeMode; label: string; icon: Icon }[] = [
		{ value: "light", label: t("light"), icon: SunIcon },
		{ value: "dark", label: t("dark"), icon: MoonIcon },
		{ value: "system", label: t("system"), icon: DesktopIcon },
	];
	const CurrentIcon =
		themes.find(({ value }) => value === theme)?.icon ?? DesktopIcon;

	return (
		<div className="dropdown dropdown-end">
			<button
				type="button"
				className="btn btn-ghost btn-circle"
				title={t("changeTheme")}
			>
				<CurrentIcon className="w-5 h-5" />
			</button>
			<ul
				tabIndex={-1}
				className="menu dropdown-content bg-base-100 rounded-box z-[1] w-40 p-2 shadow border border-base-300"
			>
				{themes.map(({ value, label, icon: ThemeIcon }) => (
					<li key={value}>
						<button
							onClick={() => changeTheme(value)}
							className={`flex items-center gap-2 ${
								theme === value ? "active" : ""
							}`}
						>
							<ThemeIcon className="w-4 h-4" />
							<span>{label}</span>
							{theme === value && (
								<span className="ml-auto text-primary">✓</span>
							)}
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}
