import { headers } from "next/headers";
import { SITE_NAME } from "@/lib/seo";
import { resolveRequestLocale } from "@/lib/sharedPresentation";

/** Preview image for share links, in the language of whoever requests the page. */
export async function getShareOgImage(kind: "debt" | "profile") {
	const requestHeaders = await headers();
	const locale = resolveRequestLocale(requestHeaders.get("accept-language"));

	return {
		url: `/share/og/${kind}/${locale}`,
		width: 1200,
		height: 630,
		type: "image/png",
		alt: SITE_NAME,
	};
}
