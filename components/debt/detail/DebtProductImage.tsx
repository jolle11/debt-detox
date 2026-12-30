"use client";

import { useTranslations } from "next-intl";
import type { DebtProductImageProps } from "@/data/debtDetail";
import pb from "@/lib/pocketbase";

export default function DebtProductImage({ debt }: DebtProductImageProps) {
	const t = useTranslations();

	if (!debt.product_image) {
		return null;
	}

	return (
		<div className="card panel">
			<div className="card-body p-4 sm:p-5">
				<h2 className="card-title text-lg">
					{t("debtDetail.sections.product")}
				</h2>
				{/* biome-ignore lint/performance/noImgElement: user-provided URLs from any host can't go through next/image without a domain allowlist. */}
				<img
					src={
						/^https?:/.test(debt.product_image)
							? debt.product_image
							: pb.files.getURL(debt, debt.product_image)
					}
					alt={debt.name}
					className="aspect-[4/3] w-full max-w-sm mx-auto rounded-lg bg-base-200 object-contain"
				/>
			</div>
		</div>
	);
}
