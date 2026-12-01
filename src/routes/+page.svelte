<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import StegKort from '#lib/StegKort.svelte';
	import ScenarioHode from '#lib/ScenarioHode.svelte';
	import Kart from '#lib/Kart.svelte';
	import SamtaleListe from '#lib/SamtaleListe.svelte';
	import Icon, { type IkonNavn } from '#lib/ui/Icon.svelte';
	import Logo from '#lib/ui/Logo.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Forhandsvisning from '#lib/Forhandsvisning.svelte';
	import Omvisning from '#lib/Omvisning.svelte';
	import Button from '#lib/ui/Button.svelte';
	import SaveStatus from '#lib/ui/SaveStatus.svelte';
	import type { Scenario, Svar } from '#lib/types.ts';
	import {
		eksempelScenario,
		nyttSteg,
		fyllInnManglende,
		fjernSteg,
		lagId,
		erTom,
		lagEksempler,
		genererEksempel,
		sjekk,
		statusFor,
		publiser,
		type Funn
	} from '#lib/scenario.ts';
	import type { Steg } from '#lib/types.ts';
	import { t, sprak } from '#lib/i18n.svelte.ts';
	import Menu from '#lib/ui/Menu.svelte';
	import { oversettEksempler, oversettTekst } from '#lib/eksempelOversettelse.ts';

	// ─── Alle samtalene ───
	// Lagres som én samling: listen med samtaler og hvilken som er åpen.
	const LAGRING_NOKKEL = 'scenariobyggeren-samtaler';
	const GAMMEL_NOKKEL = 'scenariobyggeren-v2'; // fra da det bare fantes én samtale

	type Samling = { samtaler: Scenario[]; aktiv: string };

	function lastSamling(): Samling {
		try {
			const lagret = localStorage.getItem(LAGRING_NOKKEL);
			if (lagret) {
				const samling = JSON.parse(lagret) as Samling;
				samling.samtaler.forEach(fyllInnManglende);
				return samling;
			}
			// Har du en samtale fra før, blir den den første i listen
			const gammel = localStorage.getItem(GAMMEL_NOKKEL);
			if (gammel) {
				const samtale = fyllInnManglende(JSON.parse(gammel));
				return { samtaler: [samtale], aktiv: samtale.id };
			}
		} catch {}
		const eksempel = fyllInnManglende(structuredClone(eksempelScenario)); // ferdig, så den publiseres
		return { samtaler: [eksempel], aktiv: eksempel.id };
	}

	const start = lastSamling();

	// Første gang: legg til samtaler som «andre» har laget, så listen ser ut som i et ekte team
	const EKSEMPLER_NOKKEL = 'scenariobyggeren-eksempler';
	try {
		if (!localStorage.getItem(EKSEMPLER_NOKKEL)) {
			start.samtaler.push(...lagEksempler());
			localStorage.setItem(EKSEMPLER_NOKKEL, 'ja');
		}
	} catch {}

	// Rydd bort tomme samtaler fra før, men aldri den som er åpen
	start.samtaler = start.samtaler.filter((s) => s.id === start.aktiv || !erTom(s));
	let samtaler = $state<Scenario[]>(start.samtaler);
	let aktivId = $state(start.aktiv);

	// Samtalen som er åpen. Resten av siden jobber med denne.
	const aktivIndeks = $derived(Math.max(0, samtaler.findIndex((s) => s.id === aktivId)));
	const scenario = $derived(samtaler[aktivIndeks]);

	let lagretStatus = $state<'saved' | 'saving'>('saved');
	// Kortet du sist skrev i. Der vises «Lagret» også, rett over feltene.
	let sistEndret = $state<string | null>(null);
	let lagringsTimer: ReturnType<typeof setTimeout>;

	// Hvilket steg du jobber med nå. Editoren og forhåndsvisningen deler denne.
	let valgtId = $state<string | null>(null);

	// Skjema: du skriver. Kart: du ser hele samtalen ovenfra.
	let samtaleVisning = $state<'skjema' | 'kart'>('skjema');

	// Sidemenyen med samtalene kan skjules for å få mer plass
	let visListe = $state(true);

	// ─── Mobil ───
	// Smal skjerm (under 1024 px: mobil og iPad på høykant): bare én ting om gangen.
	// Tre kolonner trenger minst rundt 1000 px, ellers blir skjemaet i midten for smalt.
	// Som en egen variant av siden i Figma. MediaQuery følger med på skjermbredden og oppdaterer seg når den endres.
	const smal = new MediaQuery('max-width: 1023px');
	// Litt bredere (1024–1099 px, en liten PC): tre kolonner, men listen starter skjult, så skjemaet får plass
	const mellom = new MediaQuery('max-width: 1099px');
	// Omvisning: porteføljen åpner verktøyet med ?omvisning=1. Da viser en boble med pil hoveddelene.
	let visOmvisning = $state(false);

	// På mobil velger du om du vil redigere eller se forhåndsvisningen
	let mobilVisning = $state<'rediger' | 'forhandsvis'>('rediger');

	// Verktøylinjen nederst på mobil: tre steder, og ett er valgt.
	// Skjema og kart er to måter å se samme samtale på, så de er ikke egne steder. Det valget står i samtalen, som på PC.
	// Hvilken som er valgt, regnes ut fra det som allerede finnes ($derived), så vi slipper å holde styr på det to steder.
	type Fane = 'samtaler' | 'rediger' | 'forhandsvis';
	const aktivFane: Fane = $derived(visListe ? 'samtaler' : mobilVisning === 'forhandsvis' ? 'forhandsvis' : 'rediger');
	const faner: { id: Fane; ikon: IkonNavn; tekst: () => string }[] = [
		{ id: 'samtaler', ikon: 'list', tekst: () => t('samtaler') },
		{ id: 'rediger', ikon: 'pencil', tekst: () => t('rediger') },
		{ id: 'forhandsvis', ikon: 'device-mobile', tekst: () => t('forhandsvis') }
	];
	function velgFane(fane: Fane) {
		visListe = fane === 'samtaler';
		if (fane !== 'samtaler') mobilVisning = fane;
	}

	// ─── Slett og angre ───
	// Før noe slettes, tas et øyeblikksbilde, så «Angre» kan sette alt tilbake.
	let angre = $state<{ tekst: string; gjenopprett: () => void } | null>(null);

	// Sett tilbake én samtale slik den var
	function angreFor(bilde: Scenario) {
		return () => {
			const k = samtaler.findIndex((s) => s.id === bilde.id);
			if (k >= 0) samtaler[k] = bilde;
		};
	}

	function slettSteg(steg: Steg) {
		angre = { tekst: t('stegSlettet', { n: nummerFor(steg.id) }), gjenopprett: angreFor($state.snapshot(scenario)) };
		fjernSteg(scenario, steg.id);
	}

	function slettSvar(steg: Steg, indeks: number) {
		angre = { tekst: t('svarSlettet'), gjenopprett: angreFor($state.snapshot(scenario)) };
		steg.svar.splice(indeks, 1);
	}

	function angreSiste() {
		angre?.gjenopprett();
		angre = null;
	}

	// ─── Publisering ───
	// Mens du skriver: ingen feilmeldinger. Først når du trykker «Publiser», sjekkes samtalen.
	// Mangler noe, vises det ved feltene og i en oppsummering øverst. Ellers publiseres den.
	const funn = $derived(sjekk(scenario));
	const status = $derived(statusFor(scenario));
	// Hvilken samtale du nettopp prøvde å publisere, og hvilken som nettopp ble publisert.
	// Lagres som id, så meldingene hører til riktig samtale. Bytter du samtale på noen måte
	// (liste, sletting, angre eller en annen fane), forsvinner de av seg selv.
	let feilId = $state<string | null>(null);
	let publisertId = $state<string | null>(null);
	const visFeil = $derived(feilId === scenario.id);
	const publisertNa = $derived(publisertId === scenario.id && status === 'publisert');

	// Endrer du noe etter publisering, er «Publisert.»-beskjeden ikke sann lenger
	$effect(() => {
		if (status !== 'publisert') publisertId = null;
	});

	async function publiserSamtale() {
		if (funn.length > 0) {
			feilId = scenario.id;
			publisertId = null;
			samtaleVisning = 'skjema'; // feltene med feil står i skjemaet
			// Rett til det første som mangler. Feilen står under feltet, og skjermleseren
			// leser den sammen med feltet (aria-describedby). Ingen liste andre steder.
			await gaTilFunn(funn[0]);
			return;
		}
		publiser(samtaler[aktivIndeks]);
		feilId = null;
		publisertId = scenario.id;
	}

	// Gå til feltet det gjelder: setter markøren i det og ruller dit
	async function gaTilFunn(f: Funn) {
		if ('stegId' in f) {
			const felt = f.kode === 'svarUtenTilbakemelding' ? 1 : 0; // svaret eller tilbakemeldingen
			samtaleVisning = 'skjema';
			await gaTil(f.stegId, 'svarId' in f ? f.svarId : undefined, felt);
			return;
		}
		if (f.kode === 'ingenSvarStart') {
			samtaleVisning = 'skjema';
			await gaTil(scenario.forsteSteg);
			return;
		}
		// Navnet på samtalen eller kunden: feltene i «Om samtalen» (står åpne når noe mangler)
		await tick();
		const felter = document.querySelectorAll<HTMLInputElement>('.hode input:not([type=radio])');
		const felt = felter[f.kode === 'utenKunde' ? 1 : 0];
		felt?.scrollIntoView({ block: 'center' });
		felt?.focus({ preventScroll: true });
	}

	// Feilene for ett steg, bare etter at du har prøvd å publisere
	const feilFor = (stegId: string): Funn[] =>
		visFeil
			? funn.filter(
					(f) => ('stegId' in f && f.stegId === stegId) || (f.kode === 'ingenSvarStart' && stegId === scenario.forsteSteg)
				)
			: [];

	// ─── Bytte, lage, kopiere og slette samtaler ───
	function velgSamtale(id: string) {
		// På mobil dekker listen hele skjermen. Når du har valgt, går du rett til samtalen.
		if (smal.current) visListe = false;
		// Går du fra en samtale der ingenting er skrevet, forsvinner den. Da fylles ikke listen med tomme samtaler.
		const forrige = scenario;
		aktivId = id;
		valgtId = null;
		if (forrige.id !== id && erTom(forrige)) samtaler = samtaler.filter((s) => s.id !== forrige.id);
	}

	// En tom samtale med ett tomt steg å begynne på
	function tomSamtale(): Scenario {
		const forste = nyttSteg();
		return {
			id: lagId(),
			tittel: '',
			kundeNavn: '',
			situasjon: '',
			opprettet: Date.now(),
			forsteSteg: forste.id,
			steg: [forste],
			publisert: null
		};
	}

	function nySamtale() {
		const ny = tomSamtale();
		samtaler.push(ny);
		samtaleVisning = 'skjema';
		velgSamtale(ny.id); // tittelen er tom, så «Om samtalen» åpner seg klar til å skrive
	}

	function dupliserSamtale(samtale: Scenario) {
		const kopi = structuredClone($state.snapshot(samtale));
		kopi.id = lagId();
		kopi.opprettet = Date.now();
		delete kopi.forfatter; // kopien er din
		kopi.publisert = null; // og den er et utkast til du publiserer den
		kopi.tittel = t('kopi', { navn: samtale.tittel.trim() || t('utenNavn') });
		samtaler.splice(samtaler.findIndex((s) => s.id === samtale.id) + 1, 0, kopi);
		velgSamtale(kopi.id);
	}

	function slettSamtale(samtale: Scenario) {
		const bilde = $state.snapshot(samtaler);
		const varAktiv = aktivId;
		angre = {
			tekst: t('samtaleSlettet', { navn: samtale.tittel.trim() || t('utenNavn') }),
			gjenopprett: () => {
				samtaler = bilde;
				aktivId = varAktiv;
			}
		};
		samtaler = samtaler.filter((s) => s.id !== samtale.id);
		// Var det den siste? Da får du en ny, tom samtale, så verktøyet aldri er tomt.
		if (samtaler.length === 0) samtaler.push(tomSamtale());
		if (aktivId === samtale.id) {
			aktivId = samtaler[0].id;
			valgtId = null;
		}
	}

	// «Generer et eksempel»: fyll den tomme samtalen med et ferdig eksempel.
	// Samme id, så den blir værende på samme plass i listen.
	function fyllMedEksempel() {
		// Eksemplene er skrevet på norsk. Titlene sammenlignes på norsk, og eksempelet oversettes til språket du har valgt.
		const eksempel = genererEksempel(samtaler.map((s) => oversettTekst(s.tittel, 'no')));
		oversettEksempler([eksempel], sprak.kode);
		samtaler[aktivIndeks] = { ...eksempel, id: scenario.id, opprettet: scenario.opprettet };
		valgtId = null;
	}

	// Fra kartet: bytt til skjemaet og gå rett til steget
	async function apneFraKart(stegId: string, svarId?: string) {
		samtaleVisning = 'skjema';
		await gaTil(stegId, svarId);
	}

	// Nummeret til et steg, for «Gå til steg 3»
	function nummerFor(stegId: string): number {
		return scenario.steg.findIndex((s) => s.id === stegId) + 1;
	}

	// Lag et nytt steg der kunden reagerer, koble svaret dit, og flytt markøren dit
	async function leggTilReaksjon(svar: Svar) {
		const nytt = nyttSteg();
		scenario.steg.push(nytt);
		svar.nesteSteg = nytt.id;
		await gaTil(nytt.id);
	}

	// Hopp til et steg (eller et svar i steget): velg det, rull dit og sett markøren i feltet
	// nr: hvilket tekstfelt i svaret (0 = svaret, 1 = tilbakemeldingen)
	async function gaTil(stegId: string, svarId?: string, nr = 0) {
		valgtId = stegId;
		await tick(); // vent til Svelte har tegnet det nye kortet
		const felt = svarId
			? document.querySelectorAll<HTMLElement>(`#svar-${svarId} input:not([type=radio])`)[nr]
			: document.querySelector<HTMLElement>(`#steg-${stegId} textarea`);
		const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
		felt?.scrollIntoView({ block: 'center', behavior: rolig ? 'auto' : 'smooth' });
		felt?.focus({ preventScroll: true });
	}

	// ─── Lagring og fanesynk ───
	// To jobber, to effekter. Hver effekt følger bare med på det den trenger.

	// 1. Lagre i nettleseren: både samtalene og hvilken som er åpen.
	//    Venter 0,8 sekunder etter siste endring, så vi ikke lagrer for hvert tastetrykk.
	$effect(() => {
		const data = JSON.stringify({ samtaler, aktiv: aktivId });
		lagretStatus = 'saving';
		clearTimeout(lagringsTimer);
		lagringsTimer = setTimeout(() => {
			localStorage.setItem(LAGRING_NOKKEL, data);
			lagretStatus = 'saved';
		}, 800);
	});

	// 2. Del med andre faner: bare samtalene. Å bytte samtale i én fane påvirker ikke de andre.
	//    BroadcastChannel = en åpen linje mellom faner på samme nettsted.
	const kanal = new BroadcastChannel('scenariobyggeren');
	// Det siste vi fikk fra en annen fane. Er dataene like, sender vi dem ikke tilbake.
	// Tryggere enn et av/på-flagg, fordi det sammenligner selve innholdet.
	let sistMottatt = '';

	$effect(() => {
		const data = JSON.stringify(samtaler);
		if (data === sistMottatt) return;
		kanal.postMessage(data);
	});

	kanal.onmessage = (event: MessageEvent<string>) => {
		sistMottatt = event.data;
		samtaler = JSON.parse(event.data);
		if (!samtaler.some((s) => s.id === aktivId)) aktivId = samtaler[0].id;
	};

	// Eksempelsamtalene følger språket. Kjører når språket endres (og én gang ved start).
	// untrack: effekten skal bare reagere på språket, ikke på hver endring i samtalene.
	$effect(() => {
		const kode = sprak.kode;
		untrack(() => oversettEksempler(samtaler, kode));
	});

	// Tema: mørkt er standard, så scenen og karakterene står fram. Valget huskes til neste gang.
	const TEMA_NOKKEL = 'scenariobyggeren-tema';
	let tema = $state<'mork' | 'lys'>('mork');

	function settTema(nytt: 'mork' | 'lys') {
		tema = nytt;
		if (nytt === 'lys') document.documentElement.setAttribute('data-theme', 'light');
		else document.documentElement.removeAttribute('data-theme');
		localStorage.setItem(TEMA_NOKKEL, nytt);
	}

	onMount(() => {
		if (localStorage.getItem(TEMA_NOKKEL) === 'lys') settTema('lys');
		// På mobil og iPad starter du i samtalen, ikke i listen
		if (mellom.current) visListe = false;
		// Omvisningen trenger alle tre kolonnene, så den vises bare på brede skjermer
		if (new URLSearchParams(location.search).has('omvisning') && !mellom.current) {
			setTimeout(() => (visOmvisning = true), 600); // litt etter, så verktøyet står ferdig først
		}
		sprak.hentLagret();
	});
