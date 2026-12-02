import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getLanguageAlternates, getLocalizedUrl } from "@/lib/seo";

// Bump when public page content changes meaningfully.
const CONTENT_LAST_UPDATED = new Date("2026-12-02");

const PUBLIC_PAGES = [
	{ path: "/", priority: 1, changeFrequency: "weekly" },
	{ path: "/simulator", priority: 0.9, changeFrequency: "monthly" },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
	return PUBLIC_PAGES.flatMap(({ path, priority, changeFrequency }) => {
		const languages = getLanguageAlternates(path);
		return routing.locales.map((locale) => ({
			url: getLocalizedUrl(locale, path),
			lastModified: CONTENT_LAST_UPDATED,
			changeFrequency,
			priority: locale === routing.defaultLocale ? priority : priority * 0.8,
			alternates: { languages },
		}));
	});
}
