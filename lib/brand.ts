export const BRAND_COLORS = {
	coral: "#ff5b3e",
	coralLight: "#ff7a5f",
	peach: "#ffe3d6",
	mist: "#ffede5",
	ink: "#2a0e1c",
	white: "#ffffff",
} as const;

interface BrandLayer {
	y: number;
	width: number;
	height: number;
}

/**
 * Logo geometry, on a 100x100 canvas: a "D" of stacked payments that thin out
 * towards the top. `public/pwa-icon.svg` uses the same layers.
 */
export const BRAND_LAYERS: BrandLayer[] = [
	{ y: 10, width: 42, height: 4 },
	{ y: 19, width: 59, height: 8 },
	{ y: 32, width: 68, height: 12 },
	{ y: 49, width: 69, height: 16 },
	{ y: 70, width: 56, height: 20 },
];

/** Three-layer version for about 24px and below. The favicon uses it too. */
export const BRAND_LAYERS_SMALL: BrandLayer[] = [
	{ y: 12, width: 52, height: 12 },
	{ y: 32, width: 69, height: 20 },
	{ y: 60, width: 62, height: 28 },
];

export const BRAND_LAYER_X = 16;

export function getLayerRadius(height: number): number {
	return Math.min(height / 2, 5);
}
