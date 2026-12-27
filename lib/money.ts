/** Rounds to cents, so sums of decimals can be compared with each other. */
export function roundMoney(value: number): number {
	return Math.round(value * 100) / 100;
}
