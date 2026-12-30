"use client";

import { useTranslations } from "next-intl";
import ShareLinkModal from "@/components/ui/ShareLinkModal";
import { useShareProfile } from "@/hooks/useShareProfile";

interface ShareProfileModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export default function ShareProfileModal({
	isOpen,
	onClose,
}: ShareProfileModalProps) {
	const t = useTranslations("shareProfile");
	const {
		createShareLink,
		fetchActiveLinks,
		revokeLink,
		activeLinks,
		isLoading,
	} = useShareProfile(isOpen);

	if (!isOpen) return null;

	return (
		<ShareLinkModal
			title={t("title")}
			alwaysVisible={t("alwaysVisible")}
			fields={{
				showDebtList: { label: t("fields.debtList"), visible: true },
				showAmounts: { label: t("fields.amounts"), visible: false },
				showCompleted: { label: t("fields.completed"), visible: true },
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
