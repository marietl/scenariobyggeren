# Scenariobyggeren

Et verktøy for å lage samtaler til opplæring, for eksempel en kunde som klager i butikken.
Den som lager opplæringen, skriver hva kunden sier og hva den ansatte kan svare. Hvert svar fører videre til et nytt steg.
Forhåndsvisningen viser med en gang det de ansatte ser.

Prosjektet er inspirert av verktøy for spillbasert opplæring. Det er et konsept, laget som porteføljeprosjekt.
Jeg lagde koden i Svelte sammen med Claude.

*English: A tool for building branching training dialogues, such as an unhappy customer in a shop. A portfolio concept made with SvelteKit, Svelte 5 and TypeScript, with its own design system. Comments in the code are in Norwegian.*

## Hva verktøyet kan

- Skrive samtalen i et skjema, eller se og endre den som et kart (et tre)
- Forhåndsvisning på PC og mobil som oppdateres mens du skriver
- Fire humør på kunden (rolig, irritert, sint, fornøyd), med egne figurer og bevegelser
- Betenkningstid som starter når du trykker «Start»
- Lagres i nettleseren (localStorage), og «Lagret» vises ved feltet du skriver i
- Live oppdatering mellom faner (BroadcastChannel)
- Virker på PC, iPad og mobil, med verktøylinje nederst på mobil
- Norsk og engelsk, lyst og mørkt tema

## Designsystemet

Verktøyet har sitt eget designsystem. Stilguiden ligger på `/stilguide`.

- Alle farger, avstander og størrelser er tokens i `src/lib/tokens/tokens.json`. `tokens.css` lages fra den med `npm run tokens`.
- Komponentene ligger i `src/lib/ui`.
- WCAG 2.2 AA: kontrast, synlig fokus, tastatur og skjermleser. Med finger blir alt man trykker på minst 44 × 44 px.
- All bevegelse står stille med «redusert bevegelse». Animasjonene bruker bare `transform` og `opacity`.

## Teknologi

- SvelteKit med Svelte 5 (runes: `$state`, `$derived`, `$effect`, `$props`)
- TypeScript
- Tailwind CSS v4
- Ingen andre biblioteker i selve appen

## Kom i gang

```
npm install
npm run dev
```

Åpne adressen som vises i Terminal, for eksempel http://localhost:5173.

| Kommando | Hva den gjør |
|---|---|
| `npm run dev` | Starter verktøyet lokalt |
| `npm run check` | Sjekker typer og feil |
| `npm run tokens` | Lager `tokens.css` på nytt fra `tokens.json` |
| `npm run portefolje` | Bygger verktøyet som vanlige filer og legger dem i porteføljen min (trenger mappen `portfolio designsystem` ved siden av) |

## Mappene

- `src/routes/+page.svelte`: selve verktøyet
- `src/routes/stilguide`: designsystemet
- `src/lib`: komponentene, som stegkortet, kartet og forhåndsvisningen
- `src/lib/ui`: de små byggesteinene, som knapp, tekstfelt og meny
- `static/bilder`: figurene til kundene
