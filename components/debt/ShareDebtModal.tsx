"use client";

import { useTranslations } from "next-intl";
import ShareLinkModal from "@/components/ui/ShareLinkModal";
import { useShareDebt } from "@/hooks/useShareDebt";
import type { Debt } from "@/lib/types";

interface ShareDebtModalProps {
	debt: Debt;
	isOpen: boolean;
	onClose: () => void;
}

export default function ShareDebtModal({
	debt,
	isOpen,
	onClose,
}: ShareDebtModalProps) {
	const t = useTranslations("share");
	const {
		createShareLink,
		fetchActiveLinks,
		revokeLink,
		activeLinks,
		isLoading,
	} = useShareDebt(debt.id, isOpen);

	if (!isOpen) return null;

	return (
		<ShareLinkModal
			title={t("title")}
			alwaysVisible={t("alwaysVisible")}
			fields={{
				showEntity: { label: t("fields.entity"), visible: true },
				showAmounts: { label: t("fields.amounts"), visible: false },
				showDates: { label: t("fields.dates"), visible: true },
			}}
			activeLinks={activeLinks}
			isCreating={isLoading}
			onCreate={async (expiresIn, visible) => {
				const link = await createShareLink({ expiresIn, ...visible });
				void fetchActiveLinks();
				return link;
			}}
			onRevoke={revokeLink}
			onClose={onClose}
		/>
	);
}
