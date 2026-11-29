# Scenariobyggeren

Et lite verktøy der man bygger en dialog for opplæring. Eksempel: en kunde som klager i butikken.
Det er en portefølje-case for Frontend Developer-stillingen hos Attensi (Attensi Creator).

Marie er designer. Hun lærer kode mens hun bygger dette.
Målet er at hun skal forstå og kunne forklare all koden selv i et intervju.

## Verktøy

- SvelteKit med Svelte 5 (runes: `$state`, `$derived`, `$effect`, `$props`)
- TypeScript
- Tailwind CSS v4
- Publiseres på Netlify

Ikke legg til andre biblioteker uten å spørre først. Hvert nytt bibliotek er noe Marie må kunne forklare.

## Læremodus – slik jobber du med Marie

1. **Ett lite steg om gangen.** Bygg én ting, og stopp. Ikke lag mange filer på en gang.
2. **Forklar på enkel norsk** etter hvert steg: hva du gjorde, og hvorfor. Korte setninger.
3. **Bruk Figma som sammenligning.** Marie kan Figma godt. Forklar kode ut fra det:
   - Komponent i Figma = komponent i Svelte (`.svelte`-fil)
   - Varianter og egenskaper = props (`$props()`)
   - Interaktive tilstander (hover, valgt, deaktivert) = `$state` og `{#if}`
   - Auto layout = flexbox og grid i Tailwind (`flex`, `gap-4`, `p-4`)
   - Variabler og tokens = tokens.json, som blir til CSS-variabler (`var(--color-text)`)
   - Prototype-koblinger = hendelser (`onclick`) og funksjoner
4. **Korte kommentarer i koden.** På norsk. Forklar hvorfor, ikke bare hva.
5. **Still 1–2 kontrollspørsmål** etter hver del. For eksempel: «Hvorfor ligger replikkene i en egen fil?» Vent på svar.
6. **Ved feil:** Vis feilmeldingen og be Marie gjette årsaken først. Forklar etterpå.
7. **Hold koden enkel.** Velg den løsningen som er lettest å forklare, ikke den smarteste.

## Hva verktøyet skal kunne

Må være med:
- Liste med replikker og valg til venstre
- Forhåndsvisning til høyre som viser det eleven ser, og oppdateres mens man skriver
- Valg som fører videre til ulike replikker (forgreining)
- Lagring i nettleseren (localStorage) med tydelig lagret-status
- God «tool feel»: små animasjoner, tydelige tilstander, kan brukes med tastatur

Én ekstra:
- Live oppdatering mellom to faner med BroadcastChannel (viser sanntid)

Ikke nå: dra og slipp, AI-knapp, innlogging, server.

## Plan

- **Dag 1:** Datamodell (typer i `src/lib/types.ts`) og replikk-kortet
- **Dag 2:** Listen og forhåndsvisningen, koblet til samme state
- **Dag 3:** Valg, forgreining og lagring
- **Dag 4:** Tool feel: animasjoner, tilstander, tastatur, fokus
- **Dag 5:** Fanesynk med BroadcastChannel
- **Dag 6:** Netlify, tilgjengelighetssjekk (WCAG), caseside
- **Dag 7:** Intervjuøving: Claude spiller teknisk intervjuer og spør om koden

Hver dag avsluttes med 15 minutter repetisjon: Claude forklarer hva som ble bygd, og stiller spørsmål.

## Designsystem

Scenariobyggeren har sitt eget designsystem: **Scenariobyggeren designsystem**.
Det startet som en kopi av mitt-designsystem, men lever nå sitt eget liv. Det vi trenger derfra, kopieres inn hit.
Skriv grunnen i _kursiv_ til slutt i hver regel.

### Hvor ting ligger
- `src/lib/tokens/tokens.json` – sannheten for alle farger, avstander, skrift og hjørner. Fire deler: `base` (råverdier), `felles` (likt i begge temaer), `mork` (standard) og `lys`. _Ett sted å endre, og formatet kan leses av Figma-verktøy._
- `src/lib/tokens/tokens.css` – lages fra tokens.json med `npm run tokens`. Rediger aldri denne. _Endringer her blir borte neste gang den bygges._
- `scripts/bygg-tokens.mjs` – skriptet som lager tokens.css.
- `src/lib/ui/` – komponentene: Button, Badge, TextField, Card, SegmentedControl, Menu, Icon, SaveStatus. _Gjenbrukes overalt i verktøyet._
- `src/lib/Forhandsvisning.svelte` – scenen med karakterene, humørene og animasjonene.
- `src/routes/stilguide/+page.svelte` – stilguiden på `/stilguide`: tokens, komponenter, karakterer, humør, mobil og tastatur. Den er dokumentasjon for den som bygger, og er derfor bare på norsk (ikke gjennom `t()`). _Da ser man hele systemet på ett sted._

