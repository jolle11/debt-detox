import type { Metadata } from "next";
import FinancingSimulator from "@/components/simulator/FinancingSimulator";
import {
	getLanguageAlternates,
	getLocaleSeo,
	getLocalizedUrl,
	getOpenGraphAlternateLocales,
	getSimulatorSeo,
	SITE_NAME,
} from "@/lib/seo";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string }>;
}): Promise<Metadata> {
	const { locale } = await params;
	const seo = getSimulatorSeo(locale);
	const url = getLocalizedUrl(locale, "/simulator");

	return {
		title: seo.title,
		description: seo.description,
		alternates: {
			canonical: url,
			languages: getLanguageAlternates("/simulator"),
		},
		openGraph: {
			title: seo.title,
			description: seo.description,
			url,
			type: "website",
			locale: getLocaleSeo(locale).openGraphLocale,
			alternateLocale: getOpenGraphAlternateLocales(locale),
		},
		twitter: {
			card: "summary_large_image",
			title: seo.title,
			description: seo.description,
		},
	};
}

export default async function SimulatorPage({
	params,
}: {
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;
	const seo = getSimulatorSeo(locale);
	const url = getLocalizedUrl(locale, "/simulator");
	const structuredData = [
		{
			"@context": "https://schema.org",
			"@type": "WebApplication",
			name: seo.title,
			url,
			inLanguage: locale,
			description: seo.description,
			applicationCategory: "FinanceApplication",
			operatingSystem: "Web",
			isAccessibleForFree: true,
			offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
			publisher: { "@type": "Organization", name: SITE_NAME },
		},
		{
			"@context": "https://schema.org",
			"@type": "BreadcrumbList",
			itemListElement: [
				{
					"@type": "ListItem",
					position: 1,
					name: SITE_NAME,
					item: getLocalizedUrl(locale),
				},
				{ "@type": "ListItem", position: 2, name: seo.title, item: url },
			],
		},
		{
			"@context": "https://schema.org",
			"@type": "FAQPage",
			mainEntity: seo.faq.map(({ question, answer }) => ({
				"@type": "Question",
				name: question,
				acceptedAnswer: { "@type": "Answer", text: answer },
			})),
		},
	];

	return (
		<>
			<script
				type="application/ld+json"
				// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD built from our own static data
				dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
			/>
			<FinancingSimulator />
			<section className="container mx-auto px-4 py-10 max-w-3xl">
				<h2 className="text-2xl font-bold mb-4">{seo.faqTitle}</h2>
				<div className="space-y-2">
					{seo.faq.map(({ question, answer }) => (
						<details
							key={question}
							className="collapse collapse-arrow bg-base-100 border border-base-300"
						>
							<summary className="collapse-title font-semibold">
								{question}
							</summary>
							<div className="collapse-content text-base-content/80">
								<p>{answer}</p>
							</div>
						</details>
					))}
				</div>
			</section>
		</>
	);
}
