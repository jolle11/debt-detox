import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";
const pocketbase = new URL(
	process.env.NEXT_PUBLIC_POCKETBASE_URL || "http://127.0.0.1:8090",
).origin;
const umami = "https://umamis.up.railway.app";

// Next.js and the analytics tags rely on inline scripts, so the policy limits
// where code, data and frames may come from rather than using nonces, which
// would force every page to be rendered on demand.
const contentSecurityPolicy = Object.entries({
	"default-src": "'self'",
	"script-src": `'self' 'unsafe-inline' https://assets.onedollarstats.com ${umami}${isDev ? " 'unsafe-eval'" : ""}`,
	"style-src": "'self' 'unsafe-inline'",
	"img-src": `'self' data: blob: https: ${pocketbase}`,
	"font-src": "'self'",
	"connect-src": `'self' ${pocketbase} https://*.onedollarstats.com ${umami}${isDev ? " ws: wss:" : ""}`,
	"object-src": "'none'",
	"base-uri": "'self'",
	"form-action": "'self'",
	"frame-ancestors": "'none'",
})
	.map(([directive, value]) => `${directive} ${value}`)
	.join("; ");

const nextConfig: NextConfig = {
	output: "standalone",
	poweredByHeader: false,
	headers: async () => [
		{
			source: "/:path*",
			headers: [
				{ key: "Content-Security-Policy", value: contentSecurityPolicy },
				{ key: "X-Content-Type-Options", value: "nosniff" },
				{ key: "X-Frame-Options", value: "DENY" },
				{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
				{
					key: "Permissions-Policy",
					value: "camera=(), microphone=(), geolocation=()",
				},
				{ key: "Strict-Transport-Security", value: "max-age=31536000" },
			],
		},
		// These addresses carry a secret.
		...["/share/:path*", "/reset-password"].map((source) => ({
			source,
			headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
		})),
	],
};

export default withNextIntl(nextConfig);
