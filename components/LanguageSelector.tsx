"use client";

import { CaretDownIcon, CheckIcon, TranslateIcon } from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { startTransition } from "react";
import { usePathname, useRouter } from "@/i18n/routing";

const languages = [
	{ code: "es", name: "Español", flag: "🇪🇸", nativeName: "Español" },
	{ code: "en", name: "English", flag: "🇺🇸", nativeName: "English" },
	{ code: "fr", name: "Français", flag: "🇫🇷", nativeName: "Français" },
	{ code: "de", name: "Deutsch", flag: "🇩🇪", nativeName: "Deutsch" },
	{ code: "pt", name: "Português", flag: "🇵🇹", nativeName: "Português" },
	{ code: "nl", name: "Nederlands", flag: "🇳🇱", nativeName: "Nederlands" },
	{ code: "it", name: "Italiano", flag: "🇮🇹", nativeName: "Italiano" },
	{ code: "ca", name: "Català", flag: "CA", nativeName: "Català" },
	{ code: "gl", name: "Galego", flag: "GL", nativeName: "Galego" },
	{ code: "eu", name: "Euskara", flag: "EU", nativeName: "Euskara" },
];

export default function LanguageSelector() {
	const locale = useLocale();
	const router = useRouter();
	const pathname = usePathname();

	const handleLanguageChange = (newLocale: string) => {
		startTransition(() => {
			router.replace(pathname, { locale: newLocale });
		});
	};

	const currentLanguage = languages.find((lang) => lang.code === locale);

	return (
		<div className="dropdown dropdown-start">
			{/* biome-ignore lint/a11y/useSemanticElements: iOS Safari does not focus <button> on tap, which DaisyUI focus dropdowns need */}
			<div
				tabIndex={0}
				role="button"
				aria-haspopup="menu"
				aria-label={currentLanguage?.nativeName}
				className="btn btn-ghost btn-sm gap-2"
			>
				<TranslateIcon size={16} />
				<span className="hidden sm:inline">{currentLanguage?.nativeName}</span>
				<span className="sm:hidden">{currentLanguage?.flag}</span>
				<CaretDownIcon size={12} />
			</div>

			<ul
				tabIndex={-1}
				onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
				className="dropdown-content menu z-50 p-2 shadow bg-base-100 rounded-box w-48 mt-1 border border-base-300 max-h-[70vh] overflow-y-auto flex-nowrap"
			>
				{languages.map((language) => (
					<li key={language.code}>
						<button
							type="button"
							onClick={() => handleLanguageChange(language.code)}
							className={`flex items-center w-full gap-3 ${
								locale === language.code
									? "bg-primary text-primary-content"
									: "hover:bg-base-200"
							} rounded-lg transition-colors`}
						>
							<span className="text-lg">{language.flag}</span>
							<div className="flex flex-col items-start">
								<span className="font-medium">{language.nativeName}</span>
								<span className="text-xs opacity-70">{language.code}</span>
							</div>
							{locale === language.code && (
								<CheckIcon size={16} className="ml-auto" />
							)}
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}
