"use client";

import { useEffect, useState } from "react";

/** Fills up to the percentage when the page opens. */
export default function ProgressBar({ percentage }: { percentage: number }) {
	const [width, setWidth] = useState(0);

	useEffect(() => {
		const timer = setTimeout(() => setWidth(percentage), 100);
		return () => clearTimeout(timer);
	}, [percentage]);

	const label = `${Math.round(percentage)}%`;
	return (
		<div className="flex items-center gap-4">
			<div
				className="w-full flex-1 bg-base-300 rounded-full h-4"
				role="progressbar"
				aria-valuenow={Math.round(percentage)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div
					className="bg-primary h-4 rounded-full flex items-center justify-end pr-2 transition-all duration-700 ease-out"
					style={{ width: `${width > 0 ? Math.max(width, 5) : 0}%` }}
				>
					{percentage > 15 && (
						<span className="text-sm font-medium text-primary-content">
							{label}
						</span>
					)}
				</div>
			</div>
			{percentage <= 15 && (
				<span className="text-lg font-semibold text-primary">{label}</span>
			)}
		</div>
	);
}
