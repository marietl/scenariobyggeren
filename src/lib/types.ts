// Datamodellen for Scenariobyggeren, versjon 2.
// Bygd som en opplæringssamtale: kunden sier noe → den ansatte velger et svar → kunden reagerer.
// Tenk på typene som komponent-egenskaper i Figma: de bestemmer hvilke felt som finnes.

export type Kvalitet = 'bra' | 'ok' | 'darlig';

// Hvordan kunden har det i et steg. Faste valg, så verktøyet kan bruke det (for eksempel lyset i scenen).
export type Humor = 'rolig' | 'irritert' | 'sint' | 'fornoyd';

// Et svar den ansatte kan velge
export type Svar = {
	id: string;
	tekst: string;
	kvalitet: Kvalitet;
	tilbakemelding: string; // Hva den ansatte lærer av å velge dette svaret
	nesteSteg: string | null; // Hva kunden sier etterpå. null = samtalen slutter her.
};

// Ett steg i samtalen: kunden sier noe, og den ansatte har noen svar å velge mellom
export type Steg = {
	id: string;
	humor: Humor; // Endrer seg underveis: irritert i starten, fornøyd etter et godt svar
	tidsfrist: number | null; // Betenkningstid i sekunder. null = ingen tidsfrist.
	kundeSier: string;
	svar: Svar[];
};

// Silhuetten av kunden i forhåndsvisningen
export type KundeFigur = 'mann' | 'kvinne' | 'kort' | 'kroller' | 'langt';

// En publisert versjon: når den ble publisert, og innholdet slik det var da (som tekst)
export type Publisering = { tid: number; innhold: string };

// Hele scenarioet
export type Scenario = {
	id: string;
	tittel: string;
	kundeNavn: string;
	situasjon: string; // Fortelleren setter scenen før kunden sier noe
	forfatter?: string; // Hvem som laget samtalen. Tom = deg.
	opprettet: number; // Når samtalen ble laget (millisekunder siden 1970, som Date.now())
	kundeFigur?: KundeFigur; // Hvem som står i forhåndsvisningen. Tom = mann (som i eldre samtaler).
	// Den versjonen de ansatte ser. null = aldri publisert (utkast).
	// Mangler feltet helt, er samtalen lagret før publisering fantes.
	publisert?: Publisering | null;
	favoritt?: boolean; // Stjernemerket av deg. Ligger øverst i listen.
	brukt?: number; // Hvor mange ganger de ansatte har spilt samtalen. EKSEMPELDATA: i et ekte verktøy ville det komme fra statistikk over spillene.
	forsteSteg: string;
	steg: Steg[];
};
