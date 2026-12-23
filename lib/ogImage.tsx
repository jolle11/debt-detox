import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { BRAND_COLORS, BRAND_MARK } from "@/lib/brand";
import { SITE_NAME } from "@/lib/seo";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

const FONT_FAMILY = "Inconsolata";

async function loadFonts() {
	const [semiBold, extraBold] = await Promise.all([
		readFile(join(process.cwd(), "assets/fonts/Inconsolata-SemiBold.ttf")),
		readFile(join(process.cwd(), "assets/fonts/Inconsolata-ExtraBold.ttf")),
	]);

	return [
		{ name: FONT_FAMILY, data: semiBold, weight: 600 as const },
		{ name: FONT_FAMILY, data: extraBold, weight: 800 as const },
	];
}

interface MarkProps {
	size: number;
	paid: string;
	remaining: string;
}

function Mark({ size, paid, remaining }: MarkProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 100 100"
			fill="none"
			strokeWidth={BRAND_MARK.strokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d={BRAND_MARK.remainingPath} stroke={remaining} />
			<path d={BRAND_MARK.paidPath} stroke={paid} />
		</svg>
	);
}

interface FrameProps {
	background: string;
	color: string;
	accent: string;
	children: ReactNode;
}

function Frame({ background, color, accent, children }: FrameProps) {
	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				position: "relative",
				overflow: "hidden",
				background,
				color,
				fontFamily: FONT_FAMILY,
				fontWeight: 800,
			}}
		>
			{children}
			<div
				style={{
					position: "absolute",
					left: 58,
					top: 52,
					display: "flex",
					alignItems: "center",
					gap: 12,
					fontSize: 46,
				}}
			>
				<Mark size={88} paid={color} remaining={accent} />
				{SITE_NAME}
			</div>
		</div>
	);
}

async function toImage(
	content: ReactElement,
	headers?: Record<string, string>,
) {
	return new ImageResponse(content, {
		...OG_IMAGE_SIZE,
		fonts: await loadFonts(),
		headers,
	});
}

export function renderOgImage(title: string, subtitle: string) {
	return toImage(
		<Frame
			background={BRAND_COLORS.violet}
			color={BRAND_COLORS.white}
			accent={BRAND_COLORS.lime}
		>
			<div
				style={{ position: "absolute", left: 735, top: -20, display: "flex" }}
			>
				<Mark size={690} paid="#5d47e6" remaining={BRAND_COLORS.lime} />
			</div>
			<div
				style={{
					position: "absolute",
					left: 72,
					bottom: 64,
					width: 780,
					display: "flex",
					flexDirection: "column",
					gap: 24,
				}}
			>
				<div style={{ fontSize: 76, lineHeight: 1.08 }}>{title}</div>
				<div style={{ fontSize: 34, fontWeight: 600, lineHeight: 1.25 }}>
					{subtitle}
				</div>
			</div>
		</Frame>,
	);
}

export interface SimulatorOgContent {
	title: string;
	monthlyLabel: string;
	monthly: string;
	financedLabel: string;
	financed: string;
	interestLabel: string;
	interest: string;
	/** Interest share of the total paid, from 0 to 1. */
	interestShare: number;
}

export function renderSimulatorOgImage(content: SimulatorOgContent) {
	const barWidth = 390;
	const interestWidth = Math.round(barWidth * content.interestShare);

	return toImage(
		<Frame
			background={BRAND_COLORS.mist}
			color={BRAND_COLORS.ink}
			accent={BRAND_COLORS.violet}
		>
			<div
				style={{
					position: "absolute",
					left: 72,
					bottom: 72,
					width: 530,
					display: "flex",
					fontSize: 72,
					lineHeight: 1.08,
				}}
			>
				{content.title}
			</div>
			<div
				style={{
					position: "absolute",
					left: 640,
					top: 70,
					width: 490,
					height: 490,
					padding: 50,
					borderRadius: 28,
					background: BRAND_COLORS.violet,
					color: BRAND_COLORS.white,
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
				}}
			>
				<div style={{ display: "flex", flexDirection: "column" }}>
					<div style={{ fontSize: 34, fontWeight: 600 }}>
						{content.monthlyLabel}
					</div>
					<div style={{ fontSize: 88 }}>{content.monthly}</div>
				</div>
				<div style={{ display: "flex", gap: 7 }}>
					<div
						style={{
							width: barWidth - interestWidth - 7,
							height: 34,
							borderRadius: 8,
							background: BRAND_COLORS.white,
						}}
					/>
					<div
						style={{
							width: interestWidth,
							height: 34,
							borderRadius: 8,
							background: BRAND_COLORS.lime,
						}}
					/>
				</div>
				<div style={{ display: "flex", justifyContent: "space-between" }}>
					<div style={{ display: "flex", flexDirection: "column" }}>
						<div style={{ fontSize: 20, fontWeight: 600 }}>
							{content.financedLabel}
						</div>
						<div style={{ fontSize: 38 }}>{content.financed}</div>
					</div>
					<div
						style={{
							display: "flex",
							flexDirection: "column",
							alignItems: "flex-end",
							color: BRAND_COLORS.lime,
						}}
					>
						<div style={{ fontSize: 20, fontWeight: 600 }}>
							{content.interestLabel}
						</div>
						<div style={{ fontSize: 38 }}>{content.interest}</div>
					</div>
				</div>
			</div>
		</Frame>,
	);
}

/** Link previews show up in any chat, so this never includes names or amounts. */
export function renderShareOgImage(title: string) {
	return toImage(
		<Frame
			background={BRAND_COLORS.ink}
			color={BRAND_COLORS.white}
			accent={BRAND_COLORS.lime}
		>
			<div
				style={{ position: "absolute", left: 735, top: 115, display: "flex" }}
			>
				<Mark
					size={400}
					paid={BRAND_COLORS.white}
					remaining={BRAND_COLORS.lime}
				/>
			</div>
			<div
				style={{
					position: "absolute",
					left: 72,
					bottom: 150,
					width: 680,
					display: "flex",
					fontSize: 68,
					lineHeight: 1.1,
				}}
			>
				{title}
			</div>
		</Frame>,
		{ "Cache-Control": "public, max-age=86400" },
	);
}