### Husregler
- Bruk komponentene i `src/lib/ui` før du lager noe nytt. _Da ser alt likt ut, og en endring ett sted gjelder overalt._
- Alle farger, avstander, skrifter og hjørner kommer fra tokens (`var(--...)`). Aldri faste verdier som `#e2e8f0` eller `12px`. _Ellers virker ikke lyst og mørkt tema._
- Nytt token: legg det i tokens.json, kjør `npm run tokens`, og sjekk kontrasten i stilguiden i begge temaene. _Da følger hele verktøyet med, og ingen farge blir uleselig._
- Mangler en komponent: spør Marie først. Finnes den i mitt-designsystem (`src/components`), kan den kopieres og oversettes derfra. _Så systemet ikke fylles med nesten like varianter._
- All tekst i grensesnittet går gjennom `t('nøkkel')` fra `src/lib/i18n.svelte.ts`, på norsk og engelsk. Aldri skriv knappetekst eller etiketter rett i komponenten. _Da virker språkknappen overalt, og nye språk kan legges til ett sted._
- Alt skal følge WCAG 2.2 AA, også i lyst og mørkt tema. _Verktøyet skal kunne brukes av alle, også med tastatur og skjermleser._
- Verktøyet følger innstillingene på maskinen: redusert bevegelse og høy kontrast. Komponenter med bare glød eller skygge som kant får en synlig kant i høy kontrast. _Brukeren har allerede valgt det som passer for henne._

- Ny komponent, nytt token, ny karakter eller nytt humør: vis det i stilguiden, med alle tilstander og tilgjengelighet. _Ellers blir stilguiden gammel og ingen stoler på den._

### Designprinsipper
- **Tydelig før smart.** En forfatter uten teknisk bakgrunn skal forstå med en gang hva ting er. _Forfatterne er fagfolk, ikke utviklere._
- **Innholdet får plassen.** Dialogen står i sentrum, og verktøyet rundt er rolig. _Det er dialogen forfatteren jobber med._
- **Rask respons.** Alt som kan trykkes på, svarer med en gang: hover, trykk og fokus. Korte animasjoner med en grunn. _Det er dette som gir god «tool feel»._
- **Scenen kan leke, editoren er rolig.** Forhåndsvisningen kan ha mer spillfølelse enn editoren. _Den viser elevens verden._
- **Hvert humør har sin farge:** rolig blågrønn, irritert gul, sint rød, fornøyd grønn. Fargen står alltid sammen med ordet. Rolig er ikke blå, fordi blått betyr «trykk her». _Da ser man humøret med en gang, uten å lese._

### Gjør og ikke gjør
- **Gjør:** Vis kvaliteten på et svar med ord og farge sammen: Badge med `bra`, `ok` eller `darlig`. _Farge alene ser ikke alle. I den gamle Creator-editoren var det bare farge._
- **Gjør:** Gi alle felt en etikett. Bruk `hideLabel` når feltet forklarer seg selv. _Skjermlesere må vite hva feltet er._
- **Gjør:** Blått bare på det man kan trykke på: knapper, lenker og logoen. Etiketter, pynt, status og fokus er grå. Unntak: «her er du» (samtalen som er åpen i listen, og toppen av den samme samtalen) får en smal blå strek til venstre. _Da forstår man med en gang hva som er en knapp._
- **Gjør:** Én viktig (blå, fylt) knapp per skjerm. Unntak: forhåndsvisningen er spillerens egen skjerm, så «Fortsett» kan være viktig der. _Da ser man med en gang hva som er viktigst._
- **Gjør:** Vanlige ord i grensesnittet: «Lagret», «Start på nytt». _Ikke «Orphaned containers» eller fargekoder._
- **Gjør:** Vis feil først når man prøver å gå videre (publisere), under feltet som mangler. _Man skal ikke få feil mens man fortsatt skriver._
- **Gjør:** Feilbeskjeder står bare i nærheten av det som mangler, rett under feltet eller i steget det gjelder. Ikke merker, lister eller meldinger andre steder som gjentar den samme feilen. _Da ser man med en gang hvor feilen er, og hver feil står ett sted._
- **Gjør:** Tomt felt får «Fyll inn» og navnet på feltet, for eksempel «Fyll inn tilbakemelding.». _Kort og vanlig, så den leses på et øyeblikk._
- **Ikke:** Meldinger som forsvinner av seg selv. _Noen leser saktere._

## Kommandoer

- `npm install` – installer (første gang)
- `npm run dev` – start lokalt
- `npm run check` – sjekk typer og feil