</script>

<div class="app" class:med-liste={visListe} class:vis-forhand={mobilVisning === 'forhandsvis'}>
	<!-- Verktøylinje øverst -->
	<header class="topplinje">
		<div class="sti">
			<Logo />
			<!-- Navnet på verktøyet er sidens h1. Den står først, så skjermlesere får overskriftene i riktig rekkefølge:
			     h1 Scenariobyggeren, h2 Samtaler, h2 samtalen, h2 Slik ser de ansatte det. -->
			<h1 class="app-navn">{t('appNavn')}</h1>
			<span class="skille" aria-hidden="true">/</span>
			<span class="tittel">{scenario.tittel || t('utenNavn')}</span>
		</div>
		<div class="topp-høyre">
			<SaveStatus state={lagretStatus} savedLabel={t('lagret')} savingLabel={t('lagrer')} errorLabel={t('kunneIkkeLagre')} />

			<!-- Språk: en nedtrekksmeny. Knappen viser språket du har nå. Hvert språk står på sitt eget språk. -->
			<Menu
				label={t('sprak')}
				knappTekst={sprak.kode.toUpperCase()}
				ikon="chevron-down"
				items={[
					{
						type: 'valg',
						label: t('sprak'),
						value: sprak.kode,
						liste: true,
						options: [
							{ label: 'Norsk', value: 'no', lang: 'no' },
							{ label: 'English', value: 'en', lang: 'en' }
						],
						onvalg: (v) => sprak.sett(v as 'no' | 'en')
					}
				]}
			/>

			<Button
				variant="ghost"
				size="s"
				iconOnly
				aria-label={tema === 'mork' ? t('temaTilLys') : t('temaTilMork')}
				onclick={() => settTema(tema === 'mork' ? 'lys' : 'mork')}
			>
				<!-- Ikonet viser temaet du står i (måne = mørkt, sol = lyst). Navnet sier hva knappen gjør. -->
				<Icon name={tema === 'mork' ? 'moon' : 'sun'} />
			</Button>
		</div>
	</header>

	<!-- Helt til venstre: alle samtalene -->
	{#if visListe}
		<nav class="samtale-liste" id="samtale-liste" aria-label={t('samtaler')}>
			<SamtaleListe
				{samtaler}
				{aktivId}
				onVelg={velgSamtale}
				onNy={nySamtale}
				onDupliser={dupliserSamtale}
				onSlett={slettSamtale}
				onSkjul={() => (visListe = false)}
				onFavoritt={(s) => (s.favoritt = !s.favoritt)}
				mobil={smal.current}
			/>
		</nav>
	{:else}
		<!-- Skjult: en smal stripe med knappen, så du finner menyen igjen -->
		<div class="samtale-liste stripe">
			<Button
				variant="ghost"
				size="s"
				iconOnly
				aria-label={t('visSamtaler')}
				title={t('visSamtaler')}
				aria-expanded="false"
				aria-controls="samtale-liste"
				onclick={() => (visListe = true)}
			>
				<Icon name="sidebar" />
			</Button>
		</div>
	{/if}

	<!-- Midten: arbeidsområdet. Her skriver du. -->
	<main class="arbeid">
		<div class="arbeid-innhold">
			<!-- Tom samtale: tilby et eksempel å starte fra -->
			{#if erTom(scenario)}
				<div class="generer">
					<p>{t('usikker')}</p>
					<Button variant="secondary" size="s" onclick={fyllMedEksempel}>
						<Icon name="sparkles" size="s" />
						{t('generer')}
					</Button>
				</div>
			{/if}

			<!-- {#key}: når du bytter samtale, starter disse på nytt med den nye samtalen -->
			{#key scenario.id}
				<ScenarioHode
					bind:scenario={samtaler[aktivIndeks]}
					{status}
					{publisertNa}
					onPubliser={publiserSamtale}
					feilNavn={visFeil && funn.some((f) => f.kode === 'utenNavn') ? t('feil_utenNavn') : undefined}
					feilKunde={visFeil && funn.some((f) => f.kode === 'utenKunde') ? t('feil_utenKunde') : undefined}
				/>
			{/key}


			<section aria-labelledby="samtale-tittel">
				<div class="seksjon-topp">
					<h2 id="samtale-tittel" class="seksjon-tittel">{t('samtalen')}</h2>
					<SegmentedControl
						label={t('visSamtalenSom')}
						hideLabel
						bind:value={samtaleVisning}
						options={[
							{ label: t('skjemaVisning'), value: 'skjema' },
							{ label: t('kartVisning'), value: 'kart' }
						]}
					/>
				</div>
				{#if angre}
					<!-- Står til du lukker den. Meldinger som forsvinner av seg selv rekker ikke alle å lese. -->
					<div class="angre" role="status">
						<span>{angre.tekst}</span>
						<span class="angre-knapper">
							<Button variant="secondary" size="s" onclick={angreSiste}>{t('angre')}</Button>
							<Button variant="ghost" size="s" onclick={() => (angre = null)}>{t('lukk')}</Button>
						</span>
					</div>
				{/if}

				{#if samtaleVisning === 'kart'}
					<Kart bind:scenario={samtaler[aktivIndeks]} {valgtId} onApne={apneFraKart} onSlettSteg={slettSteg} onSlettSvar={slettSvar} />
				{:else}
				<div class="kort-stabel">
					{#each scenario.steg as steg, i (steg.id)}
						<StegKort
							bind:steg={scenario.steg[i]}
							nummer={i + 1}
							kundeNavn={scenario.kundeNavn}
							selected={valgtId === steg.id}
							onvelg={() => (valgtId = steg.id)}
							onLeggTilReaksjon={leggTilReaksjon}
							onGaTil={gaTil}
							{nummerFor}
							erForste={steg.id === scenario.forsteSteg}
							feil={feilFor(steg.id)}
							onSlettSteg={slettSteg}
							onSlettSvar={slettSvar}
							lagreStatus={sistEndret === steg.id ? lagretStatus : null}
							onEndret={() => (sistEndret = steg.id)}
						/>
					{/each}
				</div>
				{/if}
			</section>
		</div>
	</main>

	<!-- Høyre: telefonen. Her ser du resultatet. -->
	<aside class="forhandsvisning" aria-labelledby="forhand-tittel">
		<h2 id="forhand-tittel" class="seksjon-tittel">{t('slikSerDe')}</h2>
		{#key scenario.id}
			<!-- På mobil starter forhåndsvisningen i mobilvisning, så den fyller skjermen -->
			<Forhandsvisning {scenario} fokusId={valgtId} startVisning={smal.current ? 'mobil' : 'skjerm'} fyll={smal.current} aktiv={!smal.current || (mobilVisning === 'forhandsvis' && !visListe)} />
		{/key}
	</aside>

	{#if visOmvisning}
		<Omvisning onLukk={() => (visOmvisning = false)} />
	{/if}

	<!-- Bare på mobil: verktøylinje nederst, der tommelen når. Som en tab bar i en app.
	     Hver knapp har både ikon og tekst: ikoner alene er vanskelige å gjette. -->
	<nav class="verktoylinje" aria-label={t('mobilVisning')}>
		{#each faner as fane (fane.id)}
			<!-- aria-pressed sier til skjermlesere hvilken knapp som er valgt -->
			<button type="button" class="fane" aria-pressed={aktivFane === fane.id} onclick={() => velgFane(fane.id)}>
				<Icon name={fane.ikon} />
				<span>{fane.tekst()}</span>
			</button>
		{/each}
	</nav>
</div>

<style>
	.app {
		display: grid;
		/* Smal stripe til venstre når samtalene er skjult */
		grid-template-columns: var(--dimension-48) minmax(0, 1.25fr) minmax(var(--dimension-360), 1fr);
		grid-template-rows: auto 1fr;
		height: 100vh;
		background: var(--color-background);
	}

	/* Med sidemenyen: en smal kolonne til venstre */
	.app.med-liste {
		grid-template-columns: var(--dimension-240) minmax(0, 1.25fr) minmax(var(--dimension-360), 1fr);
	}

	.samtale-liste {		/* Skjulte etiketter og radioknapper (position: absolute) holder seg inni panelet.
		   Uten dette legger de seg etter hele siden, og siden bak kan rulle forbi verktøyet. */
		position: relative;

		min-height: 0;
		background: var(--color-sidebar);
		border-right: var(--border-width-thin) solid var(--color-border);
	}

	.stripe {
		display: flex;
		justify-content: center;
		padding-top: var(--space-l);
	}

	.topplinje {
		grid-column: 1 / -1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-m);
		padding: var(--space-s) var(--space-m);
		background: var(--color-sidebar); /* samme flate som menyen, så rammen rundt arbeidet er lik i begge temaer */
		border-bottom: var(--border-width-thin) solid var(--color-border);
	}

	.sti {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		min-width: 0;
		font-size: var(--font-size-small);
	}

	.app-navn {
		/* Ser ut som før, selv om det er en h1 */
		margin: 0;
		font-size: inherit;
		font-weight: var(--font-weight-button);
	}

	.skille {
		color: var(--color-text-subtle);
	}

	.tittel {
		color: var(--color-text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.topp-høyre {
		display: flex;
		align-items: center;
		gap: var(--space-s);
	}

	/* Arbeidsområdet: lysere flate enn telefonen, med skjemaer */
	.arbeid {		/* Skjulte etiketter og radioknapper (position: absolute) holder seg inni panelet.
		   Uten dette legger de seg etter hele siden, og siden bak kan rulle forbi verktøyet. */
		position: relative;

		overflow-y: auto;
		padding: var(--space-l) var(--space-m);
		border-right: var(--border-width-thin) solid var(--color-border);
	}

	.arbeid-innhold {
		/* Bredere enn før, så tre svar får plass ved siden av hverandre */
		max-width: var(--layout-max-width);
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}

	section {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	.generer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding: var(--space-s) var(--space-m);
		/* Boksen kan ikke trykkes, bare knappen inni: grå, ikke blå */
		background: var(--color-surface-muted);
		border: var(--border-width-thin) dashed var(--color-border-strong);
		border-radius: var(--radius-m);
	}
	.generer p {
		margin: 0;
		font-size: var(--font-size-small);
	}

	.angre {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding: var(--space-s) var(--space-m);
		font-size: var(--font-size-small);
		background: var(--color-info-surface);
		border: var(--border-width-thin) solid var(--color-border-strong);
		border-radius: var(--radius-m);
	}
	.angre-knapper {
		display: flex;
		gap: var(--space-xs);
	}

	.seksjon-topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.kort-stabel {
		display: flex;
		flex-direction: column;
		gap: var(--space-l); /* mer luft mellom stegene, så hvert kort står for seg */
	}

	/* Telefonen står stille mens du ruller i arbeidsområdet */
	.forhandsvisning {		/* Skjulte etiketter og radioknapper (position: absolute) holder seg inni panelet.
		   Uten dette legger de seg etter hele siden, og siden bak kan rulle forbi verktøyet. */
		position: relative;

		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		padding: var(--space-l);
		background: var(--color-preview-panel);
		overflow-y: auto;
	}

	.seksjon-tittel {
		margin: 0;
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-subtle);
	}

	/* ─── Mobil ─── På PC er verktøylinjen skjult. */
	.verktoylinje {
		display: none;
	}

	/* Under 1024 px (mobil og iPad på høykant): én kolonne. Som auto layout i Figma som går fra vannrett til loddrett.
	   (Tallet står her fordi CSS ikke kan bruke variabler i @media.) */
	@media (max-width: 1023px) {
		.app,
		.app.med-liste {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto 1fr auto; /* topplinje, innhold, verktøylinje */
			height: 100dvh; /* dvh: høyden som faktisk vises, også når adresselinjen på mobilen er synlig */
		}

		/* Verktøylinjen: fire like brede knapper i bunnen */
		.verktoylinje {
			grid-row: 3;
			grid-column: 1;
			display: grid;
			grid-template-columns: repeat(3, 1fr);
			background: var(--color-sidebar);
			border-top: var(--border-width-thin) solid var(--color-border);
			/* Luft under på telefoner med hjem-strek nederst */
			padding-bottom: env(safe-area-inset-bottom);
		}
		.fane {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: var(--space-xs);
			min-height: var(--dimension-56);
			background: none;
			border: none;
			color: var(--color-text-muted);
			font: inherit;
			font-size: var(--font-size-caption);
			cursor: pointer;
			transition: color 120ms ease, background-color 120ms ease; /* samme tid som knappene */
		}
		.fane:hover {
			color: var(--color-text);
			background: var(--color-surface-muted); /* samme hover som radene i samtalelisten */
		}
		/* Den valgte er «her er du»: samme look som den åpne samtalen i listen,
		   egen flate og blå strek. Her ligger streken øverst, mot innholdet den viser. */
		.fane[aria-pressed='true'] {
			color: var(--color-text);
			font-weight: var(--font-weight-button);
			background: var(--color-selected-surface);
			box-shadow: inset 0 var(--dimension-3) 0 var(--color-accent);
		}
		.fane[aria-pressed='true'] :global(svg) {
			color: var(--color-accent);
		}
		/* Høy kontrast i Windows: skygger vises ikke, så streken blir en ekte kant */
		@media (forced-colors: active) {
			.fane[aria-pressed='true'] {
				border-top: var(--dimension-3) solid Highlight;
			}
		}
		.fane:focus-visible {
			outline-offset: calc(-2 * var(--border-width-focus)); /* ringen innenfor knappen, så den ikke kuttes i kanten */
		}

		/* Den smale stripen trengs ikke: verktøylinjen gjør jobben */		.stripe {
			display: none;
		}

		/* Listen er åpen: den fyller skjermen, og resten skjules */
		.app.med-liste .samtale-liste {
			grid-row: 2;
			grid-column: 1;
			border-right: none;
			overflow-y: auto;
		}
		.app.med-liste .arbeid,
		.app.med-liste .forhandsvisning {
			display: none;
		}

		/* Bare én av redigering og forhåndsvisning om gangen */
		.arbeid {
			padding: var(--space-m);
			border-right: none;
		}
		.app.vis-forhand .arbeid,
		.app:not(.vis-forhand) .forhandsvisning {
			display: none;
		}
		.forhandsvisning {
			padding: var(--space-m);
		}
		/* Knappen «Forhåndsvis» i verktøylinjen sier allerede hva dette er. Overskriften er der for skjermlesere,
		   men skjult for øyet, så telefonen får mer plass. (Samme som .visually-hidden.) */
		.forhandsvisning .seksjon-tittel {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip: rect(0 0 0 0);
			white-space: nowrap;
		}

		/* Tittelen i toppen tar for mye plass på en liten skjerm. Den står også i samtalen. */
		.skille,
		.tittel {
			display: none;
		}

		/* Tettere topplinje, så navnet og «Lagret» ikke kolliderer */
		.topplinje {
			padding: var(--space-xs) var(--space-s);
			gap: var(--space-xs);
		}
		.sti,
		.topp-høyre {
			gap: var(--space-xs);
		}
		.app-navn {
			white-space: nowrap;
		}
	}
</style>
