// Små hjelpere for scenarioet. Holdes utenfor komponentene, så de kan brukes overalt.
import type { Humor, KundeFigur, Kvalitet, Scenario, Steg, Svar } from '#lib/types.ts';
import { oversettTekst } from '#lib/eksempelOversettelse.ts';

// Kort, tilfeldig id, for eksempel «a3f9c2d1»
export function lagId(): string {
	return crypto.randomUUID().slice(0, 8);
}

export function nyttSvar(kvalitet: Kvalitet = 'ok'): Svar {
	return { id: lagId(), tekst: '', kvalitet, tilbakemelding: '', nesteSteg: null };
}

export function nyttSteg(): Steg {
	return { id: lagId(), humor: 'rolig', tidsfrist: null, kundeSier: '', svar: [] };
}

// Poeng følger kvaliteten. Ett sted å endre, i stedet for et eget felt på hvert svar.
export const poengFor: Record<Kvalitet, number> = { bra: 10, ok: 5, darlig: 0 };

// Slett et steg. Svar som pekte hit, slutter nå samtalen i stedet.
export function fjernSteg(scenario: Scenario, stegId: string) {
	for (const s of scenario.steg) for (const svar of s.svar) if (svar.nesteSteg === stegId) svar.nesteSteg = null;
	scenario.steg = scenario.steg.filter((s) => s.id !== stegId);
}

// En samtale der ingenting er skrevet ennå. Slike forsvinner når du går til en annen samtale.
export function erTom(s: Scenario): boolean {
	return (
		!s.tittel.trim() &&
		!s.kundeNavn.trim() &&
		!s.situasjon.trim() &&
		s.steg.every((st) => !st.kundeSier.trim() && st.svar.every((sv) => !sv.tekst.trim() && !sv.tilbakemelding.trim()))
	);
}

// ─── Sjekk før bruk ───
// Finner det som mangler før samtalen er klar for de ansatte.
// Hvert funn peker til stedet det gjelder, så forfatteren kan gå rett dit.
export type Funn =
	| { kode: 'utenNavn' | 'utenKunde' | 'ingenSvarStart' }
	| { kode: 'tomtSteg' | 'ingenBra' | 'ikkeKoblet'; stegId: string; steg: number }
	| { kode: 'svarUtenTekst' | 'svarUtenTilbakemelding'; stegId: string; svarId: string; steg: number; svar: number };

export function sjekk(s: Scenario): Funn[] {
	const funn: Funn[] = [];
	if (!s.tittel.trim()) funn.push({ kode: 'utenNavn' });
	if (!s.kundeNavn.trim()) funn.push({ kode: 'utenKunde' });

	const forste = s.steg.find((st) => st.id === s.forsteSteg);
	if (forste && forste.svar.length === 0) funn.push({ kode: 'ingenSvarStart' });

	// Hvilke steg kan man nå fra starten?
	const naas = new Set<string>();
	const ko = [s.forsteSteg];
	while (ko.length) {
		const id = ko.pop()!;
		if (naas.has(id)) continue;
		naas.add(id);
		for (const sv of s.steg.find((st) => st.id === id)?.svar ?? []) if (sv.nesteSteg) ko.push(sv.nesteSteg);
	}

	s.steg.forEach((st, i) => {
		const steg = i + 1;
		if (!naas.has(st.id)) funn.push({ kode: 'ikkeKoblet', stegId: st.id, steg });
		if (!st.kundeSier.trim()) funn.push({ kode: 'tomtSteg', stegId: st.id, steg });
		if (st.svar.length > 0 && !st.svar.some((sv) => sv.kvalitet === 'bra'))
			funn.push({ kode: 'ingenBra', stegId: st.id, steg });
		st.svar.forEach((sv, j) => {
			const svar = j + 1;
			if (!sv.tekst.trim()) funn.push({ kode: 'svarUtenTekst', stegId: st.id, svarId: sv.id, steg, svar });
			if (!sv.tilbakemelding.trim())
				funn.push({ kode: 'svarUtenTilbakemelding', stegId: st.id, svarId: sv.id, steg, svar });
		});
	});
	return funn;
}

// ─── Publisering ───
// Det de ansatte ser, er den publiserte versjonen. Du kan endre i fred, og publisere når du er fornøyd.

// Innholdet som teller: det de ansatte møter. Ikke favoritt, dato eller antall ganger brukt.
// Eksempeltekst gjøres om til norsk først, så et språkbytte ikke ser ut som en endring.
export function innholdAv(s: Scenario): string {
	return JSON.stringify(
		{
			tittel: s.tittel,
			kundeNavn: s.kundeNavn,
			kundeFigur: s.kundeFigur ?? 'mann',
			situasjon: s.situasjon,
			forsteSteg: s.forsteSteg,
			steg: s.steg
		},
		tilNorsk
	);
}

