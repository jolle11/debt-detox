export const BRAND_COLORS = {
	violet: "#422ad5",
	lime: "#c9f56a",
	ink: "#1b1060",
	mist: "#efebff",
	white: "#ffffff",
} as const;

/** Logo geometry, on a 100x100 canvas. `public/pwa-icon.svg` uses the same paths. */
export const BRAND_MARK = {
	strokeWidth: 16,
	/** What is left to pay. Drawn first, underneath the paid stroke. */
	remainingPath: "M65.6 74.3A30 30 0 0 1 48 80H27",
	/** What is already paid. */
	paidPath: "M27 80V20H48A30 30 0 0 1 77 57.8",
} as const;
