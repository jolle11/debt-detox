export interface LandingFeature {
	titleKey: string;
	descriptionKey: string;
}

const feature = (key: string): LandingFeature => ({
	titleKey: `features.${key}.title`,
	descriptionKey: `features.${key}.description`,
});

export const features: LandingFeature[] = [
	feature("monthlyPayments"),
	feature("extraPayments"),
	feature("sharedDebts"),
	feature("customDashboard"),
	feature("sortFilter"),
	feature("privacy"),
];

export const hero = {
	taglineKey: "hero.tagline",
	subtitleKey: "hero.subtitle",
	pointKeys: ["hero.points.free", "hero.points.noFees", "hero.points.private"],
};
