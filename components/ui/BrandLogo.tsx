import { BRAND_MARK } from "@/lib/brand";
import { SITE_NAME } from "@/lib/seo";

interface BrandMarkProps {
	className?: string;
}

/** Decorative: always pair it with the brand name or an aria-label. */
export function BrandMark({ className = "h-8 w-8" }: BrandMarkProps) {
	return (
		<svg
			viewBox="14 8 76 84"
			fill="none"
			strokeWidth={BRAND_MARK.strokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden="true"
		>
			<path d={BRAND_MARK.remainingPath} className="stroke-brand-accent" />
			<path d={BRAND_MARK.paidPath} stroke="currentColor" />
		</svg>
	);
}

interface BrandLogoProps {
	markClassName?: string;
	nameClassName?: string;
}

export default function BrandLogo({
	markClassName = "h-7 w-7 shrink-0",
	nameClassName,
}: BrandLogoProps) {
	return (
		<span className="inline-flex items-center gap-2">
			<BrandMark className={markClassName} />
			<span className={nameClassName}>{SITE_NAME}</span>
		</span>
	);
}
