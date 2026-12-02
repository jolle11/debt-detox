import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

export function renderOgImage(title: string, description: string) {
	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				padding: "72px",
				background: "linear-gradient(135deg, #0f766e 0%, #134e4a 100%)",
				color: "#ffffff",
				fontFamily: "sans-serif",
			}}
		>
			<div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
				💰 {SITE_NAME}
			</div>
			<div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
				<div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
					{title}
				</div>
				<div style={{ fontSize: 30, opacity: 0.85, lineHeight: 1.3 }}>
					{description}
				</div>
			</div>
		</div>,
		OG_IMAGE_SIZE,
	);
}
