import type { Metadata } from "next";
import "../globals.css";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import ClientLayout from "@/components/layout/ClientLayout";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import {
	getLocaleSeo,
	getOpenGraphAlternateLocales,
	SITE_NAME,
} from "@/lib/seo";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string }>;
}): Promise<Metadata> {
	const { locale } = await params;
	const seo = getLocaleSeo(locale);

	return {
		title: {
			default: SITE_NAME,
			template: `%s | ${SITE_NAME}`,
		},
		description: seo.description,
		openGraph: {
			title: SITE_NAME,
			description: seo.description,
			locale: seo.openGraphLocale,
			alternateLocale: getOpenGraphAlternateLocales(locale),
		},
		twitter: {
			title: SITE_NAME,
			description: seo.description,
		},
	};
}

export default async function LocaleLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;

	// Ensure that the incoming `locale` is valid
	if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
		notFound();
	}

	const messages = await getMessages({ locale });
	// The public share views live outside this layout.
	const { debt: _debt, profile: _profile, ...share } = messages.share;

	return (
		<html lang={locale} className={fontVariables}>
			<head>
				<script defer src="https://assets.onedollarstats.com/stonks.js" />
				<script
					defer
					src="https://umamis.up.railway.app/script.js"
					data-website-id="f17fd756-bf3a-47e8-9f20-840ef9418a0f"
				/>
			</head>
			<body className="antialiased">
				<NextIntlClientProvider messages={{ ...messages, share }}>
					<ClientLayout>{children}</ClientLayout>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