// Gjør eksempeltekst om til én fast norsk form, så språket ikke teller som en endring.
// Først til engelsk og så tilbake: da blir også norsk tekst med små forskjeller (et punktum mindre) lik.
const tilNorsk = (_nokkel: string, verdi: unknown) =>
	typeof verdi === 'string' ? oversettTekst(oversettTekst(verdi, 'en'), 'no') : verdi;

// Utkast: aldri publisert. Publisert: de ansatte ser det samme som deg. Endret: du har endret noe etterpå.
export type Status = 'utkast' | 'publisert' | 'endret';

export function statusFor(s: Scenario): Status {
	if (!s.publisert) return 'utkast';
	// Den lagrede versjonen kjøres gjennom samme oversettelse, så de sammenlignes på like vilkår
	const publisert = JSON.stringify(JSON.parse(s.publisert.innhold), tilNorsk);
	return innholdAv(s) === publisert ? 'publisert' : 'endret';
}

export function publiser(s: Scenario) {
	s.publisert = { tid: Date.now(), innhold: innholdAv(s) };
}

// ─── Eksempler ───
// Ferdige samtaler som ser ut som andre forfattere har laget dem.
// Brukes både i listen og av «Generer et eksempel».

type Reaksjon = { humor: Humor; sier: string };
type EksSvar = { tekst: string; kvalitet: Kvalitet; tilbakemelding: string; reaksjon: Reaksjon };

// Bygger en samtale med ett startsteg, tre svar og en reaksjon fra kunden etter hvert svar
const DAG = 24 * 60 * 60 * 1000;

// Hvor mange dager siden «andre» laget eksemplene, så listen får flere uker
const eksempelAlder: Record<string, number> = {
	'Retur uten kvittering': 2,
	'Lang kø i kassa': 8,
	'Allergi på menyen': 10,
	'Bråkete hotellrom': 17,
	'Bensinpumpen virker ikke': 30
};

// EKSEMPELDATA: hvor mange ganger de ansatte har brukt eksemplene.
// Oppdiktet, for å vise sorteringen. I et ekte verktøy ville tallene komme fra statistikk over spillene.
const eksempelBruk: Record<string, number> = {
	'Retur uten kvittering': 124,
	'Lang kø i kassa': 86,
	'Allergi på menyen': 0,
	'Bråkete hotellrom': 41,
	'Bensinpumpen virker ikke': 203
};

function lagEksempel(e: {
	tittel: string;
	kunde: string;
	figur: KundeFigur; // hvem som står i forhåndsvisningen
	situasjon: string;
	forfatter: string;
	humor: Humor;
	tid: number | null;
	sier: string;
	svar: EksSvar[];
}): Scenario {
	const forste: Steg = { id: lagId(), humor: e.humor, tidsfrist: e.tid, kundeSier: e.sier, svar: [] };
	const reaksjoner: Steg[] = [];
	for (const sv of e.svar) {
		const r: Steg = { id: lagId(), humor: sv.reaksjon.humor, tidsfrist: null, kundeSier: sv.reaksjon.sier, svar: [] };
		reaksjoner.push(r);
		forste.svar.push({ id: lagId(), tekst: sv.tekst, kvalitet: sv.kvalitet, tilbakemelding: sv.tilbakemelding, nesteSteg: r.id });
	}
	const samtale: Scenario = {
		id: lagId(),
		tittel: e.tittel,
		kundeNavn: e.kunde,
		kundeFigur: e.figur,
		situasjon: e.situasjon,
		forfatter: e.forfatter,
		opprettet: Date.now() - (eksempelAlder[e.tittel] ?? 0) * DAG,
		brukt: eksempelBruk[e.tittel] ?? 0,
		forsteSteg: forste.id,
		steg: [forste, ...reaksjoner],
		publisert: null
	};
	// Eksempler som er ferdige, er publisert av den som laget dem. Allergi-samtalen er et utkast.
	if (sjekk(samtale).length === 0) publiser(samtale);
	return samtale;
}

