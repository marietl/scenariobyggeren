<!--
	STILGUIDE – designsystemet til Scenariobyggeren på én side.
	Viser tokens (farger, typografi, avstander, hjørner) og alle komponentene i src/lib/ui,
	i alle varianter og tilstander, med en del om tilgjengelighet for hver.
	Bytt mellom mørkt og lyst tema øverst. Kontrasten regnes ut på nytt for temaet som vises.
	Siden er dokumentasjon for den som bygger, og er derfor bare på norsk (ikke gjennom t()).
	Adresse: /stilguide
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Button from '#lib/ui/Button.svelte';
	import Badge from '#lib/ui/Badge.svelte';
	import Card from '#lib/ui/Card.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Menu from '#lib/ui/Menu.svelte';
	import Icon, { alleIkoner } from '#lib/ui/Icon.svelte';
	import SaveStatus from '#lib/ui/SaveStatus.svelte';
	import Logo from '#lib/ui/Logo.svelte';
	import Forhandsvisning from '#lib/Forhandsvisning.svelte';
	import StegKort from '#lib/StegKort.svelte';
	import { sjekk, statusFor, publiser, nyttSteg, fjernSteg, type Funn } from '#lib/scenario.ts';
	import type { Humor, KundeFigur, Scenario, Steg, Svar } from '#lib/types.ts';
	// Tokens rett fra kilden, så stilguiden alltid viser det som faktisk finnes
	import tokens from '#lib/tokens/tokens.json';

	// ─── Tema ───
	// Samme lagring som i verktøyet, så valget følger med begge veier.
	const TEMA_NOKKEL = 'scenariobyggeren-tema';
	let tema = $state<'mork' | 'lys'>('mork');

	function settTema(nytt: 'mork' | 'lys') {
		tema = nytt;
		if (nytt === 'lys') document.documentElement.setAttribute('data-theme', 'light');
		else document.documentElement.removeAttribute('data-theme');
		localStorage.setItem(TEMA_NOKKEL, nytt);
	}

	// ─── Råfargene fra tokens.json ───
	// Gruppert etter fargefamilie: navy-50, navy-100 … blir til raden «navy».
	const rafarger = Object.keys(tokens.base.color).reduce<Record<string, string[]>>((ut, navn) => {
		const familie = navn.replace(/-\d+$/, '');
		(ut[familie] ??= []).push(navn);
		return ut;
	}, {});
	const antall = (del: Record<string, Record<string, unknown>>) =>
		Object.values(del).reduce((sum, gruppe) => sum + Object.keys(gruppe).length, 0);

	// ─── Farger ───
	// Gruppert etter hva de brukes til. «tekst» er fargen som står oppå, så kontrasten kan måles.
	type Farge = { token: string; bruk: string; tekst?: string; krav?: number };
	const fargegrupper: { navn: string; farger: Farge[] }[] = [
		{
			navn: 'Flater',
			farger: [
				{ token: '--color-background', bruk: 'Bakgrunnen i hele verktøyet', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-surface', bruk: 'Kort og paneler', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-surface-muted', bruk: 'Hover og rolige flater', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-surface-sunken', bruk: 'Scenen i forhåndsvisningen', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-sidebar', bruk: 'Menyen med samtaler til venstre', tekst: '--color-text-muted', krav: 4.5 },
				{ token: '--color-preview-panel', bruk: 'Panelet bak forhåndsvisningen', tekst: '--color-text-muted', krav: 4.5 },
				{ token: '--color-figur', bruk: 'Kunden i forhåndsvisningen (mot scenen)', tekst: '--color-surface-sunken', krav: 3 },
				{ token: '--color-shadow', bruk: 'Skyggen under forhåndsvisningen' },
				{ token: '--color-field-surface', bruk: 'Tekstfelt', tekst: '--color-placeholder', krav: 4.5 }
			]
		},
		{
			navn: 'Tekst og kanter',
			farger: [
				{ token: '--color-text', bruk: 'Vanlig tekst', tekst: '--color-surface', krav: 4.5 },
				{ token: '--color-text-muted', bruk: 'Hjelpetekst og etiketter', tekst: '--color-surface', krav: 4.5 },
				{ token: '--color-text-subtle', bruk: 'Det minst viktige', tekst: '--color-surface', krav: 4.5 },
				{ token: '--color-border', bruk: 'Rolige kanter' },
				{ token: '--color-border-strong', bruk: 'Tydelige kanter og bobler' },
				{ token: '--color-field-border', bruk: 'Valgt: lysere grå kant (som «Skjema» i bryteren)' },
				{ token: '--color-focus', bruk: 'Fokusringen (mot bakgrunnen)', tekst: '--color-background', krav: 3 }
			]
		},
		{
			navn: 'Handling',
			farger: [
				{ token: '--color-accent', bruk: 'Det man kan trykke på: «Publiser», logoen', tekst: '--color-on-primary', krav: 4.5 },
				{ token: '--color-accent-surface', bruk: 'Rolig blå flate', tekst: '--color-on-accent-surface', krav: 4.5 },
				{ token: '--color-segmented-thumb', bruk: 'Det valgte i en bryter', tekst: '--color-on-segmented-thumb', krav: 4.5 },
				{ token: '--color-danger', bruk: 'Feil og sletting', tekst: '--color-on-danger', krav: 4.5 },
				{ token: '--color-valg-flate', bruk: 'Svarvalgene i spillet (70 %)', tekst: '--color-text', krav: 4.5 }
			]
		},
		{
			navn: 'Kvalitet på svar',
			farger: [
				{ token: '--color-kvalitet-bra', bruk: 'Bra: prikk og kant' },
				{ token: '--color-kvalitet-bra-surface', bruk: 'Bra: flate', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-kvalitet-ok', bruk: 'OK: prikk og kant' },
				{ token: '--color-kvalitet-ok-surface', bruk: 'OK: flate', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-kvalitet-darlig', bruk: 'Dårlig: prikk og kant' },
				{ token: '--color-kvalitet-darlig-surface', bruk: 'Dårlig: flate', tekst: '--color-text', krav: 4.5 }
			]
		},
		{
			navn: 'Kundens humør',
			farger: [
				{ token: '--color-rolig', bruk: 'Rolig: blågrønn prikk og kant' },
				{ token: '--color-humor-rolig', bruk: 'Rolig: lyset i scenen' },
				{ token: '--color-humor-boble-rolig', bruk: 'Rolig: kundens boble', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-humor-irritert', bruk: 'Irritert: lyset i scenen' },
				{ token: '--color-humor-boble-irritert', bruk: 'Irritert: kundens boble', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-humor-sint', bruk: 'Sint: lyset i scenen' },
				{ token: '--color-humor-boble-sint', bruk: 'Sint: kundens boble', tekst: '--color-text', krav: 4.5 },
				{ token: '--color-humor-fornoyd', bruk: 'Fornøyd: lyset i scenen' },
				{ token: '--color-humor-boble-fornoyd', bruk: 'Fornøyd: kundens boble', tekst: '--color-text', krav: 4.5 }
			]
		}
	];

	// ─── Kontrast ───
	// Nettleseren regner ut fargen til hvert token. Vi leser den av og regner kontrasten etter WCAG.
	let kontraster = $state<Record<string, number>>({});

	function lesFarge(token: string): [number, number, number] | null {
		const el = document.createElement('span');
		el.style.color = `var(${token})`;
		document.body.append(el);
		const c = getComputedStyle(el).color;
		el.remove();
		const tall = c.match(/[\d.]+/g)?.map(Number);
		if (!tall || tall.length < 3) return null;
		// «color(srgb 0.1 0.2 0.3)» bruker 0–1, «rgb(25, 51, 76)» bruker 0–255
		return c.startsWith('color(') ? [tall[0] * 255, tall[1] * 255, tall[2] * 255] : [tall[0], tall[1], tall[2]];
	}
	function lyshet([r, g, b]: [number, number, number]) {
		const f = (v: number) => {
			v /= 255;
			return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		};
		return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
	}
	function malKontrast() {
		const ut: Record<string, number> = {};
		for (const gruppe of fargegrupper)
			for (const f of gruppe.farger) {
				if (!f.tekst) continue;
				const a = lesFarge(f.token);
				const b = lesFarge(f.tekst);
				if (!a || !b) continue;
				const [l1, l2] = [lyshet(a), lyshet(b)].sort((x, y) => y - x);
				ut[f.token] = (l1 + 0.05) / (l2 + 0.05);
			}
		kontraster = ut;
	}

	// ─── Sidemenyen ───
	// Delene av stilguiden i grupper. Menyen lages fra denne listen, så den er lett å holde oppdatert.
	const menyGrupper: { navn: string; lenker: [id: string, tekst: string][] }[] = [
		{
			navn: 'Grunnlag',
			lenker: [
				['logo', 'Logo'],
				['regler', 'Regler'],
				['tokens', 'Tokens'],
				['farger', 'Farger'],
				['typografi', 'Typografi'],
				['avstander', 'Avstander og hjørner'],
				['ikoner', 'Ikoner']
			]
		},
		{
			navn: 'Komponenter',
			lenker: [
				['knapp', 'Knapp'],
				['merke', 'Merke'],
				['tekstfelt', 'Tekstfelt'],
				['bryter', 'Bryter'],
				['meny', 'Meny'],
				['kort', 'Kort'],
				['stegkort', 'Stegkort'],
				['lagret', 'Lagret-status']
			]
		},
		{ navn: 'Kunden', lenker: [['karakterer', 'Karakterer'], ['humor', 'Humør og bevegelse']] },
		{ navn: 'Tilpasning', lenker: [['mobil', 'Mobil og skalering'], ['tastatur', 'Tastatur og skjermleser']] }
	];

	// Delen du leser nå. Den er «her er du» i menyen og får den blå streken.
	// Når du ruller: den siste delen som har startet over den øverste tredjedelen av vinduet, er den du leser.
	// Øverst på siden er det den første.
	let aktivDel = $state('logo');
	onMount(() => {
		const deler = [...document.querySelectorAll<HTMLElement>('.seksjoner > section[id]')];
		function finnAktiv() {
			let aktiv = deler[0]?.id ?? 'logo';
			for (const del of deler) if (del.getBoundingClientRect().top < innerHeight / 3) aktiv = del.id;
			// Helt nederst: den siste delen, selv om den er for kort til å nå opp
			if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) aktiv = deler.at(-1)?.id ?? aktiv;
			aktivDel = aktiv;
		}
		finnAktiv();
		addEventListener('scroll', finnAktiv, { passive: true });
		return () => removeEventListener('scroll', finnAktiv);
	});

	onMount(() => {
		if (localStorage.getItem(TEMA_NOKKEL) === 'lys') settTema('lys');
		malKontrast();
		setTimeout(malMerker, 250);
	});
	// Mål på nytt når du velger en annen tag i testvariantene
	$effect(() => {
		void (tagHumor + tagKvalitet);
		setTimeout(malMerker, 250);
	});
	// Mål på nytt når temaet byttes
	$effect(() => {
		void tema;
		tick().then(() => {
			malKontrast();
			// Taggene glir over til ny farge (120 ms). Mål etterpå, ellers måles en farge midt i overgangen.
			setTimeout(malMerker, 250);
		});
	});

	// ─── Typografi, avstander, hjørner ───
	const skriftstorrelser = ['h1', 'h2', 'h3', 'h4', 'lead', 'body', 'small', 'caption', 'micro'];
	const avstander = ['xs', 's', 'm', 'l', 'xl', '2xl', '3xl'];
	const hjorner = ['s', 'm', 'l', 'control', 'field', 'full'];

	// ─── Eksempler som trenger tilstand ───
	let feltTekst = $state('');
	let feltFeil = $state('');
	// Feilen vises først når man prøver å publisere, som i verktøyet. Ikke mens man skriver.
	let provdPublisere = $state(false);
	let publisert = $state(false);
	let feltFlate: HTMLDivElement;
	const manglerTilbakemelding = $derived(provdPublisere && !feltFeil.trim());

	async function provPublisere() {
		provdPublisere = true;
		publisert = !!feltFeil.trim();
		// Mangler noe: fokus til feltet, så man ser og hører hva som må fylles ut
		if (!publisert) {
			await tick();
			feltFlate.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
		}
	}
	function nullstillFelt() {
		feltFeil = '';
		provdPublisere = false;
		publisert = false;
	}
	let bryter = $state<'skjema' | 'kart'>('skjema');
	let kvalitet = $state<'bra' | 'ok' | 'darlig'>('ok');
	let menyValg = $state('15');

	// ─── Forslag til kort med feil: et ekte steg der det tredje svaret mangler tilbakemelding ───
	// ─── Målt kontrast på merker og tagger ───
	const humorTags = [
		{ label: 'Rolig', value: 'rolig', tone: 'noytral' as const },
		{ label: 'Irritert', value: 'irritert', tone: 'ok' as const },
		{ label: 'Sint', value: 'sint', tone: 'darlig' as const },
		{ label: 'Fornøyd', value: 'fornoyd', tone: 'bra' as const }
	];
	const kvalitetTags = [
		{ label: 'Bra', value: 'bra', tone: 'bra' as const },
		{ label: 'OK', value: 'ok', tone: 'ok' as const },
		{ label: 'Dårlig', value: 'darlig', tone: 'darlig' as const }
	];
	let tagHumor = $state('irritert');
	let tagKvalitet = $state('bra');

	type Maal = { navn: string; tekst: string; form: string; ok: boolean };
	let merkeMaal = $state<Record<string, Maal[]>>({});

	// Leser en farge slik nettleseren har regnet den ut. null = gjennomsiktig.
	function tilRgb(c: string): [number, number, number] | null {
		const tall = c.match(/[\d.]+/g)?.map(Number);
		if (!tall || tall.length < 3) return null;
		const rgb: [number, number, number] = c.startsWith('color(') ? [tall[0] * 255, tall[1] * 255, tall[2] * 255] : [tall[0], tall[1], tall[2]];
		const alfa = tall[3] ?? 1;
		return alfa === 0 ? null : rgb;
	}
	const forhold = (a: [number, number, number], b: [number, number, number]) => {
		const [l1, l2] = [lyshet(a), lyshet(b)].sort((x, y) => y - x);
		return (l1 + 0.05) / (l2 + 0.05);
	};
	const tall = (n: number) => n.toFixed(1).replace('.', ',');

	// Måler hvert merke og hver valgte tag: teksten mot flaten, og formen (kant eller flate) mot kortet rundt
	function malMerker() {
		const ut: Record<string, Maal[]> = {};
		for (const boks of document.querySelectorAll<HTMLElement>('.testvariant')) {
			const kort = tilRgb(getComputedStyle(boks).backgroundColor)!;
			const liste: Maal[] = [];
			for (const m of boks.querySelectorAll<HTMLElement>('[data-maal]')) {
				const el = m.querySelector<HTMLElement>('.badge, .segmented__option:has(:checked)');
				if (!el) continue;
				const cs = getComputedStyle(el);
				const flate = tilRgb(cs.backgroundColor) ?? kort;
				const tekst = forhold(tilRgb(cs.color)!, flate);
				const kant = tilRgb(cs.borderTopColor);
				// Formen er det som skiller merket fra kortet: kanten hvis den finnes, ellers flaten
				const form = Math.max(kant ? forhold(kant, kort) : 0, forhold(flate, kort));
				liste.push({ navn: m.dataset.maal!, tekst: tall(tekst), form: tall(form), ok: tekst >= 4.5 && form >= 3 });
			}
			ut[boks.dataset.id!] = liste;
		}
		merkeMaal = ut;
	}

	// ─── Stegkort: et lite arbeidsområde å prøve i ───
	// De samme funksjonene som i verktøyet (sjekk, publiser, nyttSteg, fjernSteg),
	// men en egen samtale som lagres for seg, så samtalene dine ikke blir rørt.
	const EKS_NOKKEL = 'scenariobyggeren-stilguide-eksempel';

	function startEksempel(): Scenario {
		return {
			id: 'eks',
			tittel: 'Lang kø i kassen',
			kundeNavn: 'Per',
			situasjon: '',
			opprettet: 0,
			publisert: null,
			forsteSteg: 'eks-1',
			steg: [
				{
					id: 'eks-1',
					humor: 'rolig',
					tidsfrist: null,
					kundeSier: 'Hei. Er det noen som jobber her?',
					svar: [{ id: 'eks-1a', tekst: 'Ja, jeg kommer med en gang!', kvalitet: 'bra', tilbakemelding: 'Du så kunden og svarte raskt.', nesteSteg: 'eks-2' }]
				},
				{
					id: 'eks-2',
					humor: 'irritert',
					tidsfrist: null,
					kundeSier: 'Jeg har ventet i ti minutter. Hvorfor er bare én kasse åpen?',
					svar: [
						{ id: 'eks-2a', tekst: 'Beklager ventetiden. Jeg ringer på en kollega med en gang.', kvalitet: 'bra', tilbakemelding: 'Du tok kunden på alvor og gjorde noe med det.', nesteSteg: null },
						{ id: 'eks-2b', tekst: 'Det er ikke min feil at vi er for få.', kvalitet: 'darlig', tilbakemelding: '', nesteSteg: null },
						{ id: 'eks-2c', tekst: 'Det er mye å gjøre i dag.', kvalitet: 'ok', tilbakemelding: 'Høflig, men kunden får ingen hjelp.', nesteSteg: null }
					]
				}
			]
		};
	}
	// Som «Ny samtale» i verktøyet: ett tomt steg å begynne på
	function tomtEksempel(): Scenario {
		const forste = nyttSteg();
		return { id: 'eks', tittel: 'Ny samtale', kundeNavn: 'Per', situasjon: '', opprettet: 0, publisert: null, forsteSteg: forste.id, steg: [forste] };
	}

	let eks = $state<Scenario>(startEksempel());
	let eksValgt = $state<string | null>(null);
	let eksLagret = $state<'saved' | 'saving'>('saved');
	let eksProvd = $state(false); // har du prøvd å publisere? Først da vises feilene.
	let eksPublisertNa = $state(false);
	let eksTimer: ReturnType<typeof setTimeout>;
	let eksLastet = false;

	const eksFunn = $derived(sjekk(eks));
	const eksStatus = $derived(statusFor(eks));
	const eksNummer = (id: string) => eks.steg.findIndex((s) => s.id === id) + 1;
	const eksFeilFor = (id: string): Funn[] =>
		eksProvd ? eksFunn.filter((f) => ('stegId' in f && f.stegId === id) || (f.kode === 'ingenSvarStart' && id === eks.forsteSteg)) : [];

	// Hent eksemplet slik du forlot det
	onMount(() => {
		try {
			const lagret = localStorage.getItem(EKS_NOKKEL);
			if (lagret) eks = JSON.parse(lagret);
		} catch {
			// Ingen lagring i denne nettleseren: start med eksemplet
		}
		eksLastet = true;
	});
	// Lagre 0,8 sekunder etter siste endring, som i verktøyet
	$effect(() => {
		const data = JSON.stringify(eks);
		if (!eksLastet) return;
		eksLagret = 'saving';
		clearTimeout(eksTimer);
		eksTimer = setTimeout(() => {
			try {
				localStorage.setItem(EKS_NOKKEL, data);
			} catch {
				// Kunne ikke lagre: eksemplet virker likevel så lenge siden er åpen
			}
			eksLagret = 'saved';
		}, 800);
	});
	// Endrer du noe etter publisering, er «Publisert.» ikke sant lenger
	$effect(() => {
		if (eksStatus !== 'publisert') eksPublisertNa = false;
	});

	async function eksGaTil(stegId: string, svarId?: string, nr = 0) {
		eksValgt = stegId;
		await tick();
		const felt = svarId
			? document.querySelectorAll<HTMLElement>(`#svar-${svarId} input:not([type=radio])`)[nr]
			: document.querySelector<HTMLElement>(`#steg-${stegId} textarea`);
		const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
		felt?.scrollIntoView({ block: 'center', behavior: rolig ? 'auto' : 'smooth' });
		felt?.focus({ preventScroll: true });
	}
	// «Hva sier Per etterpå?»: nytt steg, svaret kobles dit, og markøren flyttes dit
	async function eksReaksjon(svar: Svar) {
		const nytt = nyttSteg();
		eks.steg.push(nytt);
		svar.nesteSteg = nytt.id;
		await eksGaTil(nytt.id);
	}
	async function eksGaTilFunn(f: Funn) {
		if ('stegId' in f) {
			await eksGaTil(f.stegId, 'svarId' in f ? f.svarId : undefined, f.kode === 'svarUtenTilbakemelding' ? 1 : 0);
		} else if (f.kode === 'ingenSvarStart') {
			await eksGaTil(eks.forsteSteg);
		}
	}
	async function eksPubliser() {
		if (eksFunn.length > 0) {
			eksProvd = true;
			eksPublisertNa = false;
			// Rett til det første som mangler. Skjermleseren leser feilen under feltet (aria-describedby).
			await eksGaTilFunn(eksFunn[0]);
			return;
		}
		publiser(eks);
		eksProvd = false;
		eksPublisertNa = true;
	}
	function eksNullstill(ny: Scenario) {
		eks = ny;
		eksProvd = false;
		eksValgt = null;
	}

	// ─── Karakterene ───
	// Samme forhåndsvisning som i verktøyet, men med en liten prøvesamtale.
	// Du velger kunde og humør, og ser kroppsspråket, bølgene og boblen som hører til.
	const kunder: { figur: KundeFigur; navn: string; lag: string }[] = [
		{ figur: 'mann', navn: 'Jonas', lag: 'Kropp, underarmer og fingre som egne lag' },
		{ figur: 'kvinne', navn: 'Nora', lag: 'Underarmene som egne lag i irritert (løftes oppgitt), armer og fingre i sint' },
		{ figur: 'kort', navn: 'Ingrid', lag: 'Underarmene som egne lag i irritert (skuldertrekk), peker med en arm når hun er sint' },
		{ figur: 'kroller', navn: 'Yasmin', lag: 'Armene som egne lag i irritert og sint. Fornøyd: hendene bak hodet, albuene vugger' },
		{ figur: 'langt', navn: 'Ella', lag: 'Peker når hun er irritert, hendene dirrer når hun er sint' }
	];
	let figur = $state<KundeFigur>('mann');
	let humor = $state<Humor>('irritert');

	const replikk: Record<Humor, string> = {
		rolig: 'Hei! Jeg lurer på om dere har denne i en større størrelse?',
		irritert: 'Jeg har ventet i ti minutter. Er det ingen som jobber her?',
		sint: 'Dette er tredje gang jeg kommer hit med den samme feilen!',
		fornoyd: 'Så fint, tusen takk for hjelpen!'
	};

	// Prøvesamtalen bygges på nytt når du bytter kunde eller humør
	const prove = $derived<Scenario>({
		id: 'stilguide',
		tittel: 'Prøve',
		kundeNavn: kunder.find((k) => k.figur === figur)?.navn ?? '',
		situasjon: 'En kunde kommer bort til kassen.',
		opprettet: 0,
		kundeFigur: figur,
		publisert: null,
		forsteSteg: 's1',
		steg: [
			{
				id: 's1',
				humor,
				tidsfrist: null,
				kundeSier: replikk[humor],
				svar: [
					{ id: 'a', tekst: 'Beklager at du har måttet vente. Hva kan jeg hjelpe deg med?', kvalitet: 'bra', tilbakemelding: 'Du tok kunden på alvor.', nesteSteg: null },
					{ id: 'b', tekst: 'Det er mye å gjøre i dag.', kvalitet: 'darlig', tilbakemelding: 'Kunden føler seg avvist.', nesteSteg: null }
				]
			}
		]
	});

	// Hva hvert humør gjør med scenen. Farge er aldri alene: ordet står i scenen, og bevegelsen er ulik.
	const humorer: { humor: Humor; navn: string; bolger: string; kropp: string; hender: string; reaksjon: string }[] = [
		{ humor: 'rolig', navn: 'Rolig', bolger: 'To myke, blågrønne bølger, 7 s', kropp: 'Rolig pust, 6 s', hender: 'Står stille', reaksjon: 'Nikker' },
		{ humor: 'irritert', navn: 'Irritert', bolger: 'Stiplede bølger i ujevn takt', kropp: 'Litt raskere pust', hender: 'Peker med små stikk, løfter hendene oppgitt eller trekker på skuldrene', reaksjon: 'Sukker' },
		{ humor: 'sint', navn: 'Sint', bolger: 'Taggete røde bølger, raske', kropp: 'Rask pust og et lite skjelv, sinne-tegn ved hodet', hender: 'Knyttes, fingrene krølles og dirrer', reaksjon: 'Rister' },
		{ humor: 'fornoyd', navn: 'Fornøyd', bolger: 'Myke grønne bølger, som en glød', kropp: 'Rolig pust', hender: 'Åpne bevegelser, som når man forklarer, eller albuene vugger med hendene bak hodet', reaksjon: 'Et lite hopp' }
	];
</script>

<svelte:head>
	<title>Stilguide – Scenariobyggeren</title>
</svelte:head>

<div class="side">
	<header class="topp">
		<div>
			<p class="eyebrow">{tokens.$navn} · versjon {tokens.$versjon}</p>
			<h1>Stilguide</h1>
			<p class="ingress">
				Dette er designsystemet til Scenariobyggeren. Det består av tokens, komponenter og kundene. Sammen gjør de
				verktøyet:
			</p>
			<!-- Stikkord: det systemet sørger for. Bare det som faktisk stemmer i koden. -->
			<ul class="egenskaper">
				<li><strong>Tilgjengelig.</strong> Følger WCAG 2.2 AA: kontrast, synlig fokus, tastatur og skjermleser.</li>
				<li><strong>Tilpasset mobil og iPad.</strong> Én kolonne under 1024 px, verktøylinje nederst og 44 px trykkflater med finger.</li>
				<li><strong>Lett og energisparende.</strong> Egne fonter uten kall til Google, bilder i WebP og ingen ekstra biblioteker.</li>
				<li><strong>Animasjoner som sparer strøm.</strong> Kundene er flate bilder i lag, ikke video, 3D eller Lottie. Armene vris, og alt som beveger seg bruker bare <code>transform</code> og <code>opacity</code>, som skjermkortet tar seg av uten å tegne siden på nytt. Alt står stille når «redusert bevegelse» er på.</li>
				<li><strong>Mørkt og lyst tema.</strong> Fargene er sjekket for kontrast i begge.</li>
				<li><strong>Norsk og engelsk.</strong> All tekst i verktøyet finnes på begge språk.</li>
				<li><strong>Ett sted å endre.</strong> Farger, avstander og størrelser ligger i <code>tokens.json</code>.</li>
			</ul>
		</div>
		<div class="topp-valg">
			<SegmentedControl
				label="Tema"
				hideLabel
				options={[
					{ label: 'Mørkt', value: 'mork' },
					{ label: 'Lyst', value: 'lys' }
				]}
				bind:value={() => tema, settTema}
			/>
			<a class="tilbake" href={resolve('/')}>Til verktøyet</a>
		</div>
	</header>

	<div class="oppsett">
	<!-- Sidemeny: står fast til venstre mens du ruller. På smal skjerm står lenkene over innholdet. -->
	<nav class="innhold" aria-label="Innhold">
		{#each menyGrupper as gruppe (gruppe.navn)}
			<p class="meny-gruppe">{gruppe.navn}</p>
			<ul>
				{#each gruppe.lenker as [id, tekst] (id)}
					<!-- aria-current: skjermlesere hører hvilken del du er i -->
					<li><a href="#{id}" aria-current={aktivDel === id ? 'location' : undefined}>{tekst}</a></li>
				{/each}
			</ul>
		{/each}
	</nav>
	<div class="seksjoner">


	<!-- ─── LOGO ─── -->
	<section id="logo" aria-labelledby="logo-tittel">
		<h2 id="logo-tittel">Logo</h2>
		<p class="forklaring">
			Én snakkeboble med et lite tre inni. Boblen er samtalen, treet er forgreiningen: ett svar fører videre til ulike
			replikker. Følger hovedfargen og temaet.
		</p>
		<div class="logo-visning">
			<div class="logo-stor"><Logo storrelse="96px" /></div>
			<div class="logo-stor"><Logo storrelse="var(--dimension-48)" /></div>
			<div class="logo-topp"><Logo /><span>Scenariobyggeren</span></div>
		</div>
		{@render a11y([
			['Skjermleser', 'Logoen er pynt (aria-hidden). Navnet står alltid ved siden av.'],
			['Kontrast', 'Treet har samme farge som teksten på knappene, så det har like god kontrast mot boblen.'],
			['Høy kontrast', 'Boblen blir tekstfargen og treet bakgrunnsfargen, så logoen synes.']
		])}
	</section>

	<!-- ─── REGLER ─── -->
	<section id="regler" aria-labelledby="regler-tittel">
		<h2 id="regler-tittel">Regler</h2>
		<ul class="regler">
			<li><strong>Bare tokens.</strong> Alle farger, avstander og skrifter kommer fra tokens. <em>Da følger alt med når designet endres.</em></li>
			<li><strong>Blått betyr «trykk her».</strong> Etiketter, pynt, status og fokus er grå. Unntak: «her er du» (samtalen som er åpen) får en smal blå strek til venstre. <em>Da forstår man med en gang hva som er en knapp.</em></li>
			<li><strong>Bare det valgte får farge.</strong> Tagger for humør og kvalitet er grå til de er valgt. <em>Da ser man med en gang hva som er valgt, og fargene konkurrerer ikke.</em></li>
			<li><strong>Hvert humør har sin farge:</strong> rolig blågrønn, irritert gul, sint rød, fornøyd grønn. Rolig er ikke blå. <em>Blått er allerede «trykk her».</em></li>
			<li><strong>Samtale og system ser ulike ut.</strong> Snakkebobler er runde, systemfelt er firkantede med etiketter i store bokstaver. <em>Da blandes ikke det kunden sier med info fra spillet.</em></li>
			<li><strong>Aldri bare farge.</strong> Humør og kvalitet har alltid ord og prikk. <em>Farge alene ser ikke alle.</em></li>
			<li><strong>Feil vises når du prøver å publisere,</strong> ved feltet, med NB-ikon og hvordan det rettes. <em>Da blir du ikke rettet på før du er ferdig.</em></li>
			<li><strong>Bare felt som må fylles ut kan få feil.</strong> Kan du gå videre uten feltet, er det valgfritt og får aldri en feilmelding. Verktøyet gjør noe fornuftig i stedet, som «Lag med KI» med tomt felt, som lager et tilfeldig eksempel. <em>En feil skal hjelpe deg videre, ikke stoppe deg unødvendig.</em></li>
			<li><strong>Feilen står der noe mangler,</strong> rett under feltet eller i steget det gjelder, og bare der. Ingen merker eller lister andre steder som gjentar den. <em>Da ser du med en gang hvor feilen er.</em></li>
			<li><strong>Redusert bevegelse</strong> stopper alle animasjoner. <em>Bevegelse kan gi noen svimmelhet.</em></li>
		</ul>
	</section>

	<!-- ─── TOKENS ─── -->
	<section id="tokens" aria-labelledby="tokens-tittel">
		<h2 id="tokens-tittel">Tokens</h2>
		<p class="forklaring">
			Alle verdier ligger i <code>src/lib/tokens/tokens.json</code>. Kommandoen <code>npm run tokens</code> lager
			<code>tokens.css</code> av den, og komponentene bruker bare variablene derfra.
		</p>
		<ol class="flyt" aria-label="Fra tokens.json til komponent">
			<li><strong>Base</strong> <span>{antall(tokens.base)} råverdier: fargeskalaer, mål og skriftstørrelser</span> <code>{'{color.navy-900}'}</code></li>
			<li><strong>Felles og tema</strong> <span>{antall(tokens.felles)} felles og {antall(tokens.mork)} per tema (mørkt og lyst)</span> <code>--color-background</code></li>
			<li><strong>Komponent</strong> <span>Bruker bare tokens med navn som sier hva de er til</span> <code>background: var(--color-background)</code></li>
		</ol>

		<h3>Råfarger</h3>
		<p class="forklaring">Brukes bare inne i tokens.json. Komponentene bruker fargene med navn som sier hva de er til (under).</p>
		<ul class="skalaer">
			{#each Object.entries(rafarger) as [familie, navn] (familie)}
				<li>
					<span class="skala-navn">{familie}</span>
					<span class="skala">
						{#each navn as n (n)}
							<span class="skala-prove" style="background: var(--color-{n})" title={n}>
								<span class="visually-hidden">{n}</span>
							</span>
						{/each}
					</span>
				</li>
			{/each}
		</ul>
	</section>

	<!-- ─── FARGER ─── -->
	<section id="farger" aria-labelledby="farger-tittel">
		<h2 id="farger-tittel">Farger med betydning</h2>
		<p class="forklaring">
			Kontrasten er målt i temaet som vises nå. Krav: 4,5:1 for tekst, 3:1 for fokusringen. ✓ betyr at kravet er nådd.
		</p>
		{#each fargegrupper as gruppe (gruppe.navn)}
			<h3>{gruppe.navn}</h3>
			<ul class="farger">
				{#each gruppe.farger as f (f.token)}
					<li class="farge">
						<span class="prove" style="background: var({f.token}); color: var({f.tekst ?? '--color-text'})" aria-hidden="true">
							{f.tekst ? 'Aa' : ''}
						</span>
						<span class="farge-tekst">
							<code>{f.token}</code>
							<span>{f.bruk}</span>
							{#if f.tekst && kontraster[f.token]}
								{@const k = kontraster[f.token]}
								<span class="kontrast" class:svak={k < (f.krav ?? 4.5)}>
									{k < (f.krav ?? 4.5) ? '✗' : '✓'}
									{k.toFixed(1).replace('.', ',')}:1 med <code>{f.tekst}</code>
								</span>
							{/if}
						</span>
					</li>
				{/each}
			</ul>
		{/each}
	</section>

	<!-- ─── TYPOGRAFI ─── -->
	<section id="typografi" aria-labelledby="typo-tittel">
		<h2 id="typo-tittel">Typografi</h2>
		<p class="forklaring">Inter i alt. Systemetiketter i spillet bruker <code>--font-code</code> med store bokstaver.</p>
		<ul class="typo">
			{#each skriftstorrelser as s (s)}
				<li>
					<code>--font-size-{s}</code>
					<span style="font-size: var(--font-size-{s})">Kunden vil ha pengene tilbake</span>
				</li>
			{/each}
			<li>
				<code>--font-code</code>
				<span class="hud-prove">HVA SVARER DU?</span>
			</li>
		</ul>
	</section>

	<!-- ─── AVSTANDER OG HJØRNER ─── -->
	<section id="avstander" aria-labelledby="avstand-tittel">
		<h2 id="avstand-tittel">Avstander og hjørner</h2>
		<ul class="avstander">
			{#each avstander as a (a)}
				<li><code>--space-{a}</code><span class="stolpe" style="width: var(--space-{a})"></span></li>
			{/each}
		</ul>
		<ul class="hjorner">
			{#each hjorner as h (h)}
				<li><span class="hjorne" style="border-radius: var(--radius-{h})"></span><code>--radius-{h}</code></li>
			{/each}
		</ul>
	</section>

	<!-- ─── IKONER ─── -->
	<section id="ikoner" aria-labelledby="ikon-tittel">
		<h2 id="ikon-tittel">Ikoner</h2>
		<p class="forklaring">Tabler, med strek. Ikoner er alltid pynt (aria-hidden): knappen rundt må ha et navn.</p>
		<ul class="ikoner">
			{#each alleIkoner as navn (navn)}
				<li><Icon name={navn} /><code>{navn}</code></li>
			{/each}
		</ul>
	</section>

	<!-- ─── KOMPONENTER ─── -->
	{#snippet a11y(punkter: [string, string][])}
		<dl class="a11y">
			{#each punkter as [hva, tekst] (hva)}
				<dt>{hva}</dt>
				<dd>{tekst}</dd>
			{/each}
		</dl>
	{/snippet}

	<section id="knapp" aria-labelledby="knapp-tittel">
		<h2 id="knapp-tittel">Knapp</h2>
		<p class="forklaring">Én viktig knapp per skjerm. Teksten sier hva som skjer. Unntak: forhåndsvisningen er spillerens egen skjerm, så «Fortsett» kan være viktig der.</p>
		<div class="proveflate">
			<Button>Publiser</Button>
			<Button variant="secondary">Start på nytt</Button>
			<Button variant="ghost">Endre</Button>
			<Button variant="danger">Slett samtale</Button>
			<Button size="s">Liten</Button>
			<Button variant="ghost" iconOnly aria-label="Innstillinger"><Icon name="settings" /></Button>
			<Button disabled>Ikke tilgjengelig</Button>
		</div>
		{@render a11y([
			['Tastatur', 'Tab går til knappen, Enter og mellomrom trykker.'],
			['Skjermleser', 'Leses med teksten. Knapper med bare ikon må ha aria-label.'],
			['Størrelse', 'Minst 24 × 24 px med mus (WCAG 2.5.8). Med finger minst 44 × 44 px (WCAG 2.5.5, Apple).']
		])}
	</section>

	<section id="merke" aria-labelledby="merke-tittel">
		<h2 id="merke-tittel">Merke</h2>
		<p class="forklaring">Tonet for kvalitet: flate i samme farge, lys tekst og farget kant. «Linje» (grå kant og farget prikk) for status i lister.</p>
		<div class="proveflate">
			<Badge variant="bra">Bra</Badge>
			<Badge variant="ok">OK</Badge>
			<Badge variant="darlig">Dårlig</Badge>
			<Badge variant="success" linje>Publisert</Badge>
			<Badge variant="info" linje>Endret</Badge>
			<Badge linje>Utkast</Badge>
		</div>
		{@render a11y([
			['Skjermleser', 'Leses som vanlig tekst. Prikken er pynt.'],
			['Farge', 'Ordet står alltid ved fargen, så den er aldri alene om å bære meningen.']
		])}

		<h3>Målt kontrast</h3>
		<p class="forklaring">
			Merkene og de valgte taggene er tonet: flate i samme farge, lys tekst og farget kant. Tallene er målt på
			komponentene her, i temaet som vises nå. Krav: tekst 4,5 : 1, kant eller flate 3 : 1 mot kortet.
		</p>
		<div class="testvariant" data-id="tonet">
			<div class="merke-rad">
				<span data-maal="Bra"><Badge variant="bra">Bra</Badge></span>
				<span data-maal="OK"><Badge variant="ok">OK</Badge></span>
				<span data-maal="Dårlig"><Badge variant="darlig">Dårlig</Badge></span>
			</div>
			<div data-maal="Valgt humør">
				<SegmentedControl variant="tag" label="Hvordan har Per det?" options={humorTags} bind:value={tagHumor} />
			</div>
			<div data-maal="Valgt kvalitet">
				<SegmentedControl variant="tag" label="Hvor godt er svaret?" options={kvalitetTags} bind:value={tagKvalitet} />
			</div>
			<ul class="maalinger">
				{#each merkeMaal.tonet ?? [] as m (m.navn)}
					<li class:svak={!m.ok}>
						<span>{m.ok ? '✓' : '✗'} {m.navn}</span>
						<span>tekst {m.tekst} : 1 · form {m.form} : 1</span>
					</li>
				{/each}
			</ul>
		</div>
	</section>

	<section id="tekstfelt" aria-labelledby="felt-tittel">
		<h2 id="felt-tittel">Tekstfelt</h2>
		<p class="forklaring">
			Feilen vises først når du prøver å publisere, rett under feltet som mangler. Den forsvinner når feltet er fylt ut.
			Prøv: trykk «Publiser» med tomt felt.
		</p>
		<div class="proveflate kolonne" bind:this={feltFlate}>
			<TextField label="Kundens navn" bind:value={feltTekst} placeholder="F.eks. Sara" hint="Du kan endre navnet senere." />
			<TextField
				label="Tilbakemelding"
				bind:value={feltFeil}
				placeholder="Hvorfor er svaret dårlig?"
				error={manglerTilbakemelding ? 'Fyll inn tilbakemelding.' : undefined}
			/>
			<TextField label="Kunden sier" value="" multiline placeholder="Hva sier kunden?" />
			<div class="publiser-rad">
				<p class="publiser-status" role="status">{publisert && feltFeil.trim() ? 'Publisert' : ''}</p>
				{#if provdPublisere}
					<Button variant="ghost" size="s" onclick={nullstillFelt}>Nullstill eksemplet</Button>
				{/if}
				<Button variant="secondary" onclick={provPublisere}>Publiser</Button>
			</div>
		</div>
		{@render a11y([
			['Etikett', 'Alltid synlig over feltet. Plassholderen er kursiv og lysere, så den ikke ser ut som ekte tekst.'],
			['Når', 'Feilen vises først når du prøver å gå videre (publisere). Ikke mens du skriver, og ikke på felt du ikke har kommet til.'],
			['Hvilke felt', 'Bare felt som må fylles ut før du kan gå videre. Valgfrie felt får aldri feil.'],
			['Tekst', 'Tomt felt: «Fyll inn» og navnet på feltet, for eksempel «Fyll inn tilbakemelding.». Kort og vanlig, så den leses på et øyeblikk.'],
			['Feil', 'NB-ikon og tekst under feltet, koblet til feltet med aria-describedby. Fokus flyttes til feltet, så skjermleseren leser feilen.'],
			['Tastatur', 'Tab inn i feltet. Grå fokusring.']
		])}
	</section>

	<section id="bryter" aria-labelledby="bryter-tittel">
		<h2 id="bryter-tittel">Bryter</h2>
		<p class="forklaring">Ett valg av noen få. «Bryter» bytter visning, «tag» beskriver noe (kvalitet, humør, kunde).</p>
		<div class="proveflate kolonne">
			<SegmentedControl
				label="Visning"
				options={[
					{ label: 'Skjema', value: 'skjema' },
					{ label: 'Kart', value: 'kart' }
				]}
				bind:value={bryter}
			/>
			<SegmentedControl
				variant="tag"
				label="Hvor godt er svaret?"
				options={[
					{ label: 'Bra', value: 'bra', tone: 'bra' },
					{ label: 'OK', value: 'ok', tone: 'ok' },
					{ label: 'Dårlig', value: 'darlig', tone: 'darlig' }
				]}
				bind:value={kvalitet}
			/>
		</div>
		{@render a11y([
			['Tastatur', 'Tab går inn i gruppen, piltastene velger. Bygd som vanlige radioknapper.'],
			['Skjermleser', 'Leses som en gruppe med navn (legend) og «valgt».'],
			['Valgt', 'Lys flate, lysere kant og halvfet tekst – ikke bare farge.']
		])}
	</section>

	<section id="meny" aria-labelledby="meny-tittel">
		<h2 id="meny-tittel">Meny</h2>
		<p class="forklaring">Innstillinger bak et tannhjul, eller en nedtrekksliste med tekst på knappen.</p>
		<div class="proveflate">
			<Menu
				label="Valg for steg 1"
				items={[
					{ label: 'Endre tekst', ikon: 'pencil', onclick: () => {} },
					{ type: 'valg', label: 'Betenkningstid', ikon: 'clock', value: menyValg, options: [{ label: 'Av', value: 'av' }, { label: '15 s', value: '15' }, { label: '30 s', value: '30' }], onvalg: (v) => (menyValg = v) },
					{ type: 'skille' },
					{ label: 'Slett', ikon: 'trash', farlig: true, onclick: () => {} }
				]}
			/>
			<Menu
				label="Språk"
				knappTekst="NO"
				ikon="chevron-down"
				items={[{ type: 'valg', label: 'Språk', value: 'no', liste: true, options: [{ label: 'Norsk', value: 'no' }, { label: 'English', value: 'en' }], onvalg: () => {} }]}
			/>
		</div>
		{@render a11y([
			['Tastatur', 'Enter åpner, piltastene flytter, Home og End hopper, Esc lukker og setter fokus tilbake på knappen.'],
			['Skjermleser', 'Rollene menu, menuitem og menuitemradio. Valgt punkt leses som «valgt».'],
			['Lag', 'Bruker nettleserens popover, så menyen legger seg over alt uten ekstra kode.']
		])}
	</section>

	<section id="kort" aria-labelledby="kort-tittel">
		<h2 id="kort-tittel">Kort</h2>
		<div class="proveflate kort-rad">
			<Card><p class="kort-tekst">Vanlig kort</p></Card>
			<Card selected><p class="kort-tekst">Valgt: lysere grå kant og svak ring</p></Card>
		</div>
		{@render a11y([
			['Valgt', 'Kanten og ringen viser valget, i tillegg til at kortet har fokus.'],
			['Høy kontrast', 'Kortet har alltid en synlig kant.']
		])}

		<h3>Her er du</h3>
		<p class="forklaring">Samtalen som er åpen i listen, og toppen av den samme samtalen, får en smal blå strek til venstre. Det er det eneste unntaket fra «blått betyr trykk her».</p>
		<div class="proveflate">
			<div class="her-er-du">Bensinpumpen virker ikke</div>
		</div>

	</section>

	<!-- ─── STEGKORT ─── -->
	<section id="stegkort" aria-labelledby="stegkort-tittel">
		<h2 id="stegkort-tittel">Stegkort</h2>
		<p class="forklaring">
			Det ekte stegkortet fra verktøyet, i en egen samtale du kan prøve deg fram i. Skriv i feltene, legg til svar, trykk
			«Hva sier Per etterpå?» for et nytt steg, eller slett med ⋯. Trykk «Publiser» for å se hva som mangler. Det du gjør,
			lagres i nettleseren, adskilt fra samtalene dine.
		</p>
		<div class="eks-verktoy">
			<SaveStatus state={eksLagret} savedLabel="Lagret" savingLabel="Lagrer …" errorLabel="Kunne ikke lagre" />
			<p class="eks-status" role="status">
				{eksPublisertNa ? 'Publisert.' : eksStatus === 'endret' ? 'Du har endringer som ikke er publisert' : ''}
			</p>
			<Button variant="ghost" size="s" onclick={() => eksNullstill(tomtEksempel())}><Icon name="plus" size="s" />Ny samtale</Button>
			<Button variant="ghost" size="s" onclick={() => eksNullstill(startEksempel())}><Icon name="refresh" size="s" />Start eksemplet på nytt</Button>
			<Button onclick={eksPubliser}>{eksStatus === 'endret' ? 'Publiser endringer' : 'Publiser'}</Button>
		</div>
		<div class="eks-steg">
			{#each eks.steg as steg, i (steg.id)}
				<StegKort
					bind:steg={eks.steg[i]}
					nummer={i + 1}
					kundeNavn={eks.kundeNavn}
					selected={eksValgt === steg.id}
					onvelg={() => (eksValgt = steg.id)}
					onLeggTilReaksjon={eksReaksjon}
					onGaTil={eksGaTil}
					nummerFor={eksNummer}
					erForste={steg.id === eks.forsteSteg}
					feil={eksFeilFor(steg.id)}
					onSlettSteg={(s) => fjernSteg(eks, s.id)}
					onSlettSvar={(s, j) => s.svar.splice(j, 1)}
				/>
			{/each}
		</div>
		{@render a11y([
			['Feil', 'Vises først når du trykker «Publiser», og bare der noe mangler: rød kant og tekst under feltet, eller en linje i steget det gjelder.'],
			['Tastatur', '«Publiser» setter markøren i det første feltet som mangler. Tab gjennom feltene. Piltastene på håndtaket flytter et svar.'],
			['Skjermleser', 'Feilen er koblet til feltet, så den leses sammen med feltnavnet når markøren kommer dit. Lagret og publisert leses med role="status".'],
			['Nytt steg', '«Hva sier Per etterpå?» lager et steg, kobler svaret dit og setter markøren i det nye feltet.']
		])}
	</section>

	<section id="lagret" aria-labelledby="lagret-tittel">
		<h2 id="lagret-tittel">Lagret-status</h2>
		<div class="proveflate">
			<SaveStatus state="saved" />
			<SaveStatus state="saving" />
			<SaveStatus state="error" />
		</div>
		<h3>Status i samtalelisten</h3>
		<p class="forklaring">En liten prikk og ordet, i samme grå som resten av linjen. Titlene får oppmerksomheten, statusen kommer i andre rekke.</p>
		<div class="proveflate">
			<span class="status status-publisert">Publisert</span>
			<span class="status status-endret">Endret</span>
			<span class="status">Utkast</span>
		</div>
		{@render a11y([
			['Skjermleser', 'role="status": endringer leses opp uten å avbryte.'],
			['Farge', 'Prikk og ord sammen. Prikken pulserer ikke med redusert bevegelse.']
		])}
	</section>

	<!-- ─── KARAKTERER ─── -->
	<section id="karakterer" aria-labelledby="karakter-tittel">
		<h2 id="karakter-tittel">Karakterer</h2>
		<p class="forklaring">
			Kundene er silhuetter uten ansikt, så hvem som helst kan kjenne seg igjen. Velg kunde og humør, og prøv
			forhåndsvisningen akkurat som i verktøyet. Bytt mellom skjerm og mobil øverst i forhåndsvisningen.
		</p>
		<div class="karakter-valg">
			<SegmentedControl
				variant="tag"
				label="Kunde"
				options={kunder.map((k) => ({ label: k.navn, value: k.figur }))}
				bind:value={figur}
			/>
			<SegmentedControl
				variant="tag"
				label="Humør"
				options={humorer.map((h) => ({ label: h.navn, value: h.humor }))}
				bind:value={humor}
			/>
		</div>
		<div class="karakter-prove">
			<!-- {#key} starter forhåndsvisningen på nytt, så reaksjonen spilles av ved hvert bytte -->
			{#key `${figur}-${humor}`}
				<Forhandsvisning scenario={prove} />
			{/key}
		</div>

		<h3>Kundene</h3>
		<ul class="kunder">
			{#each kunder as k (k.figur)}
				<li><strong>{k.navn}</strong> <span>{k.lag}</span></li>
			{/each}
		</ul>

		<h3>Regler for nye karakterer</h3>
		<ul class="regler">
			<li><strong>Samme person i alle fire humør,</strong> med samme hår og klær. <em>Ellers ser det ut som en ny kunde kommer inn.</em></li>
			<li><strong>Samme utsnitt:</strong> fra hodet til litt under hoftene, rett forfra. <em>Da står hodet på samme sted når kunden bytter positur.</em></li>
			<li><strong>Hodet er like stort i alle positurer.</strong> Bredden på hodet bestemmer «skala». <em>En kunde som krymper når hun blir sint, ser feil ut.</em></li>
			<li><strong>Bare formen, ingen farge i bildet.</strong> Fargen kommer fra <code>--color-figur</code>. <em>Da følger kunden temaet og høy kontrast av seg selv.</em></li>
			<li><strong>Armer som skal bevege seg, er egne lag</strong> med et dreiepunkt ved albuen (og knokene for fingrene). <em>Da kan hånden bevege seg uten at kroppen gjør det.</em></li>
			<li><strong>Ingen hakk ved albuen:</strong> armen tones mykt inn mot kroppen, kroppen beholder en bit bak albuen, og armen roterer bare rundt albuen, ikke sidelengs. <em>Da synes aldri skjøten, selv når armen beveger seg.</em></li>
			<li><strong>Luft rundt fingrene:</strong> bildet går litt forbi fingertuppen. <em>Ellers kuttes fingeren flatt når armen beveger seg.</em></li>
			<li><strong>Hendene skal synes.</strong> Kunden toner ut nederst, så hendene må stå over uttoningen. <em>Kroppsspråket er halve følelsen.</em></li>
		</ul>
		{@render a11y([
			['Skjermleser', 'Kunden er pynt (aria-hidden). Humøret står som ord i scenen, og replikken leses som tekst.'],
			['Kontrast', 'Silhuetten ligger bak teksten. Boblene og svarvalgene har egen flate, så teksten alltid har nok kontrast.'],
			['Høy kontrast', 'Silhuetten bruker systemfargen GrayText, så den synes også i Windows høy kontrast.']
		])}
	</section>

	<!-- ─── HUMØR OG BEVEGELSE ─── -->
	<section id="humor" aria-labelledby="humor-tittel">
		<h2 id="humor-tittel">Humør og bevegelse</h2>
		<p class="forklaring">
			Hvert humør har sin egen farge, sine egne bølger og sitt eget kroppsspråk. Fargen er aldri alene: humøret står også
			som ord, og bevegelsene er ulike.
		</p>
		<!-- Tabellen kan rulles sideveis. Den må kunne få fokus, så den også kan rulles med piltastene (WCAG 2.1.1). -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="tabell-rull" tabindex="0" role="region" aria-label="Humør og bevegelse, kan rulles sideveis">
			<table>
				<thead>
					<tr>
						<th scope="col">Humør</th>
						<th scope="col">Lys og boble</th>
						<th scope="col">Bølger</th>
						<th scope="col">Kroppen</th>
						<th scope="col">Hendene</th>
						<th scope="col">Når kunden sier noe</th>
					</tr>
				</thead>
				<tbody>
					{#each humorer as h (h.humor)}
						<tr>
							<th scope="row">{h.navn}</th>
							<td>
								<span class="lys-prove" style="background: var(--color-humor-{h.humor})" aria-hidden="true"></span>
								<span class="lys-prove" style="background: var(--color-humor-boble-{h.humor})" aria-hidden="true"></span>
								<code>humor-{h.humor}</code>
							</td>
							<td>{h.bolger}</td>
							<td>{h.kropp}</td>
							<td>{h.hender}</td>
							<td>{h.reaksjon}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<h3>Regler for bevegelse</h3>
		<ul class="regler">
			<li><strong>Én reaksjon når kunden sier noe nytt,</strong> så rolig bevegelse mens hun venter. <em>Reaksjonen viser at noe skjedde, uten å ta oppmerksomheten fra teksten.</em></li>
			<li><strong>Ulike tider på hendene</strong> (for eksempel 2,6 s og 3,1 s). <em>Da beveger de seg ikke i takt, og det ser levende ut.</em></li>
			<li><strong>Små utslag:</strong> fingrene krølles høyst 7°. <em>Store bevegelser ser ut som tegnefilm og trekker blikket bort fra replikken.</em></li>
			<li><strong>Myk overgang mellom positurer</strong> (0,38 s, med litt uskarphet). <em>Det ser ut som kunden beveger seg, ikke som et bildebytte.</em></li>
			<li><strong>Redusert bevegelse:</strong> kunden står stille, bølgene blir én svak ring, og posituren byttes uten overgang. <em>Humøret synes fortsatt, men ingenting beveger seg.</em></li>
		</ul>
	</section>

	<!-- ─── MOBIL OG SKALERING ─── -->
	<section id="mobil" aria-labelledby="mobil-tittel">
		<h2 id="mobil-tittel">Mobil og skalering</h2>
		<ul class="regler">
			<li><strong>Forhåndsvisningen har to formater:</strong> skjerm (4 : 3) og mobil (stående, høyst 360 px bred). <em>De ansatte spiller både på PC og telefon.</em></li>
			<li><strong>Kunden skalerer med scenen,</strong> ikke med vinduet. Størrelsen regnes fra scenens bredde og høyde. <em>Da passer kunden like godt i et lite panel som på en stor skjerm.</em></li>
			<li><strong>På mobil står kunden bak det første svarvalget</strong> og toner ut nedover. <em>Det er lite plass, og teksten er viktigst.</em></li>
			<li><strong>Tekst brytes, aldri forminskes.</strong> Bobler og svar blir høyere når teksten er lang. <em>Ingen skal måtte zoome for å lese.</em></li>
			<li><strong>Zoom til 200 % og 320 px bredde</strong> uten at noe forsvinner eller må rulles to veier (WCAG 1.4.4 og 1.4.10). <em>Mange forstørrer skjermen.</em></li>
			<li><strong>Trykkflater minst 24 × 24 px med mus, og 44 × 44 px med finger.</strong> På berøringsskjerm (<code>pointer: coarse</code>) byttes målene til <code>--size-target</code>, som en variabelmodus. Små merker ser like ut, men flaten du trykker på rekker ut over og under. <em>Fingre treffer dårligere enn en mus.</em></li>
		</ul>
	</section>

	<!-- ─── TASTATUR OG SKJERMLESER ─── -->
	<section id="tastatur" aria-labelledby="tastatur-tittel">
		<h2 id="tastatur-tittel">Tastatur og skjermleser</h2>
		<!-- Tabellen kan rulles sideveis. Den må kunne få fokus, så den også kan rulles med piltastene (WCAG 2.1.1). -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="tabell-rull" tabindex="0" role="region" aria-label="Tastatur, kan rulles sideveis">
			<table>
				<thead>
					<tr><th scope="col">Tast</th><th scope="col">Hva skjer</th></tr>
				</thead>
				<tbody>
					<tr><th scope="row"><kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd></th><td>Neste eller forrige ting du kan trykke på, i samme rekkefølge som du leser</td></tr>
					<tr><th scope="row"><kbd>Enter</kbd> / <kbd>Mellomrom</kbd></th><td>Trykker på knappen, velger et svar i forhåndsvisningen</td></tr>
					<tr><th scope="row"><kbd>←</kbd> <kbd>→</kbd></th><td>Velger i en bryter. På håndtaket til et svar: flytter svaret til venstre eller høyre</td></tr>
					<tr><th scope="row"><kbd>↑</kbd> <kbd>↓</kbd> <kbd>Home</kbd> <kbd>End</kbd></th><td>Flytter i en åpen meny</td></tr>
					<tr><th scope="row"><kbd>Esc</kbd></th><td>Lukker menyen, fokus går tilbake til knappen</td></tr>
				</tbody>
			</table>
		</div>
		<ul class="regler">
			<li><strong>Synlig fokus på alt,</strong> i <code>--color-focus</code> med minst 3 : 1 mot bakgrunnen. <em>De som bruker tastatur må se hvor de er.</em></li>
			<li><strong>Fokus flyttes med vilje:</strong> «Publiser» med feil hopper til oppsummeringen, «Start på nytt» til første svar. <em>Ellers blir man stående igjen et sted som ikke lenger betyr noe.</em></li>
			<li><strong>Endringer leses opp</strong> med <code>role="status"</code> og <code>aria-live</code>: lagret, poeng, publisert. <em>Det som skjer på skjermen, skal også høres.</em></li>
			<li><strong>Klokka starter når du trykker «Start»,</strong> og stopper når forhåndsvisningen skjules. <em>En tidsfrist du ikke har bedt om, stresser, og WCAG 2.2.1 krever at man har kontroll over tid.</em></li>
			<li><strong>Riktig språk på tekst:</strong> <code>lang</code> på «English» i språkvalget. <em>Da uttaler skjermleseren ordet riktig.</em></li>
		</ul>
	</section>
	</div>
	</div>
</div>

<style>
	.side {
		box-sizing: border-box;
		/* Plass til sidemenyen og innholdet ved siden av hverandre */
		max-width: calc(var(--layout-max-width) + var(--layout-menu-min) + var(--space-2xl));
		margin-inline: auto;
		padding: var(--space-xl) var(--space-l) var(--space-3xl);
		display: flex;
		flex-direction: column;
		gap: var(--space-2xl);
	}

	.topp {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start; /* temavalget står øverst, ved tittelen */
		justify-content: space-between;
		gap: var(--space-l);
	}
	.topp-valg {
		display: flex;
		align-items: center;
		gap: var(--space-m);
	}
	.tilbake {
		display: inline-flex;
		align-items: center;
		min-height: var(--dimension-24);
		color: var(--color-link);
		font-size: var(--font-size-small);
	}
	.eyebrow {
		margin: 0;
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	h1 {
		margin: var(--space-xs) 0;
		font-family: var(--font-heading);
		font-size: var(--font-size-h1);
		line-height: var(--line-height-heading);
	}
	h2 {
		margin: 0 0 var(--space-s);
		font-size: var(--font-size-h2);
		line-height: var(--line-height-heading);
		text-wrap: balance;
	}
	h3 {
		margin: var(--space-l) 0 var(--space-s);
		font-size: var(--font-size-h4);
	}
	.ingress,
	.forklaring {
		margin: 0 0 var(--space-m);
		max-width: 65ch;
		color: var(--color-text-muted);
		text-wrap: pretty;
	}
	code {
		font-family: var(--font-code);
		font-size: var(--font-size-caption);
	}

	/* Stikkordene øverst: hva systemet sørger for */
	.egenskaper {
		margin: 0;
		padding-left: var(--space-m);
		max-width: 65ch;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		color: var(--color-text-muted);
	}
	.egenskaper strong {
		color: var(--color-text);
	}

	/* Sidemeny til venstre, innholdet til høyre. Som to kolonner med auto layout i Figma. */
	.oppsett {
		display: grid;
		grid-template-columns: var(--layout-menu-min) minmax(0, 1fr);
		gap: var(--space-2xl);
		align-items: start;
	}
	.seksjoner {
		display: flex;
		flex-direction: column;
		gap: var(--space-2xl);
		min-width: 0;
	}
	/* Menyen står fast mens du ruller, og ruller selv hvis vinduet er lavt */
	.innhold {
		position: sticky;
		top: var(--space-l);
		max-height: calc(100vh - 2 * var(--space-l));
		overflow-y: auto;
		font-size: var(--font-size-small);
	}
	.innhold ul {
		list-style: none;
		margin: 0 0 var(--space-m);
		padding: 0;
	}
	.meny-gruppe {
		margin: 0 0 var(--space-xs);
		padding-left: var(--space-s);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-subtle);
	}
	/* Minst 24 px høye trykkflater (WCAG 2.5.8): luften ligger inni lenken, ikke mellom radene */
	.innhold a {
		display: flex;
		align-items: center;
		min-height: var(--dimension-24);
		padding: var(--space-xs) var(--space-s);
		border-radius: var(--radius-s);
		color: var(--color-text-muted);
		text-decoration: none;
	}
	.innhold a:hover {
		color: var(--color-text);
		background: var(--color-surface-muted);
	}
	/* Delen du leser: «her er du», samme look som den åpne samtalen i verktøyet */
	.innhold a[aria-current] {
		color: var(--color-text);
		font-weight: var(--font-weight-button);
		background: var(--color-selected-surface);
		box-shadow: inset var(--dimension-3) 0 0 var(--color-accent);
	}
	@media (forced-colors: active) {
		.innhold a[aria-current] {
			border-left: var(--dimension-3) solid Highlight;
		}
	}

	/* Smalere skjerm: menyen står over innholdet som en rad med lenker */
	@media (max-width: 56rem) {
		.oppsett {
			grid-template-columns: minmax(0, 1fr);
		}
		.innhold {
			position: static;
			max-height: none;
			display: flex;
			flex-wrap: wrap;
			gap: 0 var(--space-m);
			padding-block: var(--space-xs);
			border-block: var(--border-width-thin) solid var(--color-border);
		}
		.meny-gruppe {
			display: none;
		}
		.innhold ul {
			display: contents;
		}
		.innhold a {
			padding-inline: 0;
			color: var(--color-link);
		}
		.innhold a[aria-current] {
			background: none;
			box-shadow: none;
		}
	}

	section {
		scroll-margin-top: var(--space-l);
	}

	.regler {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		margin: 0;
		padding-left: var(--space-l);
		max-width: 75ch;
	}
	.regler em {
		color: var(--color-text-muted);
	}

	/* Logo */
	.logo-visning {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-m);
	}
	.logo-stor {
		display: grid;
		place-items: center;
		padding: var(--space-l);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
	}
	.logo-topp {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
	}

	/* Tokens */
	.flyt {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(var(--dimension-240), 1fr));
		gap: var(--space-s);
		margin: 0 0 var(--space-m);
		padding: 0;
		list-style: none;
		counter-reset: steg;
	}
	.flyt li {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-m);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
		font-size: var(--font-size-small);
		counter-increment: steg;
	}
	/* Nummer foran, så rekkefølgen synes */
	.flyt strong::before {
		content: counter(steg) '. ';
		color: var(--color-text-muted);
	}
	.flyt span {
		color: var(--color-text-muted);
	}
	.skalaer {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.skalaer li {
		display: grid;
		grid-template-columns: var(--dimension-120) 1fr;
		align-items: center;
		gap: var(--space-s);
		font-size: var(--font-size-small);
	}
	.skala {
		display: flex;
		flex-wrap: wrap;
		gap: var(--dimension-2);
	}
	.skala-prove {
		width: var(--dimension-32);
		height: var(--dimension-32);
		border-radius: var(--radius-s);
		border: var(--border-width-thin) solid var(--color-border);
	}

	/* Farger */
	.farger {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--dimension-280), 1fr));
		gap: var(--space-s);
	}
	.farge {
		display: flex;
		gap: var(--space-s);
		align-items: flex-start;
		padding: var(--space-s);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
	}
	.prove {
		flex-shrink: 0;
		display: grid;
		place-items: center;
		width: var(--dimension-56);
		height: var(--dimension-56);
		border-radius: var(--radius-s);
		border: var(--border-width-thin) solid var(--color-border);
		font-weight: var(--font-weight-button);
	}
	.farge-tekst {
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
		font-size: var(--font-size-small);
		min-width: 0;
	}
	.farge-tekst code {
		overflow-wrap: anywhere;
	}
	.kontrast {
		color: var(--color-text-muted);
		font-size: var(--font-size-caption);
	}
	.kontrast.svak {
		color: var(--color-danger);
	}

	/* Typografi */
	.typo,
	.avstander,
	.hjorner,
	.ikoner {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.typo li {
		display: grid;
		grid-template-columns: var(--dimension-160) 1fr;
		align-items: baseline;
		gap: var(--space-m);
		padding-block: var(--space-xs);
		border-bottom: var(--border-width-thin) solid var(--color-border);
	}
	.typo code,
	.avstander code {
		color: var(--color-text-muted);
	}
	.hud-prove {
		font-family: var(--font-code);
		font-size: var(--font-size-micro);
		letter-spacing: var(--letter-spacing-eyebrow);
	}

	/* Avstander og hjørner */
	.avstander li {
		display: grid;
		grid-template-columns: var(--dimension-160) 1fr;
		align-items: center;
		gap: var(--space-m);
		padding-block: var(--dimension-4);
	}
	.stolpe {
		height: var(--space-s);
		background: var(--color-text-muted);
		border-radius: var(--radius-s);
	}
	.hjorner {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-l);
		margin-top: var(--space-l);
	}
	.hjorner li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
	}
	.hjorne {
		width: var(--dimension-64);
		height: var(--dimension-64);
		background: var(--color-surface-muted);
		border: var(--border-width-thin) solid var(--color-border-strong);
	}

	/* Ikoner */
	.ikoner {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--dimension-120), 1fr));
		gap: var(--space-xs);
	}
	.ikoner li {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs);
		color: var(--color-text);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-s);
	}
	.ikoner code {
		color: var(--color-text-muted);
	}

	/* Prøveflater for komponentene */
	.proveflate {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		padding: var(--space-l);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
	}
	.proveflate.kolonne {
		flex-direction: column;
		align-items: stretch;
		max-width: var(--dimension-520);
	}
	.publiser-rad {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-s);
	}
	.publiser-status {
		margin: 0 auto 0 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}
	/* Testvarianter med godkjent kontrast */
	.testvariant {
		max-width: var(--dimension-520);
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		padding: var(--space-m);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
	}
	.maalinger {
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
		margin: 0;
		padding: var(--space-s) 0 0;
		list-style: none;
		border-top: var(--border-width-thin) solid var(--color-border);
		font-size: var(--font-size-caption);
	}
	.maalinger li {
		display: flex;
		justify-content: space-between;
		gap: var(--space-s);
		color: var(--color-text-muted);
	}
	.maalinger li.svak {
		color: var(--color-danger);
	}

	.merke-rad {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-s);
	}

	/* Stegkort: verktøylinje over, steg under hverandre, på samme bakgrunn som i verktøyet */
	.eks-verktoy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-s);
		margin-bottom: var(--space-m);
	}
	.eks-status {
		margin: 0 auto 0 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}
	.eks-steg {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		padding: var(--space-l);
		background: var(--color-background);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
	}

	.kort-rad {
		align-items: stretch;
	}
	/* Eksempel: «her er du», samme strek som den åpne samtalen i listen */
	.her-er-du {
		padding: var(--space-s) var(--space-m);
		background: var(--color-selected-surface);
		border: var(--border-width-thin) solid var(--color-field-border);
		border-radius: var(--radius-m);
		box-shadow: inset var(--dimension-3) 0 0 var(--color-accent);
		font-weight: var(--font-weight-button);
	}
	/* Eksempel: status som prikk og ord, som i samtalelisten */
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-caption);
		color: var(--color-text-muted);
	}
	.status::before {
		content: '';
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
		background: var(--color-text-subtle);
	}
	.status-publisert::before { background: var(--color-kvalitet-bra); }
	.status-endret::before { background: var(--color-kvalitet-ok); }
	@media (forced-colors: active) {
		.status::before { background: CanvasText; }
		.her-er-du { border-left: var(--dimension-3) solid Highlight; }
	}
	.kort-rad > :global(*) {
		flex: 1 1 var(--dimension-160);
	}
	.kort-tekst {
		margin: 0;
	}

	/* Karakterene */
	.karakter-valg {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-m) var(--space-xl);
		margin-bottom: var(--space-m);
	}
	/* Samme flate som panelet i verktøyet, så forhåndsvisningen ser lik ut */
	.karakter-prove {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		max-width: var(--dimension-680);
		padding: var(--space-m);
		background: var(--color-surface-sunken);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
	}
	.kunder {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--dimension-240), 1fr));
		gap: var(--space-s);
	}
	.kunder li {
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
		padding: var(--space-s);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
		font-size: var(--font-size-small);
	}
	.kunder span {
		color: var(--color-text-muted);
	}

	/* Tabeller: kan rulles sideveis på smale skjermer, i stedet for at siden blir bredere */
	.tabell-rull {
		overflow-x: auto;
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
		margin-bottom: var(--space-m);
	}
	table {
		width: 100%;
		min-width: var(--dimension-680);
		border-collapse: collapse;
		font-size: var(--font-size-small);
	}
	th,
	td {
		padding: var(--space-xs) var(--space-s);
		text-align: left;
		vertical-align: top;
		border-bottom: var(--border-width-thin) solid var(--color-border);
	}
	thead th {
		background: var(--color-surface);
		color: var(--color-text-muted);
		font-weight: var(--font-weight-button);
	}
	tbody tr:last-child > * {
		border-bottom: none;
	}
	.lys-prove {
		display: inline-block;
		width: var(--dimension-16);
		height: var(--dimension-16);
		margin-right: var(--dimension-4);
		vertical-align: middle;
		border-radius: var(--radius-full);
		border: var(--border-width-thin) solid var(--color-border-strong);
	}
	kbd {
		display: inline-block;
		padding: 0 var(--dimension-4);
		font-family: var(--font-code);
		font-size: var(--font-size-caption);
		background: var(--color-surface-muted);
		border: var(--border-width-thin) solid var(--color-border-strong);
		border-radius: var(--radius-s);
	}

	/* Smal skjerm: mindre luft rundt siden, og tilgjengelighets-listen under hverandre */
	@media (max-width: 40rem) {
		.side {
			padding-inline: var(--space-m);
		}
		.side .a11y {
			grid-template-columns: 1fr;
		}
		.side .a11y dd {
			margin-bottom: var(--space-xs);
		}
		.typo li,
		.avstander li {
			grid-template-columns: 1fr;
			gap: var(--dimension-4);
		}
	}

	.a11y {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: var(--space-xs) var(--space-m);
		margin: var(--space-m) 0 0;
		font-size: var(--font-size-small);
	}
	.a11y dt {
		font-weight: var(--font-weight-button);
	}
	.a11y dd {
		margin: 0;
		color: var(--color-text-muted);
	}
</style>
