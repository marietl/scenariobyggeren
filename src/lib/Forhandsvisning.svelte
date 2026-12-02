<!--
	Forhåndsvisning: slik ser de ansatte samtalen, som en scene med kunden i bakgrunnen.
	Kan vises som på skjerm eller på mobil.
	Her kan ingenting endres. Du kan prøve samtalen: velge svar, se tilbakemelding og poeng.
-->
<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { tick, untrack } from 'svelte';
	// asset() setter riktig start på bildestien: «/bilder/…» når verktøyet kjører alene,
	// «/prototyper/scenariobyggeren/bilder/…» når det ligger i porteføljen.
	import { asset } from '$app/paths';
	import type { Scenario, Svar } from '#lib/types.ts';
	import { poengFor } from '#lib/scenario.ts';
	import { t, humorTekst, kvalitetTekst } from '#lib/i18n.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import Badge from '#lib/ui/Badge.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Icon from '#lib/ui/Icon.svelte';

	// fokusId: steget du jobber med i editoren. Telefonen hopper dit.
	// kompakt: bare telefonen, uten Skjerm/Mobil-valget og teksten under. Brukes i galleriet med alle kundene.
	let {
		scenario,
		fokusId = null,
		kompakt = false,
		fyll = false,
		aktiv = true,
		startVisning = 'skjerm',
		utenValg = false
	}: {
		scenario: Scenario;
		fokusId?: string | null;
		kompakt?: boolean;
		/** Mobil: verktøyet kjører selv på en telefon. Da vises bare mobilvisningen, og den fyller panelet,
		 *  som skjermen den ansatte faktisk ser. Laptop-visningen blir for liten til å lese på en telefon. */
		fyll?: boolean;
		/** Synes forhåndsvisningen nå? På mobil er den skjult mens du redigerer. Da står klokka stille. */
		aktiv?: boolean;
		/** Hvilken visning som er valgt først. Casen på porteføljen starter på mobil. */
		startVisning?: 'skjerm' | 'mobil';
		/** Skjul Skjerm/Mobil-valget. Mobilsiden i casen viser bare mobilen, så valget ville bare forvirre. */
		utenValg?: boolean;
	} = $props();

	let aktivId = $state(untrack(() => scenario.forsteSteg));
	let valgtSvar = $state<Svar | null>(null); // Svaret den ansatte nettopp valgte
	let poeng = $state(0);
	let visning = $state<'skjerm' | 'mobil'>(untrack(() => (kompakt || fyll ? 'mobil' : startVisning)));
	// Fyller panelet: bare mobil, uansett hva som var valgt
	$effect(() => {
		if (fyll) visning = 'mobil';
	});

	// ─── Fast størrelse, skalert ned som et bilde ───
	// Begge visningene bygges i en fast størrelse, som en ramme i Figma, og krymper som et skjermbilde
	// når det ikke er plass. Da ser innholdet likt ut uansett hvor stort panelet er.
	//   Skjerm: 800 × 500 (laptop, 16 : 10). Krymper til bredden av panelet.
	//   Mobil: 360 × 779 (samme form som en iPhone, 390 × 844). Krymper til høyden, aldri under 75 %.
	const SKJERM_BREDDE = 800;
	const TELEFON_HOYDE = 779;
	let sceneEl = $state<HTMLElement>();
	let skala = $state(1);
	let fyllHoyde = $state(0); // høyden telefonen får når den fyller panelet (før den skaleres)

	function malSkala() {
		if (!sceneEl?.parentElement) return;
		if (visning === 'skjerm') {
			skala = Math.min(1, sceneEl.parentElement.clientWidth / SKJERM_BREDDE);
			return;
		}
		// Kompakt (galleriet): telefonen krymper til bredden den får, så alle kundene får plass ved siden av hverandre
		if (kompakt) {
			skala = Math.min(1, sceneEl.parentElement.clientWidth / 360);
			return;
		}
		const panel = sceneEl.closest('aside');
		const bunn = panel ? panel.getBoundingClientRect().bottom : innerHeight;
		// Hvor scenen starter, som om panelet ikke var rullet. 48 px til teksten under.
		const topp = sceneEl.getBoundingClientRect().top + (panel?.scrollTop ?? 0);
		// Fyll: telefonen er like bred som panelet, og så høy som plassen som er igjen.
		// Høyden varierer, akkurat som på ekte telefoner. Kunden plasseres i prosent, så hun passer uansett.
		if (fyll) {
			skala = Math.min(1.15, sceneEl.parentElement.clientWidth / 360);
			const ledig = bunn - topp - 24; // luften nederst i panelet
			fyllHoyde = Math.max(480, ledig / skala); // aldri lavere enn 480, da ruller panelet i stedet
			return;
		}
		skala = Math.min(1, Math.max(0.75, (bunn - topp - 48) / TELEFON_HOYDE));
	}
	// Mål på nytt når visningen byttes, og når panelet eller vinduet endrer størrelse
	$effect(() => {
		void visning;
		if (!sceneEl?.parentElement) return;
		malSkala();
		const observer = new ResizeObserver(malSkala);
		observer.observe(sceneEl.parentElement);
		addEventListener('resize', malSkala);
		return () => {
			observer.disconnect();
			removeEventListener('resize', malSkala);
		};
	});

	const aktivtSteg = $derived(scenario.steg.find((s) => s.id === aktivId));
	// Steget som kunden snakker fra. Når du har svart, svarer kunden med en gang med neste replikk,
	// så du ser hvordan svaret ditt virket. «Fortsett» viser så valgene for det nye steget.
	const replikkSteg = $derived(
		(valgtSvar?.nesteSteg && scenario.steg.find((s) => s.id === valgtSvar!.nesteSteg)) || aktivtSteg
	);
	const navn = $derived(scenario.kundeNavn.trim() || t('kunden'));
	const humor = $derived(aktivtSteg?.humor ?? 'rolig');

	// Kroppsspråk etter humør. Hver positur er delt i lag: kroppen, og underarm med hånd for seg,
	// så hendene kan bevege seg rundt albuen (pivot = albuen, i prosent av bildet).
	// hode: hvor hodet står i bildet (fra venstre). Alle positurer plasseres etter hodet,
	// så hodet står på samme sted når han bytter positur.
	// fingre: valgfritt eget lag som rykker rundt knokene (pivot), oppå armen
	type Arm = { bilde: string; side: 'v' | 'h'; pivot: string; fingre?: { bilde: string; pivot: string }; bevegelse?: string };
	// bevegelse: egen animasjon for armen (for eksempel «peke»). Ellers brukes den som hører til humøret.
	type Positur = { forhold: string; hode: string; kropp: string; armer: Arm[]; skala?: number };
	// skala: hvor stor posituren vises i forhold til «rolig», så hodet blir like stort i alle humør.
	// Regnet ut fra hvor bredt hodet er i hvert bilde: skala = (hodebredde / bildehøyde i rolig)
	// delt på (hodebredde / bildehøyde i denne posituren). Sjekket ved å legge alle ved siden av hverandre.

	const poserMann: Record<string, Positur> = {
		rolig: { forhold: '579 / 900', hode: '49.0%', skala: 1.00, kropp: asset('bilder/kunde-silhuett.webp'), armer: [] },
		irritert: {
			forhold: '837 / 900',
			hode: '48.3%', skala: 0.94,
			kropp: asset('bilder/kunde-irritert-kropp.webp'),
			armer: [{ bilde: asset('bilder/kunde-irritert-arm-v.webp'), side: 'v', pivot: '21.5% 66.7%' }]
		},
		sint: {
			forhold: '761 / 841',
			hode: '47.0%', skala: 0.99,
			kropp: asset('bilder/kunde-sint-kropp.webp'),
			armer: [
				{
					bilde: asset('bilder/kunde-sint-arm-v.webp'),
					side: 'v',
					pivot: '19.7% 66.6%',
					fingre: { bilde: asset('bilder/kunde-sint-fingre-v.webp'), pivot: '11.2% 60%' }
				},
				{
					bilde: asset('bilder/kunde-sint-arm-h.webp'),
					side: 'h',
					pivot: '80.4% 66.6%',
					fingre: { bilde: asset('bilder/kunde-sint-fingre-h.webp'), pivot: '92% 59.5%' }
				}
			]
		},
		fornoyd: {
			forhold: '910 / 863',
			hode: '49.7%', skala: 1.05,
			kropp: asset('bilder/kunde-vennlig-kropp.webp'),
			armer: [
				{ bilde: asset('bilder/kunde-vennlig-arm-v.webp'), side: 'v', pivot: '23.1% 69.5%' },
				{ bilde: asset('bilder/kunde-vennlig-arm-h.webp'), side: 'h', pivot: '76.9% 69.5%' }
			]
		}
	};
	// Kvinnen: rolig og irritert er ett helt bilde hver. Sint har armene som egne lag, som mannen.
	// Fornøyd bruker samme positur som rolig.
	const kvinneRolig: Positur = { forhold: '581 / 900', hode: '42.1%', skala: 1.00, kropp: asset('bilder/kunde-kvinne-rolig.webp'), armer: [] };
	const poserKvinne: Record<string, Positur> = {
		rolig: kvinneRolig,
		fornoyd: kvinneRolig,
		// Irritert: «hva da?!» – underarmene er egne lag og løftes litt, oppgitt
		irritert: { forhold: '1270 / 900', hode: '48.0%', skala: 1.00, kropp: asset('bilder/kunde-kvinne-irritert-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kvinne-irritert-arm-v.webp'), side: 'v', pivot: '32.7% 85.0%', bevegelse: 'oppgitt-v' }, { bilde: asset('bilder/kunde-kvinne-irritert-arm-h.webp'), side: 'h', pivot: '67.3% 85.0%', bevegelse: 'oppgitt-h' }] },
		// Sint: ditt bilde, delt i lag. Underarm med hånd er egne lag som svinger rundt albuen (pivot).
		sint: {
			forhold: '800 / 1013',
			hode: '50.2%', skala: 1.00,
			kropp: asset('bilder/kunde-kvinne-sint-kropp.webp'),
			armer: [
				{
					bilde: asset('bilder/kunde-kvinne-sint-arm-v.webp'),
					side: 'v',
					pivot: '20% 83.9%',
					fingre: { bilde: asset('bilder/kunde-kvinne-sint-fingre-v.webp'), pivot: '6% 64.2%' }
				},
				{
					bilde: asset('bilder/kunde-kvinne-sint-arm-h.webp'),
					side: 'h',
					pivot: '80.6% 83.9%',
					fingre: { bilde: asset('bilder/kunde-kvinne-sint-fingre-h.webp'), pivot: '95.2% 63.2%' }
				}
			]
		}
	};

	// Flere kunder, ett helt bilde per humør (uten egne lag for armene).
	// Hentet fra arkene med silhuetter. Hver kunde har samme person i alle fire humør.
	const flereKunder: Record<string, Record<string, Positur>> = {
		kort: {
			rolig: { forhold: '557 / 900', hode: '50.5%', skala: 1.00, kropp: asset('bilder/kunde-kort-rolig.webp'), armer: [] },
			// Irritert: skuldertrekk med håndflatene opp («hva skal jeg gjøre da?»), samme frisyre som resten av serien
			// Irritert: skuldertrekk – underarmene er egne lag og vippes opp i små rykk
			irritert: { forhold: '1079 / 900', hode: '51.7%', skala: 0.93, kropp: asset('bilder/kunde-kort-irritert-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kort-irritert-arm-v.webp'), side: 'v', pivot: '26.9% 77.8%', bevegelse: 'trekk-v' }, { bilde: asset('bilder/kunde-kort-irritert-arm-h.webp'), side: 'h', pivot: '74.6% 75.6%', bevegelse: 'trekk-h' }] },
			// Peker: armen er et eget lag som stikker fram, som når man peker hardt på noe
			sint: {
				forhold: '875 / 900',
				hode: '54.3%', skala: 0.90,
				kropp: asset('bilder/kunde-kort-sint-kropp.webp'),
				armer: [{ bilde: asset('bilder/kunde-kort-sint-arm.webp'), side: 'v', pivot: '28.3% 47.8%', bevegelse: 'peke' }]
			},
			fornoyd: { forhold: '1214 / 900', hode: '48.2%', skala: 0.90, kropp: asset('bilder/kunde-kort-fornoyd-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kort-fornoyd-arm-v.webp'), side: 'v', pivot: '28.8% 41.1%' }, { bilde: asset('bilder/kunde-kort-fornoyd-arm-h.webp'), side: 'h', pivot: '70.8% 37.8%' }] },
		},
		// Yasmin: alle fire fra samme ark (store krøller og hettegenser), så hun ser lik ut i alle humør.
		// Rolig og fornøyd er hele bilder. Fornøyd: hendene bak hodet, avslappet.
		kroller: {
			rolig: { forhold: '608 / 900', hode: '40.9%', skala: 1.00, kropp: asset('bilder/kunde-kroller-rolig.webp'), armer: [] },
			irritert: { forhold: '1075 / 900', hode: '47.7%', skala: 1.01, kropp: asset('bilder/kunde-kroller-irritert-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kroller-irritert-arm-v.webp'), side: 'v', pivot: '15.8% 67.8%' }, { bilde: asset('bilder/kunde-kroller-irritert-arm-h.webp'), side: 'h', pivot: '81.9% 67.8%' }] },
			sint: { forhold: '720 / 900', hode: '51.7%', skala: 1.05, kropp: asset('bilder/kunde-kroller-sint-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kroller-sint-arm-v.webp'), side: 'v', pivot: '8.3% 72.2%' }, { bilde: asset('bilder/kunde-kroller-sint-arm-h.webp'), side: 'h', pivot: '87.5% 71.1%' }] },
			// Fornøyd: hendene bak hodet. Albuene er egne lag og vugger rolig, avslappet
			fornoyd: { forhold: '847 / 900', hode: '48.4%', skala: 1.03, kropp: asset('bilder/kunde-kroller-fornoyd-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-kroller-fornoyd-arm-v.webp'), side: 'v', pivot: '18.9% 23.9%', bevegelse: 'vugge-v' }, { bilde: asset('bilder/kunde-kroller-fornoyd-arm-h.webp'), side: 'h', pivot: '81.5% 23.9%', bevegelse: 'vugge-h' }] },
		},
		langt: {
			rolig: { forhold: '647 / 900', hode: '51.4%', skala: 1.00, kropp: asset('bilder/kunde-langt-rolig.webp'), armer: [] },
			// Irritert: 16 px ekstra plass til høyre, så fingertuppen ikke kuttes. Kroppen er fylt inn bak albuen, så det ikke blir et hakk i genseren.
			irritert: { forhold: '739 / 900', hode: '51.7%', skala: 1.00, kropp: asset('bilder/kunde-langt-irritert-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-langt-irritert-arm-h.webp'), side: 'h', pivot: '63.6% 68.9%', bevegelse: 'peke-h' }] },
			sint: { forhold: '709 / 900', hode: '47.2%', skala: 1.07, kropp: asset('bilder/kunde-langt-sint-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-langt-sint-arm-v.webp'), side: 'v', pivot: '8.5% 66.7%', bevegelse: 'dirre-v' }, { bilde: asset('bilder/kunde-langt-sint-arm-h.webp'), side: 'h', pivot: '84.6% 77.8%', bevegelse: 'dirre-h' }] },
			fornoyd: { forhold: '916 / 900', hode: '45.6%', skala: 1.03, kropp: asset('bilder/kunde-langt-fornoyd-kropp.webp'), armer: [{ bilde: asset('bilder/kunde-langt-fornoyd-arm-v.webp'), side: 'v', pivot: '21.8% 60.0%' }, { bilde: asset('bilder/kunde-langt-fornoyd-arm-h.webp'), side: 'h', pivot: '80.2% 62.2%' }] },
		},
	};

	// Alle kundene samlet. Hvilken som brukes, kommer fra valget under «Om samtalen».
	const alleKunder: Record<string, Record<string, Positur>> = { mann: poserMann, kvinne: poserKvinne, ...flereKunder };
	const poser = $derived(alleKunder[scenario.kundeFigur ?? 'mann'] ?? poserMann);

	// Alle bildene lastes på forhånd, så byttet mellom positurer ikke blinker
	const alleBilder = [
		...new Set(
			Object.values(alleKunder).flatMap((sett) => Object.values(sett)).flatMap((p) => [
				p.kropp,
				...p.armer.flatMap((a) => (a.fingre ? [a.bilde, a.fingre.bilde] : [a.bilde]))
			])
		)
	];
	// Humøret i scenen. Når den ansatte har svart, reagerer kunden med en gang:
	// scenen viser humøret i kundens neste replikk, før du trykker «Fortsett».
	// Finnes ingen neste replikk, roer et bra svar ham ned og et dårlig svar gjør ham sint.
	const sceneHumor = $derived.by(() => {
		if (!valgtSvar) return humor;
		const neste = valgtSvar.nesteSteg ? scenario.steg.find((s) => s.id === valgtSvar!.nesteSteg) : null;
		if (neste) return neste.humor;
		if (valgtSvar.kvalitet === 'bra') return 'rolig';
		if (valgtSvar.kvalitet === 'darlig') return 'sint';
		return humor;
	});

	const positur = $derived(poser[sceneHumor]);

	// Den bredeste posituren til denne kunden (bredde ÷ høyde × skala).
	// Alle positurene får plass ut fra denne, så kunden ikke krymper når hun slår ut med armene.
	const tall = (forhold: string) => {
		const [b, h] = forhold.split('/').map(Number);
		return b / h;
	};
	const bredest = $derived(Math.max(...Object.values(poser).map((p) => tall(p.forhold) * (p.skala ?? 1))));

	// ─── Overgang mellom positurer ───
	// Den gamle toner ut mens den nye toner inn, med litt uskarphet underveis.
	// Uskarpheten ligner bevegelsesuskarphet, så det ser ut som han flytter armene.
	const rolig =
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	function overgang(_node: Element, { inn }: { inn: boolean }) {
		return {
			duration: rolig ? 0 : 380,
			delay: inn && !rolig ? 60 : 0,
			easing: cubicOut,
			// t går fra 0 til 1 når noe kommer inn, og fra 1 til 0 når noe går ut
			css: (t: number) =>
				`opacity: ${t};
				 filter: blur(${(1 - t) * 3}px);
				 transform: scale(${inn ? 1 + (1 - t) * 0.02 : 0.98 + t * 0.02});
				 transform-origin: 50% 100%;`
		};
	}
	const erForste = $derived(aktivId === scenario.forsteSteg);
	// Et steg uten svar betyr at samtalen er ferdig
	const ferdig = $derived(!!aktivtSteg && aktivtSteg.svar.length === 0);

	// Når du velger et steg i editoren, viser telefonen det steget fra start
	$effect(() => {
		if (fokusId) {
			aktivId = fokusId;
			untrack(() => {
				valgtSvar = null;
				forSent = false;
			});
		}
	});

	// Hvilken gjennomspilling dette er. Øker hver gang du trykker «Start på nytt».
	// Brukes i {#key} og i klokka, så alt starter helt på nytt, også når du allerede står på første steg.
	let runde = $state(0);

	// Betenkningstid: telles ned mens den ansatte ikke har svart ennå.
	// Klokka starter ikke av seg selv: du trykker «Start» først. En klokke som går uten at du har bedt om det,
	// stresser, særlig på mobil, og WCAG 2.2.1 sier at man skal ha kontroll over tidsfrister.
	// I galleriet med alle kundene (kompakt) er det ingen klokke.
	let startet = $state(false);
	// Skjules forhåndsvisningen (du går til «Rediger» på mobil), stopper klokka.
	// Kommer du tilbake, trykker du «Start» igjen, så tiden aldri renner ut mens du ikke ser.
	$effect(() => {
		if (!aktiv) startet = false;
	});
	let tidIgjen = $state<number | null>(null);
	const frist = $derived(aktivtSteg?.tidsfrist ?? null);

	$effect(() => {
		void runde; // ny runde = klokka starter på nytt
		const venter = !valgtSvar && !ferdig;
		if (!frist || !venter || !startet || kompakt) {
			tidIgjen = null;
			return;
		}
		tidIgjen = frist;
		const klokke = setInterval(() => {
			tidIgjen = Math.max(0, (tidIgjen ?? 0) - 1);
			if (tidIgjen === 0) {
				clearInterval(klokke);
				tidenGikkUt();
			}
		}, 1000);
		// Ryddes bort når steget byttes eller den ansatte svarer
		return () => clearInterval(klokke);
	});

	// Tiden er ute: å ikke svare er også et svar.
	// Det teller som et dårlig svar, og samtalen går dit det dårlige svaret ville gått.
	let forSent = $state(false);

	function tidenGikkUt() {
		if (!aktivtSteg || valgtSvar) return;
		const darlig = aktivtSteg.svar.find((s) => s.kvalitet === 'darlig');
		forSent = true;
		valgtSvar = {
			id: 'stillhet',
			tekst: t('duSaIngenting'),
			kvalitet: 'darlig',
			tilbakemelding: t('forSentTilbakemelding'),
			nesteSteg: darlig?.nesteSteg ?? null
		};
	}

	// Prøv igjen: samme steg på nytt, med full tid. Ingen poeng er gitt, så ingenting trekkes fra.
	function provIgjen() {
		valgtSvar = null;
		forSent = false;
	}

	function velg(svar: Svar) {
		valgtSvar = svar;
		poeng += poengFor[svar.kvalitet];
	}

	function fortsett() {
		if (valgtSvar?.nesteSteg) aktivId = valgtSvar.nesteSteg;
		valgtSvar = null;
		forSent = false;
	}

	// Er det noe å starte på nytt? Bare når du har svart, gått videre eller fått poeng.
	const harSpilt = $derived(aktivId !== scenario.forsteSteg || valgtSvar !== null || forSent || poeng > 0);

	async function startPaNytt() {
		aktivId = scenario.forsteSteg;
		valgtSvar = null;
		forSent = false;
		poeng = 0;
		runde++;
		startet = true; // du ba selv om å starte, så klokka går med en gang
		// Knappen forsvinner når alt er nullstilt. Flytt fokus til første svarvalg,
		// så tastaturbrukere ikke havner øverst på siden.
		await tick();
		document.querySelector<HTMLElement>('.scene .valg-knapp')?.focus();
	}
