import {
	CalendarCheckIcon,
	HandshakeIcon,
	type Icon,
	LightningIcon,
	LockSimpleIcon,
	MagnifyingGlassIcon,
	SquaresFourIcon,
} from "@phosphor-icons/react";

export interface LandingFeature {
	icon: Icon;
	titleKey: string;
	descriptionKey: string;
}

export interface LandingDetail {
	icon: Icon;
	titleKey: string;
	descriptionKey: string;
}

export interface LandingSection {
	id: string;
	titleKey: string;
	subtitleKey: string;
}

export const heroFeatures: LandingFeature[] = [
	{
		icon: SquaresFourIcon,
		titleKey: "features.customDashboard.title",
		descriptionKey: "features.customDashboard.description",
	},
	{
		icon: HandshakeIcon,
		titleKey: "features.sharedDebts.title",
		descriptionKey: "features.sharedDebts.description",
	},
	{
		icon: LightningIcon,
		titleKey: "features.extraPayments.title",
		descriptionKey: "features.extraPayments.description",
	},
];

export const detailsFeatures: LandingDetail[] = [
	{
		icon: MagnifyingGlassIcon,
		titleKey: "details.sortFilter.title",
		descriptionKey: "details.sortFilter.description",
	},
	{
		icon: CalendarCheckIcon,
		titleKey: "details.monthlyPayments.title",
		descriptionKey: "details.monthlyPayments.description",
	},
	{
		icon: LockSimpleIcon,
		titleKey: "details.privacy.title",
		descriptionKey: "details.privacy.description",
	},
];

export const landingSections: LandingSection[] = [
	{
		id: "details",
		titleKey: "details.title",
		subtitleKey: "details.subtitle",
	},
	{
		id: "demo",
		titleKey: "demo.title",
		subtitleKey: "demo.subtitle",
	},
	{
		id: "cta",
		titleKey: "cta.title",
		subtitleKey: "cta.subtitle",
	},
];

export const hero = {
	taglineKey: "hero.tagline",
	subtitleKey: "hero.subtitle",
	featuresKey: "hero.features",
};