// Lages som funksjon, så hver bruk får nye id-er
export function lagEksempler(): Scenario[] {
	return [
		lagEksempel({
			tittel: 'Retur uten kvittering',
			kunde: 'Mari',
			figur: 'kroller',
			forfatter: 'Kari Lunde',
			situasjon: 'Mari kommer til kassa i klesbutikken med en genser i en pose.',
			humor: 'irritert',
			tid: 15,
			sier: 'Jeg vil levere tilbake denne genseren, men jeg finner ikke kvitteringen.',
			svar: [
				{
					tekst: 'Det ordner vi. Betalte du med kort? Da kan jeg finne kjøpet for deg.',
					kvalitet: 'bra',
					tilbakemelding: 'Du fant en løsning i stedet for å stoppe ved regelen.',
					reaksjon: { humor: 'fornoyd', sier: 'Ja, med bankkort. Så bra!' }
				},
				{
					tekst: 'Uten kvittering kan jeg bare gi deg en tilgodelapp.',
					kvalitet: 'ok',
					tilbakemelding: 'Riktig regel, men sjekk først om kjøpet kan finnes på kortet.',
					reaksjon: { humor: 'irritert', sier: 'En tilgodelapp? Jeg ville helst ha pengene tilbake.' }
				},
				{
					tekst: 'Ingen kvittering, ingen retur.',
					kvalitet: 'darlig',
					tilbakemelding: 'Kort og avvisende. Kunden føler seg mistenkt.',
					reaksjon: { humor: 'sint', sier: 'Da handler jeg ikke her igjen.' }
				}
			]
		}),
		lagEksempel({
			tittel: 'Lang kø i kassa',
			kunde: 'Per',
			figur: 'mann',
			forfatter: 'Martin Berg',
			situasjon: 'Det er fredag ettermiddag, og bare én kasse er åpen. Per står fremst i køen.',
			humor: 'sint',
			tid: 10,
			sier: 'Jeg har stått her i ti minutter! Hvorfor er det bare én kasse åpen?',
			svar: [
				{
					tekst: 'Beklager ventetiden. Jeg ringer på en kollega som åpner en kasse til nå.',
					kvalitet: 'bra',
					tilbakemelding: 'Du beklaget og gjorde noe med problemet med en gang.',
					reaksjon: { humor: 'rolig', sier: 'Greit, takk. Det setter jeg pris på.' }
				},
				{
					tekst: 'Det er veldig travelt i dag, beklager.',
					kvalitet: 'ok',
					tilbakemelding: 'Høflig, men kunden får ingen løsning.',
					reaksjon: { humor: 'irritert', sier: 'Ja, det ser jeg. Det hjelper ikke meg.' }
				},
				{
					tekst: 'Det er ikke min feil at vi er for få på jobb.',
					kvalitet: 'darlig',
					tilbakemelding: 'Du skyver ansvaret bort. Kunden blir mer sint.',
					reaksjon: { humor: 'sint', sier: 'Så hvem sin feil er det da?' }
				}
			]
		}),
		lagEksempel({
			tittel: 'Allergi på menyen',
			kunde: 'Sara',
			figur: 'kort',
			forfatter: 'Amina Hussein',
			situasjon: 'Sara bestiller lunsj i kafeen og peker på en salat i disken.',
			humor: 'rolig',
			tid: null,
			sier: 'Inneholder denne salaten nøtter? Jeg er allergisk.',
			svar: [
				{
					tekst: 'Jeg sjekker allergenlisten sammen med deg med en gang.',
					kvalitet: 'bra',
					tilbakemelding: 'Du gjettet ikke. Ved allergi skal du alltid sjekke.',
					reaksjon: { humor: 'fornoyd', sier: 'Takk, det var fint at du sjekket.' }
				},
				{
					tekst: 'Jeg tror ikke det, men jeg kan spørre kokken.',
					kvalitet: 'ok',
					tilbakemelding: 'Bra at du vil spørre, men start ikke med å gjette.',
					reaksjon: { humor: 'rolig', sier: 'Ja, spør gjerne. Jeg vil være helt sikker.' }
				},
				{
					tekst: 'Det står ikke noe om det, så det går sikkert fint.',
					kvalitet: 'darlig',
					tilbakemelding: '',
					reaksjon: { humor: 'irritert', sier: 'Sikkert? Det holder ikke når jeg er allergisk.' }
				}
			]
		}),
		lagEksempel({
			tittel: 'Bråkete hotellrom',
			kunde: 'Tor',
			figur: 'mann',
			forfatter: 'Ole Hansen',
			situasjon: 'Tor kommer til resepsjonen tidlig om morgenen. Han ser trøtt ut.',
			humor: 'sint',
			tid: 15,
			sier: 'Rommet mitt er bråkete, og jeg fikk ikke sove. Jeg vil snakke med sjefen.',
			svar: [
				{
					tekst: 'Det er leit at du ikke fikk sove. Jeg kan flytte deg til et stille rom nå, og jeg sier fra til lederen min.',
					kvalitet: 'bra',
					tilbakemelding: 'Du viste forståelse, ga en løsning og tok klagen videre.',
					reaksjon: { humor: 'rolig', sier: 'Et stille rom høres bra ut. Takk.' }
				},
				{
					tekst: 'Sjefen er ikke her før klokka ti.',
					kvalitet: 'ok',
					tilbakemelding: 'Sant, men du kan løse mye selv før sjefen kommer.',
					reaksjon: { humor: 'irritert', sier: 'Så jeg må bare vente?' }
				},
				{
					tekst: 'Det er en by, det blir litt støy.',
					kvalitet: 'darlig',
					tilbakemelding: 'Du avfeide klagen. Gjesten føler seg ikke hørt.',
					reaksjon: { humor: 'sint', sier: 'Jeg betalte for en god natts søvn!' }
				}
			]
		}),
		lagEksempel({
			tittel: 'Bensinpumpen virker ikke',
			kunde: 'Lise',
			figur: 'kvinne',
			forfatter: 'Kari Lunde',
			situasjon: 'Lise kommer inn på bensinstasjonen. Bilen står ved pumpe 4.',
			humor: 'irritert',
			tid: 10,
			sier: 'Pumpe fire tar ikke kortet mitt. Jeg har dårlig tid!',
			svar: [
				{
					tekst: 'Beklager! Du kan fylle på pumpe fire nå, så betaler du her inne.',
					kvalitet: 'bra',
					tilbakemelding: 'Rask løsning som sparer kunden for tid.',
					reaksjon: { humor: 'fornoyd', sier: 'Perfekt, da gjør jeg det.' }
				},
				{
					tekst: 'Prøv pumpe to, den pleier å virke.',
					kvalitet: 'ok',
					tilbakemelding: 'Hjelpsomt, men kunden må flytte bilen.',
					reaksjon: { humor: 'irritert', sier: 'Da må jeg flytte bilen. Greit.' }
				},
				{
					tekst: 'Den har vært ødelagt hele uka.',
					kvalitet: 'darlig',
					tilbakemelding: 'Ingen beklagelse og ingen løsning.',
					reaksjon: { humor: 'sint', sier: 'Hvorfor står det ikke et skilt der, da?' }
				}
			]
		})
	];
}

