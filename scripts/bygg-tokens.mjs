// Lager src/lib/tokens/tokens.css fra src/lib/tokens/tokens.json.
// Kjør med: npm run tokens
//
// tokens.json er sannheten. Den har fire deler:
//   base   – råverdiene: fargeskalaer og mål (som fargestilene i Figma)
//   felles – det som er likt i mørkt og lyst tema (avstander, skrift, hjørner)
//   mork   – fargene i mørkt tema (standard)
//   lys    – de samme fargene i lyst tema
// Hvert token har «$value» og kan ha «$description», som i standardformatet for designtokens.
// {color.navy-900} betyr «bruk tokenet color.navy-900», og blir til var(--color-navy-900) i CSS.

import { readFileSync, writeFileSync } from 'node:fs';

const KILDE = 'src/lib/tokens/tokens.json';
const MAL = 'src/lib/tokens/tokens.css';

const tokens = JSON.parse(readFileSync(KILDE, 'utf8'));

// {color.navy-900} → var(--color-navy-900)
const tilCss = (verdi) => verdi.replace(/\{([a-z0-9-]+)\.([a-z0-9-]+)\}/g, 'var(--$1-$2)');

// Én del av tokens.json blir til linjer med CSS-variabler, gruppe for gruppe
function linjer(del) {
	const ut = [];
	for (const [gruppe, innhold] of Object.entries(tokens[del])) {
		ut.push(`\t/* ${gruppe} */`);
		for (const [navn, token] of Object.entries(innhold)) {
			const kommentar = token.$description ? ` /* ${token.$description} */` : '';
			ut.push(`\t--${gruppe}-${navn}: ${tilCss(token.$value)};${kommentar}`);
		}
	}
	return ut.join('\n');
}

const css = `/* ${tokens.$navn} ${tokens.$versjon}
   LAGET AUTOMATISK fra tokens.json. Ikke rediger denne filen:
   endre tokens.json og kjør «npm run tokens». */

/* Råverdier og det som er likt i begge temaene */
:root {
${linjer('base')}

${linjer('felles')}
}

/* Mørkt tema er standard, fordi verktøyet er mørkt */
:root {
\tcolor-scheme: dark;
${linjer('mork')}
}

/* Lyst tema: <html data-theme="light"> */
:root[data-theme='light'] {
\tcolor-scheme: light;
${linjer('lys')}
}
`;

writeFileSync(MAL, css);
const antall = ['base', 'felles', 'mork'].reduce(
	(sum, del) => sum + Object.values(tokens[del]).reduce((s, g) => s + Object.keys(g).length, 0),
	0
);
console.log(`✓ ${MAL}: ${antall} tokens fra ${KILDE}`);
