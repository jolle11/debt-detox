import type { Metadata } from "next";
import { Inconsolata } from "next/font/google";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import "../globals.css";
import { NO_INDEX_ROBOTS } from "@/lib/seo";
import { resolveRequestLocale } from "@/lib/sharedPresentation";

const inconsolata = Inconsolata({
	variable: "--font-inconsolata",
	subsets: ["latin"],
});

async function getResetIntl() {
	const requestHeaders = await headers();
	const locale = resolveRequestLocale(requestHeaders.get("accept-language"));
	const { auth, validation } = (await import(`../../messages/${locale}.json`))
		.default;
	return { locale, messages: { auth: { reset: auth.reset }, validation } };
}

export async function generateMetadata(): Promise<Metadata> {
	const { messages } = await getResetIntl();
	return { title: messages.auth.reset.title, robots: NO_INDEX_ROBOTS };
}

// Outside the locale layout on purpose: the address carries a secret, so this
// page loads no analytics.
export default async function ResetPasswordLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { locale, messages } = await getResetIntl();

	return (
		<html lang={locale}>
			<body
				className={`${inconsolata.variable} antialiased`}
				style={{
					fontFamily:
						"var(--font-inconsolata), Inconsolata, ui-sans-serif, system-ui, sans-serif",
				}}
			>
				<NextIntlClientProvider locale={locale} messages={messages}>
					<main className="min-h-screen bg-base-200 flex items-center justify-center p-4">
						{children}
					</main>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