// ─── Lag en samtale fra et eksempel ───
// Eksemplene er skrevet på forhånd. I et ferdig produkt kan «Lag med KI» bytte finnEksempel ut med et kall til Claude.

// Gjør et eksempel til din egen samtale: ingen forfatter, ikke brukt og ikke publisert ennå
function somDin(eksempel: Scenario): Scenario {
	delete eksempel.forfatter;
	eksempel.brukt = 0;
	eksempel.publisert = null;
	return eksempel;
}

// Titlene i samtalebanken, i samme rekkefølge som eksemplene
export const eksempelTitler = (): string[] => lagEksempler().map((e) => e.tittel);

// Det som vises på kortene i samtalebanken: tittel, situasjon, kunde og humøret samtalen starter med
export const eksempelKort = () =>
	lagEksempler().map((e) => ({
		tittel: e.tittel,
		situasjon: e.situasjon,
		kunde: e.kundeNavn,
		humor: e.steg.find((s) => s.id === e.forsteSteg)?.humor ?? 'rolig'
	}));

// «Fra samtalebanken»: hent eksemplet med denne tittelen
export function eksempelFor(tittel: string): Scenario {
	const alle = lagEksempler();
	return somDin(alle.find((e) => e.tittel === tittel) ?? alle[0]);
}

// «Lag med KI» (demo): finn eksemplet som passer best til det du skrev.
// Teller hvor mange ord fra beskrivelsen som finnes i tittelen, situasjonen og replikkene.
// Ord på under fire bokstaver («en», «som», «vil») teller ikke, de finnes i alt.
export function finnEksempel(beskrivelse: string): Scenario {
	const ord = (tekst: string) => tekst.toLowerCase().match(/[a-zæøå]{4,}/g) ?? [];
	const sokeord = ord(beskrivelse);
	let best: Scenario | null = null;
	let bestPoeng = 0;
	for (const e of lagEksempler()) {
		const innhold = [e.tittel, e.situasjon, ...e.steg.flatMap((s) => [s.kundeSier, ...s.svar.map((v) => v.tekst)])].join(' ');
		const tekst = ord(innhold).join(' ');
		// Et ord teller også om det bare starter likt («kaffe» treffer «kaffen»)
		const poeng = sokeord.filter((o) => tekst.includes(o.slice(0, 5))).length;
		if (poeng > bestPoeng) {
			best = e;
			bestPoeng = poeng;
		}
	}
	if (!best) {
		const alle = lagEksempler();
		best = alle[Math.floor(Math.random() * alle.length)]; // ingen treff: et tilfeldig eksempel
	}
	return somDin(best);
}

