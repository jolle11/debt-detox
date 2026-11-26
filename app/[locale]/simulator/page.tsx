import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import FinancingSimulator from "@/components/simulator/FinancingSimulator";
import { getLanguageAlternates, getLocalizedUrl } from "@/lib/seo";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string }>;
}): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "financingSimulator" });
	const url = getLocalizedUrl(locale, "/simulator");

	return {
		title: t("metaTitle"),
		description: t("subtitle"),
		alternates: {
			canonical: url,
			languages: getLanguageAlternates("/simulator"),
		},
	};
}

export default function SimulatorPage() {
	return <FinancingSimulator />;
}
