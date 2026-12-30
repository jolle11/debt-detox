"use client";

import { CaretDownIcon, CheckIcon, TranslateIcon } from "@phosphor-icons/react";
import { useLocale } from "next-intl";
import { startTransition } from "react";
import { usePathname, useRouter } from "@/i18n/routing";

const languages = [
	{ code: "es", name: "Español" },
	{ code: "en", name: "English" },
	{ code: "fr", name: "Français" },
	{ code: "de", name: "Deutsch" },
	{ code: "pt", name: "Português" },
	{ code: "nl", name: "Nederlands" },
	{ code: "it", name: "Italiano" },
	{ code: "ca", name: "Català" },
	{ code: "gl", name: "Galego" },
	{ code: "eu", name: "Euskara" },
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
				aria-label={currentLanguage?.name}
				className="btn btn-ghost btn-sm gap-2"
			>
				<TranslateIcon size={16} />
				<span className="hidden sm:inline">{currentLanguage?.name}</span>
				<span className="uppercase sm:hidden">{locale}</span>
				<CaretDownIcon size={12} />
			</div>

			<ul
				tabIndex={-1}
				onClick={() => (document.activeElement as HTMLElement | null)?.blur()}
				className="dropdown-content menu panel z-50 p-2 shadow-md w-48 mt-1 max-h-[70vh] overflow-y-auto flex-nowrap"
			>
				{languages.map((language) => (
					<li key={language.code}>
						<button
							type="button"
							onClick={() => handleLanguageChange(language.code)}
							lang={language.code}
							aria-current={locale === language.code || undefined}
						>
							{language.name}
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
