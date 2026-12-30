"use client";

import { useTranslations } from "next-intl";
import type { RecordModel } from "pocketbase";
import type { ReactNode } from "react";
import AccountSection from "./AccountSection";
import DangerZone from "./DangerZone";
import EmailSection from "./EmailSection";
import PasswordSection from "./PasswordSection";
import PreferencesSection from "./PreferencesSection";

interface ProfileSettingsProps {
	user: RecordModel;
	refreshUser: () => Promise<void>;
}

function SettingsCard({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: ReactNode;
}) {
	return (
		<section aria-labelledby={id} className="card panel">
			<div className="card-body gap-0 p-4 sm:p-5">
				<h2 id={id} className="text-lg font-semibold">
					{title}
				</h2>
				<div className="divide-y divide-base-300">{children}</div>
			</div>
		</section>
	);
}

export default function ProfileSettings({
	user,
	refreshUser,
}: ProfileSettingsProps) {
	const t = useTranslations("profile");

	return (
		<div className="grid items-start gap-4 lg:grid-cols-2">
			<SettingsCard id="profile-preferences" title={t("groups.preferences")}>
				<PreferencesSection user={user} refreshUser={refreshUser} />
			</SettingsCard>
			<div className="space-y-4">
				<SettingsCard id="profile-security" title={t("groups.security")}>
					<EmailSection user={user} />
					<PasswordSection user={user} />
				</SettingsCard>
				<SettingsCard id="profile-account" title={t("groups.account")}>
					<AccountSection user={user} />
					<DangerZone user={user} />
				</SettingsCard>
			</div>
		</div>
	);
}