</script>

<!-- Last inn alle posisjonene med en gang, så bildet ikke blinker første gang humøret endres -->
<svelte:head>
	{#each alleBilder as bilde (bilde)}
		<link rel="preload" as="image" href={bilde} type="image/webp" />
	{/each}
</svelte:head>

<div class="ramme">
	{#if !kompakt}
	<div class="verktoy">
		{#if !fyll && !utenValg}
		<SegmentedControl
			label={t('visSom')}
			hideLabel
			bind:value={visning}
			options={[
				{ label: t('skjerm'), value: 'skjerm' },
				{ label: t('mobil'), value: 'mobil' }
			]}
		/>
		{/if}
		<!-- Spill samtalen fra begynnelsen igjen, så du kan prøve alle veiene før du publiserer.
		     Vises bare når det er noe å starte på nytt. -->
		{#if harSpilt}
			<Button variant="ghost" size="s" onclick={startPaNytt}>
				<Icon name="refresh" size="s" />
				{t('startPaNytt')}
			</Button>
		{/if}
	</div>
	{/if}

	<!-- --lys: fargen på lyset i scenen, etter hvordan kunden har det -->
	<div
		class="scene scene--{visning}"
		class:scene--fyll={fyll}
		bind:this={sceneEl}
		style="--lys: var(--color-humor-{sceneHumor}); --skala-visning: {skala}; --fyll-hoyde: {fyllHoyde}px"
		aria-label={t('forhandsvisningAria')}
	>
		<!-- Kunden står i bakgrunnen. Bildet er bare en form; fargen kommer fra tokens.
		     Ytre del: én kort reaksjon hver gang kunden sier noe nytt ({#key} starter den på nytt).
		     Indre del: rolig pust hele tiden, raskere når kunden er sint. -->
		<!-- Klippet: et vindu på størrelse med scenen. Kunden står litt under kanten,
		     og det som stikker utenfor, skjules. Da synes aldri bunnen av bildet når han hopper. -->
		<div class="person-klipp" aria-hidden="true">
		<!-- Ny positur både når kunden sier noe nytt og når han reagerer på svaret ditt -->
		{#key `${runde}-${aktivId}-${sceneHumor}`}
			<!-- Ytterst: overgangen. Den ligger på sitt eget lag, så den ikke krasjer med reaksjonen. -->
			<div class="pose" in:overgang={{ inn: true }} out:overgang={{ inn: false }}>
			<div
				class="person-ramme reaksjon-{sceneHumor}"
				style="aspect-ratio: {positur.forhold}; --skala: {positur.skala ?? 1}; --bredest: {bredest}; translate: -{positur.hode} var(--ned, 0)"
				aria-hidden="true"
			>
				<!-- Bølger som stråler ut fra kunden, bak silhuetten. Én stil per humør. -->
				<div class="aura aura-{sceneHumor}" style="left: {positur.hode}">
					<span class="ring"></span>
					<span class="ring"></span>
					<span class="ring"></span>
				</div>
				{#if sceneHumor === 'sint'}
					<!-- Sinne-symbolet fra tegneserier: en «blodåre» ved hodet som banker -->
					<svg class="sinne" viewBox="0 0 24 24" style="left: calc({positur.hode} + 11%)">
						<path d="M9.5 2.5c0 4.5 -2.5 7 -7 7" />
						<path d="M14.5 2.5c0 4.5 2.5 7 7 7" />
						<path d="M9.5 21.5c0 -4.5 -2.5 -7 -7 -7" />
						<path d="M14.5 21.5c0 -4.5 2.5 -7 7 -7" />
					</svg>
				{/if}
				<div class="person pust-{sceneHumor}">
					<!-- Kroppen, og så hver arm som eget lag som beveger seg rundt albuen -->
					<div class="lag" style="--bilde: url('{positur.kropp}')"></div>
					{#each positur.armer as arm (arm.bilde)}
						<!-- Armen beveger seg rundt albuen. Fingrene ligger inni og rykker i tillegg rundt knokene. -->
						<div class="arm {arm.bevegelse ? `arm-${arm.bevegelse}` : `arm-${sceneHumor}-${arm.side}`}" style="transform-origin: {arm.pivot}">
							<div class="lag" style="--bilde: url('{arm.bilde}')"></div>
							{#if arm.fingre}
								<div
									class="lag fingre fingre-{arm.side}"
									style="--bilde: url('{arm.fingre.bilde}'); transform-origin: {arm.fingre.pivot}"
								></div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
			</div>
		{/key}
		</div>

		<!-- Før start: hvor lang tid du får, og en knapp. Ingenting telles ned før du trykker. -->
		{#if frist && !startet && !kompakt && !ferdig && !valgtSvar}
			<div class="tid hud">
				<div class="tid-rad klar">
					<span class="tid-tekst"><Icon name="clock" size="s" />{t('tidKlar', { n: frist })}</span>
					<Button variant="primary" size="s" onclick={() => (startet = true)}>{t('startTiden')}</Button>
				</div>
			</div>
		{/if}

		<!-- Betenkningstid: helt øverst, fordi den er det viktigste å se når tiden går -->
		{#if frist && tidIgjen !== null && !forSent}
			{#if tidIgjen > 0}
				<div class="tid hud">
					<div class="tid-rad">
						<span class="tid-tekst"><Icon name="clock" size="s" />{t('tidIgjen', { n: tidIgjen })}</span>
					</div>
					<!-- Linjen krymper hvert sekund. Ingen animasjon, så den virker også med redusert bevegelse. -->
					<div class="tid-spor" aria-hidden="true">
						<div class="tid-fyll" class:snart={tidIgjen <= 3} style="width: {(tidIgjen / frist) * 100}%"></div>
					</div>
				</div>
			{:else}
				<div class="tid-ute hud" role="status">
					<Icon name="clock" size="s" />
					{t('tidenErUte', { navn })}
				</div>
			{/if}
		{/if}

		<div class="lag-topp">
			{#if erForste && scenario.situasjon.trim()}
				<!-- System: scenarioet er info fra spillet, ikke noe noen sier -->
				<div class="situasjon hud">
					<span class="hud-etikett">{t('scenarioHud')}</span>
					<p>{scenario.situasjon}</p>
				</div>
			{:else}
				<span></span>
			{/if}
			<!-- {#key}: når poengene øker, spretter telleren og lyser opp et øyeblikk -->
			{#key poeng}
				<!-- Kort på skjermen («10 p»), men hele ordet for skjermlesere -->
				<div class="poeng hud" class:okt={poeng > 0} aria-live="polite" aria-label={t('poeng', { n: poeng })}>
					{t('poengKort', { n: poeng })}
				</div>
			{/key}
		</div>

		{#if aktivtSteg}
			{#key `${runde}-${replikkSteg?.id}`}
				<!-- Boblen følger humøret kunden har nå, så boblen, lyset og kroppen alltid passer sammen.
				     Svarer du dårlig eller tiden går ut, blir boblen rød sammen med resten av scenen. -->
				<div class="boble kunde" style="--lys: var(--color-humor-{sceneHumor}); --boble: var(--color-humor-boble-{sceneHumor})" in:fly={{ y: 12, duration: 250 }}>
					<span class="hakk" aria-hidden="true"><span class="hakk-fyll"></span><svg viewBox="0 0 24 12" focusable="false"><path class="hakk-kant" d="M0 0 L12 12 L24 0" /></svg></span>
					<span class="hvem">
						{navn}
						<span class="humor-merke humor-{sceneHumor}">{humorTekst(sceneHumor).toLowerCase()}</span>
					</span>
					{#if replikkSteg?.kundeSier.trim()}
						<p>{replikkSteg.kundeSier}</p>
					{:else}
						<p class="mangler">{t('sierIngenting', { navn })}</p>
					{/if}
				</div>
			{/key}

			<!-- Nederst: valgene, tilbakemeldingen eller resultatet. Som i et opplæringsspill. -->
			<div class="lag-bunn">
				{#if valgtSvar}
					<!-- Gikk tiden ut, står det i tilbakemeldingen. Da trengs ingen egen boble for stillheten. -->
					{#if !forSent}
					<div class="boble ansatt" in:fly={{ y: 12, duration: 250 }}>
						<span class="hakk" aria-hidden="true"><span class="hakk-fyll"></span><svg viewBox="0 0 24 12" focusable="false"><path class="hakk-kant" d="M0 0 L12 12 L24 0" /></svg></span>
						<span class="hvem">{t('du')}</span>
						<p>{valgtSvar.tekst}</p>
					</div>
					{/if}
					<!-- Tilbakemeldingen er en del av spillet, ikke av samtalen: egen overskrift,
					     farge etter kvalitet, og den glir inn nedenfra som et panel -->
					<section
						class="tilbakemelding hud kvalitet-{valgtSvar.kvalitet}"
						aria-labelledby="tilbakemelding-tittel"
						in:fly={{ y: 24, duration: 300, delay: 150 }}
					>
						<div class="tilbakemelding-topp">
							<h3 class="tilbakemelding-tittel" id="tilbakemelding-tittel">
								<Icon name="bulb" size="s" />
								{t('tilbakemelding')}
							</h3>
							<!-- Poengene står bare øverst i scenen, så de ikke vises to steder -->
							<Badge variant={valgtSvar.kvalitet}>{kvalitetTekst(valgtSvar.kvalitet)}</Badge>
						</div>
						{#if valgtSvar.tilbakemelding.trim()}
							<p>{valgtSvar.tilbakemelding}</p>
						{:else}
							<p class="mangler">{t('tilbakemeldingMangler')}</p>
						{/if}
						<div class="handling">
							{#if forSent}
								<Button variant="secondary" size="s" onclick={provIgjen}>{t('proveIgjen')}</Button>
							{/if}
							<Button size="s" onclick={fortsett}>{valgtSvar.nesteSteg ? t('fortsett') : t('seResultat')}</Button>
						</div>
					</section>
				{:else if ferdig}
					<div class="slutt hud">
						<p>{t('samtalenErFerdig')}</p>
						<p class="sum">{t('poeng', { n: poeng })}</p>
						<Button variant="secondary" size="s" onclick={startPaNytt}>{t('startPaNytt')}</Button>
					</div>
				{:else}
					<p class="sporsmal hud-etikett">{t('hvaSvarerDu')}</p>
					<div class="valg">
						{#each aktivtSteg.svar as svar (svar.id)}
							{#if svar.tekst.trim()}
								<button class="valg-knapp" onclick={() => velg(svar)}>{svar.tekst}</button>
							{:else}
								<span class="valg-knapp valg-mangler">{t('svarManglerTekst')}</span>
							{/if}
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
	{#if !kompakt && !fyll}
		<p class="merknad">{t('kanIkkeEndres')}</p>
	{/if}
</div>

<style>
	.ramme {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-s);
	}
	.verktoy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--space-s);
	}

	/* Scenen: elevens verden. Ingen telefonramme, bare bildet de ansatte ser. */
	.scene {
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		padding: var(--space-m);
		/* Ingen overflow: hidden – da kan scenen vokse hvis teksten blir lang */
		background:
			radial-gradient(70% 60% at 50% 35%, var(--lys, var(--color-accent-surface)), transparent 75%),
			var(--color-surface-sunken);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
		/* Myk skygge under: scenen løfter seg fra panelet og ser ut som en skjerm */
		box-shadow: 0 var(--dimension-8) var(--dimension-24) var(--color-shadow);
		transition: max-width 250ms ease;
	}
	/* Skjerm: bredt bilde. Mobil: smalt og høyt. Begge har fast størrelse. */
	/* Skjerm: fast laptop-form (800 × 500, 16 : 10). Krymper til bredden av panelet (se malSkala).
	   Blir innholdet for langt, ruller det inni skjermen. */
	.scene--skjerm {
		width: var(--dimension-800);
		aspect-ratio: 16 / 10;
		zoom: var(--skala-visning, 1);
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-width: thin;
	}
	/* Mobil: fast iPhone-form (390 × 844), som en ramme i Figma. Høyden endrer seg ikke fra steg til steg.
	   Bygges i 360 px bredde og krymper som et bilde når det er lite plass (se malSkala).
	   Blir innholdet for langt, ruller det inni telefonen, som på en ekte telefon. */
	.scene--mobil {
		width: var(--dimension-360);
		aspect-ratio: 390 / 844;
		/* zoom krymper hele telefonen, også teksten, som et skjermbilde. Regnes ut i malSkala(). */
		zoom: var(--skala-visning, 1);
		overflow-y: auto;
		overscroll-behavior: contain; /* ruller du til bunnen av telefonen, ruller ikke siden bak med */
		scrollbar-width: thin;
	}

	/* Fyll (verktøyet på en telefon): like bred som panelet og så høy som plassen som er igjen */
	.scene--mobil.scene--fyll {
		width: var(--dimension-360);
		aspect-ratio: auto;
		height: var(--fyll-hoyde);
	}

		/* Personen: silhuetten brukes som maske, og fargen kommer fra temaet.
	   Da passer den i både lyst og mørkt tema uten egne bilder. */
	/* Ytre del: plassering, og reaksjonen når kunden sier noe.
	   «translate» sentrerer, mens animasjonen bruker «transform». De to virker sammen. */
	.person-klipp {
		position: absolute;
		inset: 0;
		/* Gjør klippet til en «container», så kunden kan måles mot bredden av scenen (cqw) */
		container-type: size;
		z-index: -1;
		overflow: hidden;
		border-radius: inherit;
		pointer-events: none;
	}

	/* Hver positur på sitt eget lag, så den gamle og den nye kan ligge oppå hverandre under overgangen */
	.pose {
		position: absolute;
		inset: 0;
	}

	/* Står 16 px under kanten, mer enn det høyeste hoppet (10 px) */
	.person-ramme {
		position: absolute;
		left: 50%;
		bottom: calc(var(--dimension-16) * -1);
		/* 68 % av høyden, så hodet står under scenario-boksen også i det største humøret.
		   Aldri så stor at hendene går ut av scenen.
		   Bredden blir høyden × forholdet, så høyden kan være høyst tillatt bredde ÷ forholdet.
		   Skjerm: står på 62 %, så det er plass til 70 % av bredden. Mobil: 92 %. */
		height: calc(min(68cqh, 70cqw / var(--bredest)) * var(--skala));
		translate: -50% 0;
		transform-origin: bottom center;
	}
	.scene--skjerm .person-ramme {
		left: 62%;
	}

	/* ─── Mobil: kunden får sin egen «scene» midt på skjermen ───
	   På mobil er det for smalt til å la tekst og kunde ligge oppå hverandre.
	   Rekkefølgen blir: scenario og det kunden sier øverst, så kunden, så svarene nederst.
	   Kunden vises fra hodet og ned til hendene, så bevegelsene ikke skjules bak teksten.
	   «order» flytter elementene i flexbox uten å endre rekkefølgen i koden (og for skjermleseren). */
	.scene--mobil .person-klipp {
		position: relative;
		inset: auto;
		z-index: -1; /* bak svarvalgene */
		order: 1;
		/* Strekker seg ned bak det første svarvalget, så kunden blir større.
		   Det nederste av henne toner ut bak valget, mens hodet står fritt under boblen. */
		margin-bottom: calc(var(--dimension-120) * -1);
		/* Fyller plassen som er igjen i telefonen, men aldri lavere enn 280 px. 120 px av dette ligger bak svarvalgene. */
		flex: 1 0 auto;
		min-height: var(--dimension-280);
		/* Ut til kanten av scenen, forbi luften på sidene */
		margin-inline: calc(var(--space-m) * -1);
		border-radius: 0;
	}
	.scene--mobil .lag-bunn {
		order: 2;
		margin-top: 0;
	}
	/* Hodet øverst i scenen. Rammen er høyere enn scenen, så det nederste av kroppen klippes bort. */
	.scene--mobil .person-ramme {
		/* Hodet rett under boblen. Hun er 78 % så høy som feltet, så hendene havner over svarvalgene,
		   og bunnen av henne (som er tonet ut) ligger bak det første valget. */
		top: 8%; /* litt luft under boblen, så hodet ikke presser mot hakket */
		bottom: auto;
		/* 110 % (av feltet) i stedet for 110cqh: på mobil står feltet i flexbox, og der regner
		   nettleseren cqh som 0. Prosent virker, fordi .pose har fast størrelse. */
		/* Alle kundene og alle humør får samme høyde (85 % av bredden), som Lise rolig.
		   Har en positur armene langt ut (Ingrid fornøyd, Nora irritert), kan fingrene gå litt ut over kanten.
		   Det er valgt med vilje: lik størrelse er viktigere enn at hele hånden synes. */
		height: calc(min(78%, 85cqw) * var(--skala));
	}
	/* Toner mykt ut under hendene og er helt borte nederst, bak det første svarvalget */
	.scene--mobil .person {
		mask: linear-gradient(
			to bottom,
			#000 70%,
			rgb(0 0 0 / 0.8) 78%,
			rgb(0 0 0 / 0.45) 86%,
			rgb(0 0 0 / 0.15) 94%,
			transparent 100%
		);
	}

	/* Indre del: hele kunden, som puster */
	.person {
		position: relative;
		width: 100%;
		height: 100%;
		/* Kunden toner ut nederst, så hun glir inn i bakgrunnen i stedet for å se utklippet ut.
		   Uttoningen ligger her og ikke på hvert lag. Ellers blir lagene halvgjennomsiktige,
		   og der armen ligger over kroppen, synes skjøtene som streker. */
		/* Myk overgang: flere trinn i stedet for en rett linje, så den ikke ser ut som et bånd */
		mask: linear-gradient(
			to bottom,
			#000 55%,
			rgb(0 0 0 / 0.85) 66%,
			rgb(0 0 0 / 0.55) 77%,
			rgb(0 0 0 / 0.25) 88%,
			transparent 100%
		);
		transform-origin: bottom center;
		animation: pust 6s ease-in-out infinite;
	}
	/* Sint: raskere pust, og et lite skjelv innimellom.
	   Pusten bruker «scale» og skjelvet «translate», så de virker samtidig uten å krasje.
	   Ulike lengder (3 s og 4,7 s) gjør at skjelvet kommer på forskjellige steder i pusten. */
	.pust-sint {
		animation:
			pust 3s ease-in-out infinite,
			skjelv 4.7s linear 1.5s infinite;
	}
	.pust-irritert {
		animation-duration: 4.5s;
	}

	@keyframes pust {
		0%,
		100% {
			scale: 1 1;
		}
		50% {
			scale: 1.006 1.014;
		}
	}

	/* Skjelv: stille mesteparten av tiden, så en kort skjelving som roer seg */
	@keyframes skjelv {
		0%, 82%, 100% { translate: 0 0; }
		84% { translate: -2px 0; }
		86% { translate: 2px 0; }
		88% { translate: -1.5px 0; }
		90% { translate: 1.5px 0; }
		92% { translate: -1px 0; }
		94% { translate: 0.5px 0; }
	}

	/* ─── Bølgene rundt kunden ───
	   Tre ringer som vokser ut og blir borte, etter hverandre. Midt på brystet, bak silhuetten. */
	.aura {
		position: absolute;
		top: 38%;
		height: 90%;
		aspect-ratio: 1;
		translate: -50% -50%;
		pointer-events: none;
		/* Styrken på alle bølgene samlet. 0.5 = halvparten så sterke. Ett sted å justere. */
		opacity: 0.5;
		/* Litt uskarpt, så bølgene ligger i bakgrunnen og ikke konkurrerer med teksten */
		filter: blur(var(--dimension-3));
	}
	.ring {
		position: absolute;
		inset: 0;
		border: var(--dimension-2) solid var(--aura-farge);
		border-radius: var(--radius-full);
		opacity: 0;
		animation: bolge var(--aura-tid) ease-out infinite;
	}
	.ring:nth-child(2) {
		animation-delay: calc(var(--aura-tid) / 3);
	}
	.ring:nth-child(3) {
		animation-delay: calc(var(--aura-tid) / 3 * 2);
	}
	@keyframes bolge {
		0% { scale: 0.45; opacity: 0.55; }
		100% { scale: 1.15; opacity: 0; }
	}

	/* Rolig: som fornøyd, men grå og litt saktere */
	.aura-rolig {
		--aura-farge: var(--color-rolig);
		--aura-tid: 7s;
	}
	/* Fornøyd og rolig: få, veldig myke og uskarpe bølger som går sakte. Som en glød som pulserer. */
	.aura-fornoyd {
		--aura-farge: var(--color-kvalitet-bra);
		--aura-tid: 6s;
	}
	.aura-rolig .ring,
	.aura-fornoyd .ring {
		border-width: var(--dimension-8);
		filter: blur(var(--dimension-10));
		animation-name: bolge-myk;
		animation-timing-function: ease-in-out;
	}
	/* Bare to bølger, med halv periode mellom */
	.aura-rolig .ring:nth-child(2),
	.aura-fornoyd .ring:nth-child(2) {
		animation-delay: calc(var(--aura-tid) / 2);
	}
	.aura-rolig .ring:nth-child(3),
	.aura-fornoyd .ring:nth-child(3) {
		display: none;
	}
	@keyframes bolge-myk {
		0% { scale: 0.5; opacity: 0; }
		30% { opacity: 0.35; }
		100% { scale: 1.1; opacity: 0; }
	}

	/* Sint: taggete bølger som stråler raskt ut og vrir seg litt.
	   Masken klipper ringen i korte biter, så den ser pigget ut. */
	.aura-sint {
		--aura-farge: var(--color-kvalitet-darlig);
		--aura-tid: 1.5s;
	}
	.aura-sint .ring {
		border-width: var(--dimension-3);
		mask: repeating-conic-gradient(#000 0deg 7deg, transparent 7deg 15deg);
		animation-name: bolge-sint;
	}
	@keyframes bolge-sint {
		0% { scale: 0.45; rotate: 0deg; opacity: 0.7; }
		100% { scale: 1.2; rotate: 12deg; opacity: 0; }
	}

	/* Irritert: ujevne bølger som slingrer i formen og kommer i ujevn takt */
	.aura-irritert {
		--aura-farge: var(--color-kvalitet-ok);
		--aura-tid: 2.4s;
	}
	.aura-irritert .ring {
		border-style: dashed;
		/* Ujevn form som står stille. Bølgen vrir seg i stedet for å endre form:
		   å vri (rotate) er billig for skjermkortet, å endre hjørnene (border-radius) må tegnes på nytt hver gang. */
		border-radius: 48% 52% 45% 55%;
		animation-name: bolge-irritert;
	}
	.aura-irritert .ring:nth-child(2) {
		animation-duration: 2.9s;
	}
	.aura-irritert .ring:nth-child(3) {
		animation-duration: 2.1s;
	}
	@keyframes bolge-irritert {
		0% { scale: 0.45; rotate: 0deg; opacity: 0.6; }
		100% { scale: 1.12; rotate: -18deg; opacity: 0; }
	}

	/* ─── Sinne-symbolet ved hodet ─── */
	.sinne {
		position: absolute;
		z-index: 1; /* foran silhuetten */
		top: 3%;
		height: 9%;
		aspect-ratio: 1;
		translate: -50% 0;
		fill: none;
		stroke: var(--color-kvalitet-darlig);
		stroke-width: 2.6;
		stroke-linecap: round;
		/* Banker som en puls: to raske slag, så en pause */
		animation: banke 1.1s ease-in-out infinite;
	}
	@keyframes banke {
		0%, 45%, 100% { scale: 1; }
		10% { scale: 1.25; }
		20% { scale: 0.95; }
		30% { scale: 1.15; }
	}

	/* Hvert lag er en silhuett med samme størrelse, så de ligger nøyaktig oppå hverandre */
	.lag {
		position: absolute;
		inset: 0;
		/* Hel farge her. Uttoningen nederst ligger på .person, rundt alle lagene samlet. */
		background: var(--color-figur);
		mask: var(--bilde) center bottom / contain no-repeat;
	}

	/* ─── Hendene ─── */
	/* Armen er en gruppe: armlaget og eventuelt fingrene, som beveger seg sammen rundt albuen */
	.arm {
		position: absolute;
		inset: 0;
	}

	/* Fingrene krøller seg: klemmes sakte inn mot håndflaten, skjelver litt, og slipper.
	   Venstre hånd krøller med klokka, høyre mot klokka, så begge hendene klemmer mot kroppen.
	   Ulike lengder (2,6 s og 3,1 s), så hendene ikke beveger seg i takt. */
	.fingre-v {
		animation: krol-v 2.6s ease-in-out 0.3s infinite;
	}
	.fingre-h {
		animation: krol-h 3.1s ease-in-out 0.9s infinite;
	}
	@keyframes krol-v {
		0%, 100% { rotate: 0deg; }
		35% { rotate: 6deg; }
		45% { rotate: 4.5deg; }
		52% { rotate: 7deg; }
		75% { rotate: 0deg; }
	}
	@keyframes krol-h {
		0%, 100% { rotate: 0deg; }
		35% { rotate: -6deg; }
		45% { rotate: -4.5deg; }
		52% { rotate: -7deg; }
		75% { rotate: 0deg; }
	}
	/* Fornøyd: rolige, åpne håndbevegelser, som når man forklarer noe */
	.arm-fornoyd-v {
		animation: gest 3s ease-in-out infinite;
	}
	.arm-fornoyd-h {
		animation: gest-speil 3s ease-in-out 0.5s infinite;
	}
	@keyframes gest {
		0%, 100% { rotate: 0deg; }
		50% { rotate: 3deg; }
	}
	@keyframes gest-speil {
		0%, 100% { rotate: 0deg; }
		50% { rotate: -3deg; }
	}

	/* Sint: stille, så knyttes hendene i små, harde rykk */
	.arm-sint-v {
		animation: knytt 3.4s ease-in-out 0.8s infinite;
	}
	.arm-sint-h {
		animation: knytt 3.4s ease-in-out 0.95s infinite;
	}
	@keyframes knytt {
		0%, 78%, 100% { rotate: 0deg; }
		81% { rotate: -3deg; }
		84% { rotate: 2.5deg; }
		87% { rotate: -2deg; }
		90% { rotate: 1deg; }
	}

	/* Irritert: peker med små stikk, som for å understreke det han sier */
	.arm-irritert-v {
		animation: stikk 2.8s ease-in-out 0.6s infinite;
	}
	@keyframes stikk {
		0%, 60%, 100% { rotate: 0deg; }
		66% { rotate: 4deg; }
		72% { rotate: -1deg; }
		78% { rotate: 3deg; }
		86% { rotate: 0deg; }
	}

	/* Irritert, høyre arm: samme små stikk som venstre, speilvendt */
	.arm-irritert-h {
		animation: stikk-speil 2.8s ease-in-out 0.9s infinite;
	}
	@keyframes stikk-speil {
		0%, 60%, 100% { rotate: 0deg; }
		66% { rotate: -4deg; }
		72% { rotate: 1deg; }
		78% { rotate: -3deg; }
		86% { rotate: 0deg; }
	}

	/* Peke mot høyre: samme stikk som «peke», bare speilvendt */
	.arm-peke-h {
		animation: peke-h 2.4s cubic-bezier(0.3, 0, 0.2, 1) 0.5s infinite;
	}
	/* Bare rotasjon rundt albuen, og bare oppover: da står albuen stille mot genseren, og armhulen holder seg hel */
	@keyframes peke-h {
		0%, 50%, 100% { rotate: 0deg; }
		56% { rotate: -2deg; }
		63% { rotate: 0deg; }
		69% { rotate: -2deg; }
		78% { rotate: 0deg; }
	}

	/* Dirre: knyttnevene skjelver litt innimellom, som når man holder sinnet tilbake.
	   Ulik lengde på hver hånd, så de ikke skjelver i takt. */
	.arm-dirre-v {
		animation: dirre 2.6s linear 0.4s infinite;
	}
	.arm-dirre-h {
		animation: dirre 3.3s linear 1.3s infinite;
	}
	@keyframes dirre {
		0%, 70%, 100% { rotate: 0deg; }
		72% { rotate: -1.5deg; }
		74% { rotate: 1.5deg; }
		76% { rotate: -1.5deg; }
		78% { rotate: 1.2deg; }
		80% { rotate: -0.8deg; }
		82% { rotate: 0deg; }
	}

	/* Peke: armen stikker fram mot deg to ganger, raskt, og trekkes tilbake. Så en pause. */
	.arm-peke {
		animation: peke 2.4s cubic-bezier(0.3, 0, 0.2, 1) 0.5s infinite;
	}
	@keyframes peke {
		0%, 50%, 100% { translate: 0 0; rotate: 0deg; }
		56% { translate: -1.5% 0.3%; rotate: -2deg; }
		63% { translate: 0 0; rotate: 0.5deg; }
		69% { translate: -1.5% 0.3%; rotate: -2deg; }
		78% { translate: 0 0; rotate: 0deg; }
	}

	/* Oppgitt (Nora, irritert): «hva da?!» – begge hendene løftes litt, samtidig, og faller tilbake */
	.arm-oppgitt-v {
		animation: oppgitt 3s ease-in-out 0.6s infinite;
	}
	.arm-oppgitt-h {
		animation: oppgitt-speil 3s ease-in-out 0.6s infinite;
	}
	@keyframes oppgitt {
		0%, 55%, 100% { rotate: 0deg; }
		65% { rotate: 4deg; }
		80% { rotate: 0deg; }
	}
	@keyframes oppgitt-speil {
		0%, 55%, 100% { rotate: 0deg; }
		65% { rotate: -4deg; }
		80% { rotate: 0deg; }
	}

	/* Trekk (Ingrid, irritert): skuldertrekket gjentas med to små rykk, som «jeg vet ikke, jeg!» */
	.arm-trekk-v {
		animation: trekk 2.8s ease-in-out 0.5s infinite;
	}
	.arm-trekk-h {
		animation: trekk-speil 2.8s ease-in-out 0.5s infinite;
	}
	@keyframes trekk {
		0%, 60%, 100% { rotate: 0deg; }
		66% { rotate: 4deg; }
		72% { rotate: 1deg; }
		78% { rotate: 3.5deg; }
		88% { rotate: 0deg; }
	}
	@keyframes trekk-speil {
		0%, 60%, 100% { rotate: 0deg; }
		66% { rotate: -4deg; }
		72% { rotate: -1deg; }
		78% { rotate: -3.5deg; }
		88% { rotate: 0deg; }
	}

	/* Vugge (Yasmin, fornøyd): albuene vugger sakte opp og ned, som når man lener seg tilbake.
	   Liten vinkel (1,5°), så skjøtene ved hodet ikke synes. Ulik takt på hver side. */
	.arm-vugge-v {
		animation: vugge 5s ease-in-out infinite;
	}
	.arm-vugge-h {
		animation: vugge-speil 5.6s ease-in-out 0.8s infinite;
	}
	@keyframes vugge {
		0%, 100% { rotate: 0deg; }
		50% { rotate: 1.5deg; }
	}
	@keyframes vugge-speil {
		0%, 100% { rotate: 0deg; }
		50% { rotate: -1.5deg; }
	}

	/* Reaksjoner: én gang, når kunden sier noe nytt */
	/* Reaksjonen starter litt etter at den nye posituren har tonet inn (delay) */
	.reaksjon-sint {
		animation: rist 620ms cubic-bezier(0.36, 0.07, 0.19, 0.97) 200ms both;
	}
	.reaksjon-irritert {
		animation: sukk 1100ms ease-in-out 200ms both;
	}
	.reaksjon-fornoyd {
		animation: hopp 750ms ease-out 200ms both;
	}
	.reaksjon-rolig {
		animation: nikk 900ms ease-in-out 200ms both;
	}

	/* Rist: kraftigst først, så roer det seg */
	@keyframes rist {
		0%, 100% { transform: translateX(0) rotate(0); }
		12% { transform: translateX(-6px) rotate(-0.7deg); }
		28% { transform: translateX(5px) rotate(0.6deg); }
		44% { transform: translateX(-4px) rotate(-0.4deg); }
		60% { transform: translateX(3px) rotate(0.2deg); }
		76% { transform: translateX(-1px); }
	}
	/* Sukk: synker sammen, holder litt, og retter seg sakte opp igjen */
	@keyframes sukk {
		0%, 100% { transform: scaleY(1); }
		30%, 50% { transform: scaleY(0.972) translateY(2px); }
	}
	/* Hopp: en liten sats ned først (anticipation), så opp, ned og et lite ekstra sprett */
	@keyframes hopp {
		0%, 100% { transform: translateY(0) scaleY(1); }
		15% { transform: translateY(0) scaleY(0.97); }
		40% { transform: translateY(-10px) scaleY(1.02); }
		65% { transform: translateY(0) scaleY(0.99); }
		82% { transform: translateY(-3px) scaleY(1); }
	}
	/* Nikk: ned og tilbake, med et lite etternikk */
	@keyframes nikk {
		0%, 100% { transform: rotate(0deg); }
		30% { transform: rotate(0.9deg); }
		60% { transform: rotate(-0.2deg); }
		80% { transform: rotate(0.2deg); }
	}

	/* Redusert bevegelse: kunden står helt stille */
	@media (prefers-reduced-motion: reduce) {
		.person,
		.person-ramme,
		.arm,
		.fingre,
		.sinne {
			animation: none;
		}
		/* Bølgene står stille som én svak ring, så humøret fortsatt synes */
		.ring {
			animation: none;
		}
		.ring:first-child {
			opacity: 0.3;
			scale: 0.8;
		}
	}

	.lag-topp {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.lag-bunn {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}
	.scene--skjerm .lag-bunn {
		max-width: 60%;
	}

	/* Scenario (system): etikett øverst, teksten under */
	.situasjon {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
		padding: var(--space-xs) var(--space-s) var(--space-s);
	}

	/* Når scenarioet vises, går feltet over hele bredden, og poengene står i hjørnet,
	   på samme linje som «SCENARIO». Ingen egen boks rundt poengene da, bare teksten. */
	.lag-topp:has(.situasjon) {
		position: relative;
	}
	/* Poengene: en egen liten boks oppe til høyre inne i scenarioboksen.
	   Scenarioboksen beholder hele bredden, og poengene står på linje med etiketten «SCENARIO». */
	.lag-topp:has(.situasjon) .poeng {
		position: absolute;
		top: var(--space-xs);
		right: var(--space-xs);
		padding: 0 var(--space-s);
		color: var(--color-text);
		background: var(--color-surface-sunken);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-s);
		backdrop-filter: none;
	}
	.situasjon p {
		margin: 0;
		font-size: var(--font-size-small);
		line-height: var(--line-height-body);
	}

	/* Når poengene øker: en kort sprett. Bare scale, så skjermkortet gjør jobben uten å tegne på nytt. */
	.poeng.okt {
		animation: poeng-opp 600ms ease-out;
	}
	@keyframes poeng-opp {
		0% { scale: 1; }
		30% { scale: 1.2; }
		100% { scale: 1; }
	}
	@media (prefers-reduced-motion: reduce) {
		.poeng.okt {
			animation: none;
		}
	}

	/* Poengene: lite og dempet, i samme stil som scenario-feltet */
	.poeng {
		flex-shrink: 0;
		padding: var(--space-xs) var(--space-s);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-medium);
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
		background: var(--color-surface);
		border-radius: var(--radius-m);
	}

	.boble {
		max-width: 85%;
		padding: var(--space-s) var(--space-m);
		border-radius: var(--radius-l);
	}
	.boble p {
		margin: var(--space-xs) 0 0;
	}
	/* Kunden snakker: boblen står ved siden av hodet på skjerm, over hodet på mobil */
	/* ════════ To visuelle språk ════════
	   SAMTALE: snakkebobler. Runde, vanlig skrift, med hakk mot den som snakker.
	   SYSTEM (HUD): info fra spillet. Nesten firkantet, glass-flate, tynn lys kant,
	   etiketter i monospace med store bokstaver. Ingen hakk: systemet snakker ikke. */

	/* ─── System (HUD) ─── */
	.hud {
		color: var(--color-text);
		background: color-mix(in srgb, var(--color-surface-sunken) 78%, transparent);
		backdrop-filter: blur(var(--dimension-8));
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-s);
	}
	.hud-etikett,
	.tilbakemelding-tittel,
	.tid-tekst,
	.poeng {
		font-family: var(--font-code);
		font-size: var(--font-size-micro);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
	}
	.hud-etikett {
		display: block;
		color: var(--color-text-muted);
	}

	/* ─── Samtale: felles for boblene ─── */
	.boble {
		border-radius: var(--dimension-20);
	}

	/* ─── Kunden: til venstre, med et svakt skjær av humørfargen ─── */
	.kunde {
		/* Boblens farge kommer fra --boble (satt i markupen): en mettet humørfarge, så den skiller seg fra dine svar.
		   Helt dekkende, men blandet med scenefargen, så den ser ut som før (70 % humørfarge).
		   Gjennomsiktige bobler ga en hårfin stripe der hakket møter boblen. Teksten er sjekket mot kontrastkravet (minst 4,5:1). */
		--boble-flate: color-mix(in srgb, var(--boble) 70%, var(--color-surface-sunken));
		position: relative;
		align-self: flex-start;
		background-color: var(--boble-flate);
		/* Når humøret endrer seg, glir fargen over i stedet for å hoppe (av med redusert bevegelse, se layout.css) */
		transition: background-color 400ms ease;
		/* Ingen egen kant: den tegnes av ::before, se «Hakket og kanten rundt boblene» */
		font-size: var(--font-size-lead);
		line-height: var(--line-height-snug);
	}

	.hvem {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}

	/* Humøret som liten merkelapp: prikk og ord */
	.humor-merke {
		display: inline-flex;
		align-items: center;
		gap: var(--dimension-3);
		padding: 0 var(--space-xs);
		font-weight: var(--font-weight-medium);
		color: var(--color-text-muted);
		background: var(--color-surface);
		border-radius: var(--radius-full);
	}
	.humor-merke::before {
		content: '';
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
		background: var(--color-rolig);
	}
	.humor-merke.humor-irritert::before { background: var(--color-kvalitet-ok); }
	.humor-merke.humor-sint::before { background: var(--color-kvalitet-darlig); }
	.humor-merke.humor-fornoyd::before { background: var(--color-kvalitet-bra); }

	.scene--skjerm .kunde {
		max-width: 50%;
	}
	.scene--mobil .kunde {
		font-size: var(--font-size-body);
	}
	/* Du: til høyre, med hakk nede til høyre som peker mot deg */
	/* Dine svar: nøytral mørk flate, 70 % dekkende. Rolig, så kundens farge får oppmerksomheten. */
	.ansatt {
		--ansatt-flate: var(--color-surface-sunken); /* helt dekkende, av samme grunn som kundens boble */
		position: relative;
		align-self: flex-end;
		background: var(--ansatt-flate);
		/* Ingen egen kant: den tegnes av ::before, se «Hakket og kanten rundt boblene» */
	}
	/* ─── Hakket og kanten rundt boblene ───
	   Boblene er halvgjennomsiktige, så to flater kan ikke ligge oppå hverandre: da blir overlappen en mørk stripe.
	   Hakket er en trekant (svg) som starter nøyaktig på ytterkanten av boblen, uten overlapp.
	   Kanten tegnes som et eget lag (::before), og klippes bort akkurat der hakket sitter.
	   Hakket og åpningen i kanten regnes ut fra de samme målene (--hakk-bredde og --hakk-midt),
	   så de kan ikke gli fra hverandre når noe annet endres. */
	.boble {
		--kant: var(--border-width-thin);
		--hakk-bredde: var(--dimension-24);
		--hakk-halv: calc(var(--hakk-bredde) / 2);
	}
	.kunde { --flate: var(--boble-flate); }
	.ansatt { --flate: var(--ansatt-flate); }
	/* Hakket er to lag i en felles boks: flaten (en vanlig boks klippet til en trekant) og streken (svg).
	   Flaten er ikke svg, fordi svg-bilder rundes av til hele piksler, mens boblen ikke gjør det.
	   Da ble det en tynn skjøt. En vanlig boks rundes av på samme måte som boblen, så de møtes nøyaktig. */
	.hakk {
		position: absolute;
		width: var(--hakk-bredde);
		height: var(--hakk-halv);
		pointer-events: none;
	}
	.hakk-fyll {
		position: absolute;
		inset: 0;
		background: var(--flate);
		clip-path: polygon(0 0, 100% 0, 50% 100%);
		transition: background-color 400ms ease; /* følger boblens farge når humøret endrer seg */
	}
	.hakk svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.hakk-kant {
		fill: none;
		stroke: var(--color-border-strong);
		stroke-width: var(--kant);
	}
	.kunde::before,
	.ansatt::before {
		content: '';
		position: absolute;
		inset: 0;
		border: var(--kant) solid var(--color-border-strong);
		border-radius: inherit;
		pointer-events: none;
	}

	/* Mobil: hakket midt på nederste kant, og peker ned mot kunden.
	   --hakk-midt måles fra venstre ytterkant av boblen. */
	.scene--mobil .kunde { --hakk-midt: 50%; }
	/* Dine svar: hakket nede til høyre, og peker ned mot deg */
	.ansatt { --hakk-midt: calc(100% - var(--space-l)); }
	/* Boblen har ingen egen kant, så hakket kan måles rett fra ytterkanten.
	   Det er viktig når forhåndsvisningen er skalert: da tegnes kanter som en halv piksel,
	   og et hakk som regner med kantbredden ville bommet og laget en tynn skjøt. */
	/* Hakket går én kantbredde inn i boblen. Flatene er helt dekkende og har samme farge, så overlappen synes ikke,
	   og det kan aldri bli en glipe mellom dem, uansett hvordan forhåndsvisningen er skalert. */
	.scene--mobil .kunde .hakk,
	.ansatt .hakk {
		top: calc(100% - var(--kant));
		left: calc(var(--hakk-midt) - var(--hakk-halv));
	}
	.scene--mobil .kunde::before,
	.ansatt::before {
		clip-path: polygon(
			0 0, 100% 0, 100% 100%,
			calc(var(--hakk-midt) + var(--hakk-halv) - var(--kant)) 100%,
			calc(var(--hakk-midt) + var(--hakk-halv) - var(--kant)) calc(100% - var(--kant) * 2),
			calc(var(--hakk-midt) - var(--hakk-halv) + var(--kant)) calc(100% - var(--kant) * 2),
			calc(var(--hakk-midt) - var(--hakk-halv) + var(--kant)) 100%,
			0 100%
		);
	}

	/* Skjerm: kunden står til høyre, så hakket sitter på høyre kant og peker mot henne.
	   Samme trekant, snudd en kvart runde. --hakk-bunn er avstanden fra bunnen av boblen til hakket. */
	.scene--skjerm .kunde { --hakk-bunn: var(--space-l); }
	.scene--skjerm .kunde .hakk {
		left: calc(100% - var(--kant));
		top: calc(100% - var(--hakk-bunn));
		transform-origin: 0 0;
		transform: rotate(-90deg);
	}
	.scene--skjerm .kunde::before {
		clip-path: polygon(
			0 0, 100% 0,
			100% calc(100% - var(--hakk-bunn) - var(--hakk-bredde) + var(--kant)),
			calc(100% - var(--kant) * 2) calc(100% - var(--hakk-bunn) - var(--hakk-bredde) + var(--kant)),
			calc(100% - var(--kant) * 2) calc(100% - var(--hakk-bunn) - var(--kant)),
			100% calc(100% - var(--hakk-bunn) - var(--kant)),
			100% 100%, 0 100%
		);
	}

	.hvem {
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		color: var(--color-text-subtle);
	}
	/* I kundens farge-boble: dempet grå ble for svak mot fargen (ned mot 2,5:1). Vanlig tekstfarge gir over 7:1. */
	.kunde .hvem {
		color: var(--color-text);
	}

	/* ─── Betenkningstid, øverst i scenen ─── */
	.tid {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-s) var(--space-m);
	}
	.tid-rad {
		display: flex;
		justify-content: flex-end;
	}
	/* Før start: teksten til venstre, knappen til høyre */
	.tid-rad.klar {
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}
	.tid-tekst {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
	}
	.tid-spor {
		height: var(--size-progress);
		background: var(--color-surface-muted);
		border-radius: var(--radius-full);
		overflow: hidden;
	}
	.tid-fyll {
		height: 100%;
		background: var(--color-text-muted); /* Viser status, kan ikke trykkes: grå, ikke blå */
		border-radius: var(--radius-full);
		transition: width 1s linear;
	}
	/* De siste sekundene: gul, så den ansatte merker at tiden snart er ute */
	.tid-fyll.snart {
		background: var(--color-kvalitet-ok);
	}

	/* Tiden er ute: tydelig rødt banner med ord og ikon, ikke bare farge */
	.tid-ute {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		padding: var(--space-s) var(--space-m);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		/* System-panel med rød stripe øverst */
		border-top: var(--dimension-6) solid var(--color-danger);
	}


	/* ─── Dine svar: til høyre, i hovedfargen, som meldinger du sender selv ─── */
	/* «HVA SVARER DU?» er en systemetikett: monospace, store bokstaver */
	.sporsmal {
		margin: 0;
		align-self: flex-end;
	}

	.valg {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: var(--space-xs);
	}

	/* Spillets knapper. Store, lette å treffe. Hjørnet nede til høyre er spisst, som en sendt melding. */
	.valg-knapp {
		box-sizing: border-box;
		max-width: 90%;
		min-height: var(--size-target);
		padding: var(--space-s) var(--space-m);
		text-align: left;
		font: inherit;
		color: var(--color-text);
		background: var(--color-valg-flate);
		/* Grå kant som resten av verktøyet */
		border: var(--border-width-thin) solid var(--color-border-strong);
		/* Svarvalg: runde som boblene, men uten hakk. De er noe du KAN si. */
		border-radius: var(--dimension-20);
		cursor: pointer;
		transition: background-color 120ms ease, transform 80ms ease;
	}
	button.valg-knapp:hover {
		/* Samme utseende som det valgte i Skjerm/Mobil-bryteren: lys knott med lysere kant */
		background: var(--color-segmented-thumb);
		border-color: var(--color-field-border);
		color: var(--color-on-segmented-thumb);
	}
	button.valg-knapp:active {
		transform: scale(0.98);
	}
	.valg-mangler {
		cursor: default;
		background: transparent;
		border-style: dashed;
		border-color: var(--color-border-strong);
		color: var(--color-text-subtle);
	}

	.mangler {
		color: var(--color-text-subtle);
		font-style: italic;
	}

	/* ─── Tilbakemeldingen: et panel i spillet, ikke en boble i samtalen ─── */
	.tilbakemelding {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-s) var(--space-m) var(--space-m);
		/* System-panel: glass-flate, med kvalitetsfargen som stripe øverst */
		border-top: var(--dimension-6) solid var(--k-farge);
	}
	/* Fargen følger kvaliteten */
	.tilbakemelding.kvalitet-bra { --k-farge: var(--color-kvalitet-bra); --k-flate: var(--color-kvalitet-bra-surface); }
	.tilbakemelding.kvalitet-ok { --k-farge: var(--color-kvalitet-ok); --k-flate: var(--color-kvalitet-ok-surface); }
	.tilbakemelding.kvalitet-darlig { --k-farge: var(--color-kvalitet-darlig); --k-flate: var(--color-kvalitet-darlig-surface); }

	.tilbakemelding p {
		margin: 0;
	}
	.tilbakemelding-topp {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
	}
	/* Overskrift med lyspære, i små store bokstaver: tydelig at dette er en kommentar til deg */
	.tilbakemelding-tittel {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		margin: 0;
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text);
	}
	.handling {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		margin-top: var(--space-s);
	}

	.slutt {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-xs);
		padding: var(--space-m);
	}
	.slutt p {
		margin: 0;
	}
	.sum {
		font-size: var(--font-size-h2);
		font-weight: var(--font-weight-button);
		color: var(--color-text);
	}

	.merknad {
		margin: 0;
		font-size: var(--font-size-caption);
		color: var(--color-text-subtle);
	}

	/* Høy kontrast: masken forsvinner ikke, men får en tydelig farge */
	@media (forced-colors: active) {
		.lag {
			background: GrayText;
		}
	}
</style>
