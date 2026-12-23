import { getTranslations } from "next-intl/server";
import { OG_IMAGE_SIZE, renderSimulatorOgImage } from "@/lib/ogImage";
import { SITE_NAME } from "@/lib/seo";
import { getFormattingLocale } from "@/lib/sharedPresentation";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = SITE_NAME;

// Sample loan: 12,000 over 48 months at 6% nominal interest.
const SAMPLE = { principal: 12000, months: 48, monthlyRate: 0.06 / 12 };

export default async function Image({
	params,
}: {
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;
	const [t, tHero] = await Promise.all([
		getTranslations({ locale, namespace: "financingSimulator.results" }),
		getTranslations({ locale, namespace: "landing.hero" }),
	]);

	const { principal, months, monthlyRate } = SAMPLE;
	const monthly =
		(principal * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
	const interest = monthly * months - principal;
	const format = (amount: number, fractionDigits: number) =>
		new Intl.NumberFormat(getFormattingLocale(locale), {
			style: "currency",
			currency: "EUR",
			useGrouping: true,
			minimumFractionDigits: fractionDigits,
			maximumFractionDigits: fractionDigits,
		}).format(amount);

	return renderSimulatorOgImage({
		title: tHero("simulate"),
		monthlyLabel: t("monthly"),
		monthly: format(monthly, 2),
		financedLabel: t("financed"),
		financed: format(principal, 0),
		interestLabel: t("interest"),
		interest: format(interest, 0),
		interestShare: interest / (monthly * months),
	});
}
