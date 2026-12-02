import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

export const SITE_NAME = "Debt Detox";
export const SITE_URL =
	process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
	"https://debtdetox.app";

type SupportedLocale = (typeof routing.locales)[number];

interface LocaleSeo {
	title: string;
	description: string;
	openGraphLocale: string;
	features: string[];
}

const localeSeo: Record<SupportedLocale, LocaleSeo> = {
	es: {
		title: "Controla deudas, préstamos y cuotas",
		description:
			"Gestiona deudas, préstamos y pagos mensuales en una app simple. Sigue tu progreso, controla fechas de cuotas y comparte vistas cuando lo necesites.",
		openGraphLocale: "es_ES",
		features: [
			"Seguimiento de deudas y préstamos",
			"Control de cuotas y fechas de pago",
			"Visualización del progreso de amortización",
			"Vistas compartidas con enlaces privados",
		],
	},
	en: {
		title: "Track debts, loans and monthly payments",
		description:
			"Manage debts, loans and monthly payments in one place. Track payoff progress, monitor due dates and share private debt views when needed.",
		openGraphLocale: "en_US",
		features: [
			"Debt and loan tracking",
			"Monthly payment monitoring",
			"Payoff progress visualization",
			"Private shared debt views",
		],
	},
	fr: {
		title: "Suivez vos dettes, prêts et mensualités",
		description:
			"Gérez vos dettes, prêts et paiements mensuels dans une seule application. Suivez votre progression, vos échéances et partagez des vues privées si besoin.",
		openGraphLocale: "fr_FR",
		features: [
			"Suivi des dettes et prêts",
			"Gestion des mensualités",
			"Visualisation de la progression",
			"Vues partagées privées",
		],
	},
	de: {
		title: "Verwalte Schulden, Kredite und Monatsraten",
		description:
			"Behalte Schulden, Kredite und monatliche Zahlungen im Blick. Verfolge Fortschritt, Fälligkeiten und teile private Ansichten bei Bedarf.",
		openGraphLocale: "de_DE",
		features: [
			"Schulden- und Kreditverwaltung",
			"Monatliche Raten im Blick",
			"Visualisierung des Tilgungsfortschritts",
			"Private Freigabelinks",
		],
	},
	pt: {
		title: "Controle dívidas, empréstimos e parcelas",
		description:
			"Gerencie dívidas, empréstimos e pagamentos mensais em um só lugar. Acompanhe seu progresso, datas de vencimento e compartilhe visualizações privadas.",
		openGraphLocale: "pt_PT",
		features: [
			"Controle de dívidas e empréstimos",
			"Acompanhamento de parcelas mensais",
			"Visualização do progresso",
			"Compartilhamento privado",
		],
	},
	nl: {
		title: "Beheer schulden, leningen en maandlasten",
		description:
			"Beheer schulden, leningen en maandelijkse betalingen in een overzichtelijke app. Volg aflossing, vervaldata en deel privéoverzichten wanneer nodig.",
		openGraphLocale: "nl_NL",
		features: [
			"Schulden en leningen beheren",
			"Maandelijkse betalingen volgen",
			"Aflosvoortgang visualiseren",
			"Privé gedeelde overzichten",
		],
	},
};

export const DEFAULT_OG_IMAGE = {
	url: "/og-image.png",
	width: 1200,
	height: 630,
	alt: `${SITE_NAME} overview`,
};

export const NO_INDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
	index: false,
	follow: false,
	nocache: true,
};

export function getLocaleSeo(locale: string): LocaleSeo {
	const fallbackLocale = routing.defaultLocale as SupportedLocale;
	return (
		localeSeo[(locale as SupportedLocale) || fallbackLocale] ||
		localeSeo[fallbackLocale]
	);
}

export function getLocalizedPath(locale: string, pathname = "/") {
	const normalizedPath =
		pathname === "/"
			? "/"
			: pathname.startsWith("/")
				? pathname
				: `/${pathname}`;

	if (locale === routing.defaultLocale) {
		return normalizedPath;
	}

	return normalizedPath === "/" ? `/${locale}` : `/${locale}${normalizedPath}`;
}

export function getLocalizedUrl(locale: string, pathname = "/") {
	return `${SITE_URL}${getLocalizedPath(locale, pathname)}`;
}

export function getLanguageAlternates(pathname = "/") {
	return {
		...Object.fromEntries(
			routing.locales.map((locale) => [
				locale,
				getLocalizedUrl(locale, pathname),
			]),
		),
		"x-default": getLocalizedUrl(routing.defaultLocale, pathname),
	};
}

