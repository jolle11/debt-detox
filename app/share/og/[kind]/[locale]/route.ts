import { renderShareOgImage } from "@/lib/ogImage";
import { resolveSharedLocale } from "@/lib/sharedPresentation";

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ kind: string; locale: string }> },
) {
	const { kind, locale } = await params;
	const resolved = resolveSharedLocale({ preferredLocale: locale });
	const { share } = (await import(`@/messages/${resolved}.json`)).default as {
		share: { ogDebtTitle: string; ogProfileTitle: string };
	};

	return renderShareOgImage(
		kind === "profile" ? share.ogProfileTitle : share.ogDebtTitle,
	);
}
