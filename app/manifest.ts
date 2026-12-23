import type { MetadataRoute } from "next";
import { BRAND_COLORS } from "@/lib/brand";
import { SITE_NAME } from "@/lib/seo";

const backgroundColor = "#f5f5f4";

export default function manifest(): MetadataRoute.Manifest {
	return {
		id: "/",
		name: SITE_NAME,
		short_name: "Debt Detox",
		description: "Track debts, loans and monthly payments from your phone.",
		start_url: "/",
		scope: "/",
		display: "standalone",
		orientation: "portrait",
		background_color: backgroundColor,
		theme_color: BRAND_COLORS.violet,
		lang: "es",
		categories: ["finance", "productivity"],
		icons: [
			{
				src: "/pwa-192x192.png",
				sizes: "192x192",
				type: "image/png",
				purpose: "any",
			},
			{
				src: "/pwa-512x512.png",
				sizes: "512x512",
				type: "image/png",
				purpose: "any",
			},
			{
				src: "/pwa-maskable-192x192.png",
				sizes: "192x192",
				type: "image/png",
				purpose: "maskable",
			},
			{
				src: "/pwa-maskable-512x512.png",
				sizes: "512x512",
				type: "image/png",
				purpose: "maskable",
			},
			{
				src: "/apple-touch-icon.png",
				sizes: "180x180",
				type: "image/png",
			},
		],
	};
}
