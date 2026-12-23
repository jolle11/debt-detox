import { Archivo } from "next/font/google";
import {
	BRAND_LAYER_X,
	BRAND_LAYERS,
	BRAND_LAYERS_SMALL,
	getLayerRadius,
} from "@/lib/brand";
import { SITE_NAME } from "@/lib/seo";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });

interface BrandMarkProps {
	className?: string;
	/** Use the simplified mark, for about 24px and below. */
	small?: boolean;
}

/** Decorative: always pair it with the brand name or an aria-label. */
export function BrandMark({
	className = "h-8 w-8",
	small = false,
}: BrandMarkProps) {
	return (
		<svg
			viewBox="10 8 80 84"
			fill="currentColor"
			className={className}
			aria-hidden="true"
		>
			{(small ? BRAND_LAYERS_SMALL : BRAND_LAYERS).map((layer) => (
				<rect
					key={layer.y}
					x={BRAND_LAYER_X}
					y={layer.y}
					width={layer.width}
					height={layer.height}
					rx={getLayerRadius(layer.height)}
				/>
			))}
		</svg>
	);
}

export function BrandName({ className = "" }: { className?: string }) {
	return (
		<span
			className={`${archivo.className} font-extrabold tracking-tight ${className}`}
			style={{ fontStretch: "112.5%" }}
		>
			{SITE_NAME}
		</span>
	);
}

interface BrandLogoProps {
	markClassName?: string;
	nameClassName?: string;
	small?: boolean;
}

export default function BrandLogo({
	markClassName = "h-7 w-7 shrink-0",
	nameClassName,
	small,
}: BrandLogoProps) {
	return (
		<span className="inline-flex items-center gap-2">
			<BrandMark className={markClassName} small={small} />
			<BrandName className={nameClassName} />
		</span>
	);
}
