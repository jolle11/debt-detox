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
	it: {
		title: "Gestisci debiti, prestiti e rate",
		description:
			"Gestisci debiti, prestiti e pagamenti mensili in un'unica app. Segui i progressi, controlla le scadenze e condividi viste private quando serve.",
		openGraphLocale: "it_IT",
		features: [
			"Monitoraggio di debiti e prestiti",
			"Controllo delle rate e delle scadenze",
			"Visualizzazione dell'avanzamento",
			"Viste condivise con link privati",
		],
	},
	ca: {
		title: "Controla deutes, préstecs i quotes",
		description:
			"Gestiona deutes, préstecs i pagaments mensuals en una app senzilla. Segueix el teu progrés, controla les dates de les quotes i comparteix vistes quan ho necessitis.",
		openGraphLocale: "ca_ES",
		features: [
			"Seguiment de deutes i préstecs",
			"Control de quotes i dates de pagament",
			"Visualització del progrés d'amortització",
			"Vistes compartides amb enllaços privats",
		],
	},
	gl: {
		title: "Controla débedas, préstamos e cotas",
		description:
			"Xestiona débedas, préstamos e pagamentos mensuais nunha app sinxela. Segue o teu progreso, controla as datas das cotas e comparte vistas cando o necesites.",
		openGraphLocale: "gl_ES",
		features: [
			"Seguimento de débedas e préstamos",
			"Control de cotas e datas de pagamento",
			"Visualización do progreso de amortización",
			"Vistas compartidas con ligazóns privadas",
		],
	},
	eu: {
		title: "Kontrolatu zorrak, maileguak eta kuotak",
		description:
			"Kudeatu zorrak, maileguak eta hileko ordainketak app erraz batean. Jarraitu zure aurrerapena, kontrolatu kuoten datak eta partekatu ikuspegiak behar duzunean.",
		openGraphLocale: "eu_ES",
		features: [
			"Zorren eta maileguen jarraipena",
			"Kuoten eta ordainketa-daten kontrola",
			"Amortizazioaren aurrerapenaren bistaratzea",
			"Esteka pribatuekin partekatutako ikuspegiak",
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
	it: {
		title: "Simulatore di prestiti gratuito: rata, TAEG e interessi",
		description:
			"Simula e confronta gratuitamente prestiti e finanziamenti. Calcola la rata mensile, gli interessi totali, il TAEG e il costo reale prima di firmare.",
		faqTitle: "Domande frequenti",
		faq: [
			{
				question: "Che differenza c'è tra TAN e TAEG?",
				answer:
					"Il TAN è il tasso nominale applicato al capitale. Il TAEG include anche spese e frequenza dei pagamenti, quindi riflette meglio il costo reale e serve a confrontare le offerte.",
			},
			{
				question: "Come si calcola la rata mensile di un prestito?",
				answer:
					"Con l'ammortamento alla francese la rata è costante e dipende da importo, tasso mensile e numero di rate. All'inizio paghi soprattutto interessi, alla fine più capitale.",
			},
			{
				question: "Come confronto due offerte di finanziamento?",
				answer:
					"Aggiungi ogni offerta come scenario e confronta rata, interessi totali e costo finale. La rata più bassa non è sempre la più conveniente se la durata è più lunga.",
			},
			{
				question: "Il simulatore è gratuito?",
				answer:
					"Sì, e non serve registrarsi. Con un account gratuito puoi salvare il finanziamento e seguire i pagamenti mese per mese.",
			},
		],
	},
	ca: {
		title: "Simulador de préstecs gratuït: calcula quota, TAE i interessos",
		description:
			"Simula i compara préstecs i finançaments gratis. Calcula la quota mensual, els interessos totals, la TAE i el cost real abans de signar.",
		faqTitle: "Preguntes freqüents",
		faq: [
			{
				question: "Quina diferència hi ha entre TIN i TAE?",
				answer:
					"El TIN és el tipus d'interès nominal que s'aplica al capital. La TAE inclou també comissions i la freqüència de pagament, per això reflecteix millor el cost real i serveix per comparar ofertes.",
			},
			{
				question: "Com es calcula la quota mensual d'un préstec?",
				answer:
					"Amb el sistema francès la quota és constant: depèn de l'import, el tipus d'interès mensual i el nombre de quotes. Al principi pagues més interessos i al final amortitzes més capital.",
			},
			{
				question: "Com comparo dues ofertes de finançament?",
				answer:
					"Afegeix cada oferta com un escenari i compara quota, interessos totals i cost final. L'oferta amb la quota més baixa no sempre és la més barata si el termini és més llarg.",
			},
			{
				question: "El simulador és gratuït?",
				answer:
					"Sí. Pots fer-lo servir sense registrar-te. Si crees un compte gratuït pots desar el finançament i seguir-ne els pagaments mes a mes.",
			},
		],
	},
	gl: {
		title: "Simulador de préstamos gratuíto: calcula cota, TAE e xuros",
		description:
			"Simula e compara préstamos e financiamentos de balde. Calcula a cota mensual, os xuros totais, a TAE e o custo real antes de asinar.",
		faqTitle: "Preguntas frecuentes",
		faq: [
			{
				question: "Que diferenza hai entre TIN e TAE?",
				answer:
					"O TIN é o tipo de xuro nominal que se aplica ao capital. A TAE inclúe ademais comisións e a frecuencia de pagamento, polo que reflicte mellor o custo real e serve para comparar ofertas.",
			},
			{
				question: "Como se calcula a cota mensual dun préstamo?",
				answer:
					"Co sistema francés a cota é constante: depende do importe, do tipo de xuro mensual e do número de cotas. Ao principio pagas máis xuros e ao final amortizas máis capital.",
			},
			{
				question: "Como comparo dúas ofertas de financiamento?",
				answer:
					"Engade cada oferta como un escenario e compara cota, xuros totais e custo final. A oferta coa cota máis baixa non sempre é a máis barata se o prazo é máis longo.",
			},
			{
				question: "O simulador é gratuíto?",
				answer:
					"Si. Podes usalo sen rexistrarte. Se creas unha conta gratuíta podes gardar o financiamento e seguir os seus pagamentos mes a mes.",
			},
		],
	},
	eu: {
		title: "Mailegu-simulagailu doakoa: kalkulatu kuota, TAE eta interesak",
		description:
			"Simulatu eta alderatu maileguak eta finantziazioak doan. Kalkulatu hileko kuota, interes osoak, TAE eta benetako kostua sinatu aurretik.",
		faqTitle: "Ohiko galderak",
		faq: [
			{
				question: "Zer desberdintasun dago TIN eta TAEren artean?",
				answer:
					"TIN kapitalari aplikatzen zaion interes-tasa nominala da. TAEk komisioak eta ordainketa-maiztasuna ere hartzen ditu kontuan; horregatik benetako kostua hobeto islatzen du eta eskaintzak alderatzeko balio du.",
			},
			{
				question: "Nola kalkulatzen da mailegu baten hileko kuota?",
				answer:
					"Sistema frantsesarekin kuota konstantea da: zenbatekoaren, hileko interes-tasaren eta kuota kopuruaren araberakoa da. Hasieran interes gehiago ordaintzen duzu eta amaieran kapital gehiago amortizatzen duzu.",
			},
			{
				question: "Nola alderatu bi finantziazio-eskaintza?",
				answer:
					"Gehitu eskaintza bakoitza agertoki gisa eta alderatu kuota, interes osoak eta azken kostua. Kuota baxuena duen eskaintza ez da beti merkeena, epea luzeagoa bada.",
			},
			{
				question: "Simulagailua doakoa da?",
				answer:
					"Bai. Erregistratu gabe erabil dezakezu. Doako kontu bat sortzen baduzu, finantziazioa gorde eta haren ordainketak hilez hil jarraitu ditzakezu.",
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
