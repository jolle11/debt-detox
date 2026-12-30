"use client";

import { useLocale, useTranslations } from "next-intl";
import type { RecordModel } from "pocketbase";
import PrivateAmount from "@/components/ui/PrivateAmount";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { useProfileUpdate } from "@/hooks/useProfileUpdate";
import { CURRENCIES } from "@/lib/currencies";
import {
	type AmountFormat,
	formatCurrency,
	NUMBER_FORMATS,
	type NumberFormat,
	resolveNumberLocale,
} from "@/lib/format";
import PrivacySection from "./PrivacySection";
import SettingRow from "./SettingRow";

interface PreferencesSectionProps {
	user: RecordModel;
	refreshUser: () => Promise<void>;
}

export default function PreferencesSection({
	user,
	refreshUser,
}: PreferencesSectionProps) {
	const t = useTranslations("profile");
	const locale = useLocale();
	const currency = user.currency || "EUR";
	const amountFormat = (user.amount_format || "automatic") as AmountFormat;
	const numberFormat = (user.number_format || "locale") as NumberFormat;

	const { loading, handleUpdate } = useProfileUpdate({
		user,
		refreshUser,
		errorMessage: t("updateError"),
	});

	return (
		<>
			<SettingRow label={t("currency")} htmlFor="profile-currency">
				<select
					id="profile-currency"
					className="select select-bordered select-sm w-44"
					value={currency}
					disabled={loading}
					onChange={(e) => handleUpdate({ currency: e.target.value })}
				>
					{CURRENCIES.map((curr) => (
						<option key={curr.code} value={curr.code}>
							{curr.name} ({curr.code})
						</option>
					))}
				</select>
			</SettingRow>
			<SettingRow label={t("numberFormat")}>
				<SegmentedControl
					label={t("numberFormat")}
					options={NUMBER_FORMATS.map((format) => ({
						id: format,
						label:
							format === "locale"
								? t("numberFormatShort")
								: t(`numberFormatOptions.${format}`),
					}))}
					value={numberFormat}
					disabled={loading}
					onChange={(format) => handleUpdate({ number_format: format })}
				/>
			</SettingRow>
			<SettingRow label={t("amountFormat")} htmlFor="profile-amount-format">
				<input
					id="profile-amount-format"
					type="checkbox"
					className="toggle toggle-sm"
					checked={amountFormat !== "no_decimals"}
					disabled={loading}
					onChange={(event) =>
						handleUpdate({
							amount_format: event.target.checked ? "automatic" : "no_decimals",
						})
					}
				/>
			</SettingRow>
			<PrivacySection />
			<SettingRow label={t("amountFormatPreview")}>
				<PrivateAmount>
					{formatCurrency(
						1234.56,
						currency,
						resolveNumberLocale(locale, numberFormat),
						amountFormat,
					)}
				</PrivateAmount>
			</SettingRow>
		</>
	);
}
