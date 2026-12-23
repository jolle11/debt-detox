import { getTranslations } from "next-intl/server";
import { OG_IMAGE_SIZE, renderOgImage } from "@/lib/ogImage";
import { SITE_NAME } from "@/lib/seo";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = SITE_NAME;

export default async function Image({
	params,
}: {
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "landing.hero" });
	return renderOgImage(t("tagline"), t("subtitle"));
}
