import type { Metadata } from "next";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import "../globals.css";
import { fontVariables } from "@/lib/fonts";
import { NO_INDEX_ROBOTS, SITE_NAME } from "@/lib/seo";
import { resolveRequestLocale } from "@/lib/sharedPresentation";

async function getShareIntl() {
	const requestHeaders = await headers();
	const locale = resolveRequestLocale(requestHeaders.get("accept-language"));
	const messages = (await import(`../../messages/${locale}.json`)).default;

	return { locale, messages };
}

export async function generateMetadata(): Promise<Metadata> {
	const { messages } = await getShareIntl();

	return {
		title: `${messages.share.metaTitle} | ${SITE_NAME}`,
		robots: NO_INDEX_ROBOTS,
	};
}

export default async function ShareLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { locale, messages } = await getShareIntl();

	return (
		<html lang={locale} className={fontVariables}>
			<body className="antialiased">
				<div className="min-h-screen bg-base-200">
					<NextIntlClientProvider
						locale={locale}
						messages={{ share: messages.share }}
					>
						<main className="container mx-auto p-4 max-w-2xl">{children}</main>
					</NextIntlClientProvider>
				</div>
			</body>
		</html>
	);
}