// Brukes ikke lenger av verktøyet, men beholdt for eldre kode: et tilfeldig eksempel du ikke har fra før
export function genererEksempel(eksisterendeTitler: string[]): Scenario {
	const alle = lagEksempler();
	const nye = alle.filter((e) => !eksisterendeTitler.includes(e.tittel));
	const utvalg = nye.length ? nye : alle;
	return somDin(utvalg[Math.floor(Math.random() * utvalg.length)]);
}

// ─── Uker ───
// Ukenummer etter samme regel som i norske kalendere (ISO 8601: uken starter mandag).
export function ukeFor(tid: number): { aar: number; uke: number } {
	const d = new Date(tid);
	const dato = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
	const ukedag = dato.getUTCDay() || 7; // søndag = 7
	dato.setUTCDate(dato.getUTCDate() + 4 - ukedag); // torsdag i samme uke bestemmer året
	const aar = dato.getUTCFullYear();
	const uke = Math.ceil(((dato.getTime() - Date.UTC(aar, 0, 1)) / DAG + 1) / 7);
	return { aar, uke };
}

const KVINNELIGE_EKSEMPLER = ['Mari', 'Sara', 'Lise', 'Johanna'];

// Data lagret før humør fantes, mangler feltet. Gi dem «rolig», så ingenting knekker.
export function fyllInnManglende(scenario: Scenario): Scenario {
	// Samtaler fra før vi lagret datoen: eksemplene får sin alder, andre får «nå»
	scenario.opprettet ??= Date.now() - (scenario.forfatter ? (eksempelAlder[scenario.tittel] ?? 0) * DAG : 0);
	scenario.brukt ??= scenario.forfatter ? (eksempelBruk[scenario.tittel] ?? 0) : 0;
	// Eksempler lagret før kunden kunne være kvinne: gi de kvinnelige kundene riktig figur
	if (!scenario.kundeFigur && KVINNELIGE_EKSEMPLER.includes(scenario.kundeNavn)) scenario.kundeFigur = 'kvinne';
	for (const steg of scenario.steg) {
		steg.humor ??= 'rolig';
		steg.tidsfrist ??= null;
	}
	// Til slutt, når alt annet er fylt inn: samtaler lagret før publisering fantes.
	// Det som var «Klar», regnes som publisert.
	if (scenario.publisert === undefined) {
		scenario.publisert = null;
		if (sjekk(scenario).length === 0) publiser(scenario);
	}
	return scenario;
}

// Eksempelet som vises første gang
export const eksempelScenario: Scenario = {
	id: 's1',
	tittel: 'Kaffen er for kald',
	kundeNavn: 'Johanna',
	kundeFigur: 'langt',
	situasjon: 'Johanna har nettopp fått kaffen sin, men kommer raskt tilbake til disken.',
	forsteSteg: 'k1',
	opprettet: Date.now(),
	steg: [
		{
			id: 'k1',
			humor: 'irritert',
			tidsfrist: 15,
			kundeSier: 'Unnskyld, denne kaffen er iskald! Den kan jeg ikke drikke.',
			svar: [
				{
					id: 'a1',
					tekst: 'Så leit! Skal jeg lage en ny til deg med en gang?',
					kvalitet: 'bra',
					tilbakemelding: 'Du tok kunden på alvor og tilbød en løsning med en gang.',
					nesteSteg: 'k2'
				},
				{
					id: 'a2',
					tekst: 'Jeg kan varme den opp i mikroen.',
					kvalitet: 'ok',
					tilbakemelding: 'Vennlig, men en oppvarmet kaffe føles som en nødløsning.',
					nesteSteg: 'k3'
				},
				{
					id: 'a3',
					tekst: 'Den skal være sånn. Vi serverer den kald.',
					kvalitet: 'darlig',
					tilbakemelding: 'Du avviste kunden. Hun føler seg ikke hørt.',
					nesteSteg: 'k4'
				}
			]
		},
		{ id: 'k2', humor: 'fornoyd', tidsfrist: null, kundeSier: 'Ja takk, det hadde vært fint!', svar: [] },
		{ id: 'k3', humor: 'irritert', tidsfrist: null, kundeSier: 'Varme den opp? Nei takk, jeg vil heller ha pengene tilbake.', svar: [] },
		{ id: 'k4', humor: 'sint', tidsfrist: null, kundeSier: 'Er dette en spøk? Jeg vil ha pengene tilbake!', svar: [] }
	]
};