export function getOpenGraphAlternateLocales(locale: string) {
	return routing.locales
		.filter((candidate) => candidate !== locale)
		.map((candidate) => getLocaleSeo(candidate).openGraphLocale);
}

interface SimulatorSeo {
	title: string;
	description: string;
	faqTitle: string;
	faq: { question: string; answer: string }[];
}

const simulatorSeo: Record<SupportedLocale, SimulatorSeo> = {
	es: {
		title: "Simulador de préstamos gratis: calcula cuota, TAE e intereses",
		description:
			"Simula y compara préstamos y financiaciones gratis. Calcula la cuota mensual, los intereses totales, la TAE y el coste real antes de firmar.",
		faqTitle: "Preguntas frecuentes",
		faq: [
			{
				question: "¿Qué diferencia hay entre TIN y TAE?",
				answer:
					"El TIN es el tipo de interés nominal que se aplica al capital. La TAE incluye además comisiones y la frecuencia de pago, por lo que refleja mejor el coste real y sirve para comparar ofertas entre sí.",
			},
			{
				question: "¿Cómo se calcula la cuota mensual de un préstamo?",
				answer:
					"Con el sistema francés la cuota es constante: depende del importe, el tipo de interés mensual y el número de cuotas. Al principio pagas más intereses y al final amortizas más capital.",
			},
			{
				question: "¿Cómo comparo dos ofertas de financiación?",
				answer:
					"Añade cada oferta como un escenario y compara cuota, intereses totales y coste final. La oferta con la cuota más baja no siempre es la más barata si el plazo es más largo.",
			},
			{
				question: "¿El simulador es gratuito?",
				answer:
					"Sí. Puedes usarlo sin registrarte. Si creas una cuenta gratuita puedes guardar la financiación y seguir sus pagos mes a mes.",
			},
		],
	},
	en: {
		title: "Free loan calculator: monthly payment, APR and total interest",
		description:
			"Simulate and compare loans and financing offers for free. Calculate the monthly payment, total interest, APR and real cost before you sign.",
		faqTitle: "Frequently asked questions",
		faq: [
			{
				question: "What is the difference between interest rate and APR?",
				answer:
					"The nominal interest rate applies to the borrowed amount. The APR also includes fees and payment frequency, so it reflects the real cost better and lets you compare offers.",
			},
			{
				question: "How is a monthly loan payment calculated?",
				answer:
					"With a standard amortizing loan the payment is fixed and depends on the amount, the monthly interest rate and the number of payments. Early payments are mostly interest; later ones repay more principal.",
			},
			{
				question: "How do I compare two financing offers?",
				answer:
					"Add each offer as a scenario and compare the payment, total interest and final cost. The lowest monthly payment is not always the cheapest if the term is longer.",
			},
			{
				question: "Is the calculator free?",
				answer:
					"Yes, and no sign-up is needed. With a free account you can save the loan and track its payments month by month.",
			},
		],
	},
	fr: {
		title: "Simulateur de prêt gratuit : mensualité, TAEG et intérêts",
		description:
			"Simulez et comparez gratuitement vos prêts et financements. Calculez la mensualité, les intérêts totaux, le TAEG et le coût réel avant de signer.",
		faqTitle: "Questions fréquentes",
		faq: [
			{
				question: "Quelle différence entre taux nominal et TAEG ?",
				answer:
					"Le taux nominal s'applique au capital emprunté. Le TAEG inclut aussi les frais et la fréquence des paiements : il reflète mieux le coût réel et permet de comparer les offres.",
			},
			{
				question: "Comment est calculée la mensualité d'un prêt ?",
				answer:
					"Pour un prêt amortissable classique, la mensualité est fixe et dépend du montant, du taux mensuel et du nombre d'échéances. Au début, vous payez surtout des intérêts.",
			},
			{
				question: "Comment comparer deux offres de financement ?",
				answer:
					"Ajoutez chaque offre comme scénario et comparez la mensualité, les intérêts totaux et le coût final. La mensualité la plus basse n'est pas toujours la moins chère.",
			},
			{
				question: "Le simulateur est-il gratuit ?",
				answer:
					"Oui, sans inscription. Avec un compte gratuit, vous pouvez enregistrer le prêt et suivre ses paiements mois par mois.",
			},
		],
	},
	de: {
		title: "Kostenloser Kreditrechner: Monatsrate, Effektivzins und Zinsen",
		description:
			"Kredite und Finanzierungen kostenlos simulieren und vergleichen. Berechne Monatsrate, Gesamtzinsen, Effektivzins und echte Kosten vor der Unterschrift.",
		faqTitle: "Häufige Fragen",
		faq: [
			{
				question: "Was ist der Unterschied zwischen Sollzins und Effektivzins?",
				answer:
					"Der Sollzins gilt für den geliehenen Betrag. Der Effektivzins berücksichtigt zusätzlich Gebühren und Zahlungsweise und eignet sich daher besser zum Vergleichen von Angeboten.",
			},
			{
				question: "Wie wird die Monatsrate eines Kredits berechnet?",
				answer:
					"Bei einem Annuitätenkredit ist die Rate konstant und hängt von Betrag, monatlichem Zinssatz und Anzahl der Raten ab. Anfangs zahlst du vor allem Zinsen.",
			},
			{
				question: "Wie vergleiche ich zwei Finanzierungsangebote?",
				answer:
					"Lege jedes Angebot als Szenario an und vergleiche Rate, Gesamtzinsen und Endkosten. Die niedrigste Rate ist bei längerer Laufzeit nicht immer die günstigste.",
			},
			{
				question: "Ist der Rechner kostenlos?",
				answer:
					"Ja, ganz ohne Registrierung. Mit einem kostenlosen Konto kannst du den Kredit speichern und die Zahlungen Monat für Monat verfolgen.",
			},
		],
	},
	pt: {
		title: "Simulador de crédito grátis: prestação, TAEG e juros",
		description:
			"Simule e compare créditos e financiamentos gratuitamente. Calcule a prestação mensal, os juros totais, a TAEG e o custo real antes de assinar.",
		faqTitle: "Perguntas frequentes",
		faq: [
			{
				question: "Qual a diferença entre TAN e TAEG?",
				answer:
					"A TAN é a taxa nominal aplicada ao capital. A TAEG inclui também comissões e a frequência de pagamento, refletindo melhor o custo real e permitindo comparar propostas.",
			},
			{
				question: "Como é calculada a prestação mensal de um crédito?",
				answer:
					"Num crédito com prestações constantes, o valor depende do montante, da taxa mensal e do número de prestações. No início paga sobretudo juros.",
			},
			{
				question: "Como comparo duas propostas de financiamento?",
				answer:
					"Adicione cada proposta como um cenário e compare prestação, juros totais e custo final. A prestação mais baixa nem sempre é a mais barata se o prazo for mais longo.",
			},
			{
				question: "O simulador é gratuito?",
				answer:
					"Sim, sem registo. Com uma conta gratuita pode guardar o crédito e acompanhar os pagamentos mês a mês.",
			},
		],
	},
	nl: {
		title: "Gratis leningcalculator: maandlast, JKP en totale rente",
		description:
			"Simuleer en vergelijk gratis leningen en financieringen. Bereken maandlast, totale rente, JKP en de echte kosten voordat je tekent.",
		faqTitle: "Veelgestelde vragen",
		faq: [
			{
				question: "Wat is het verschil tussen debetrente en JKP?",
				answer:
					"De debetrente geldt voor het geleende bedrag. Het JKP (jaarlijks kostenpercentage) omvat ook kosten en betaalfrequentie, en is daardoor beter om aanbiedingen te vergelijken.",
			},
			{
				question: "Hoe wordt de maandlast van een lening berekend?",
				answer:
					"Bij een annuïteitenlening is de maandlast vast en hangt af van het bedrag, de maandrente en het aantal termijnen. In het begin betaal je vooral rente.",
			},
			{
				question: "Hoe vergelijk ik twee financieringsaanbiedingen?",
				answer:
					"Voeg elk aanbod toe als scenario en vergelijk maandlast, totale rente en eindkosten. De laagste maandlast is bij een langere looptijd niet altijd de goedkoopste.",
			},
			{
				question: "Is de calculator gratis?",
				answer:
					"Ja, zonder registratie. Met een gratis account kun je de lening opslaan en de betalingen maand voor maand volgen.",
			},
		],
	},
};

export function getSimulatorSeo(locale: string): SimulatorSeo {
	return (
		simulatorSeo[locale as SupportedLocale] ||
		simulatorSeo[routing.defaultLocale as SupportedLocale]
	);
}
