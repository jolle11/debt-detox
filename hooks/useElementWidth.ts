"use client";

import { useEffect, useState } from "react";

/**
 * Width in pixels of the element with the returned ref. Charts draw at this
 * size instead of scaling, so their labels read the same on any screen.
 */
export function useElementWidth(initial: number) {
	const [element, ref] = useState<HTMLElement | null>(null);
	const [width, setWidth] = useState(initial);

	useEffect(() => {
		if (!element) return;
		const measure = () => {
			if (element.clientWidth > 0) setWidth(element.clientWidth);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, [element]);

	return [ref, width] as const;
}
