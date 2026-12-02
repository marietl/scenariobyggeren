<!--
	Samtalen alene: «Bensinpumpen virker ikke», med valget Skjema / Kart øverst, som i verktøyet.
	Brukes i casen på porteføljen. Samme komponenter som verktøyet: StegKort for skjemaet, Kart for kartet.
	Endringer lagres i nettleseren, som i verktøyet, og «Lagret» vises ved feltet du endret.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import Kart from '#lib/Kart.svelte';
	import StegKort from '#lib/StegKort.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { lagEksempler, fjernSteg, nyttSteg } from '#lib/scenario.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import type { Scenario, Steg, Svar } from '#lib/types.ts';

	// Egen lagringsplass, så eksempelet i casen ikke blandes med samtalene dine i verktøyet
	const LAGRING_NOKKEL = 'scenariobyggeren-kart';
	function last(): Scenario {
		try {
			const lagret = localStorage.getItem(LAGRING_NOKKEL);
			if (lagret) return JSON.parse(lagret);
		} catch {}
		return lagEksempler().find((s) => s.tittel === 'Bensinpumpen virker ikke')!;
	}
	let scenario = $state<Scenario>(last());
	let valgtId = $state<string | null>(null);
	// Kartet først: det er det som viser forgreiningen best
	let visning = $state<'skjema' | 'kart'>('kart');

	const nummerFor = (id: string) => scenario.steg.findIndex((s) => s.id === id) + 1;
	const slettSteg = (steg: Steg) => fjernSteg(scenario, steg.id);
	const slettSvar = (steg: Steg, i: number) => steg.svar.splice(i, 1);

	// Hopp til et steg i skjemaet og sett markøren i feltet, som i verktøyet
	async function gaTil(stegId: string, svarId?: string) {
		visning = 'skjema';
		valgtId = stegId;
		await tick();
		const felt = svarId
			? document.querySelector<HTMLElement>(`#svar-${svarId} input:not([type=radio])`)
			: document.querySelector<HTMLElement>(`#steg-${stegId} textarea`);
		const rolig = matchMedia('(prefers-reduced-motion: reduce)').matches;
		felt?.scrollIntoView({ block: 'center', behavior: rolig ? 'auto' : 'smooth' });
		felt?.focus({ preventScroll: true });
	}

	// Lagring: samme oppskrift som i verktøyet. Venter 0,8 sekunder etter siste endring.
	// sistEndret husker hvilket steg du skrev i, så «Lagret» vises ved akkurat det feltet.
	let lagretStatus = $state<'saved' | 'saving'>('saved');
	let sistEndret = $state<string | null>(null);
	let lagringsTimer: ReturnType<typeof setTimeout>;
	$effect(() => {
		const data = JSON.stringify(scenario);
		lagretStatus = 'saving';
		clearTimeout(lagringsTimer);
		lagringsTimer = setTimeout(() => {
			try {
				localStorage.setItem(LAGRING_NOKKEL, data);
			} catch {}
			lagretStatus = 'saved';
		}, 800);
	});

	async function leggTilReaksjon(svar: Svar) {
		const nytt = nyttSteg();
		scenario.steg.push(nytt);
		svar.nesteSteg = nytt.id;
		await gaTil(nytt.id);
	}
</script>

<svelte:head>
	<title>Samtalen – Scenariobyggeren</title>
</svelte:head>

<main class="side">
	<h1 class="visuelt-skjult">{scenario.tittel}</h1>
	<!-- Kartet har h3 på kortene, som i verktøyet der det står under h2 «Samtalen» -->
	<h2 class="visuelt-skjult">{t('samtalen')}</h2>
	<div class="topp">
		<SegmentedControl
			label={t('visSamtalenSom')}
			hideLabel
			bind:value={visning}
			options={[
				{ label: t('skjemaVisning'), value: 'skjema' },
				{ label: t('kartVisning'), value: 'kart' }
			]}
		/>
	</div>

	{#if visning === 'kart'}
		<Kart bind:scenario {valgtId} onApne={gaTil} onSlettSteg={slettSteg} onSlettSvar={slettSvar} />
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
					onSlettSteg={slettSteg}
					onSlettSvar={slettSvar}
					lagreStatus={sistEndret === steg.id ? lagretStatus : null}
					onEndret={() => (sistEndret = steg.id)}
				/>
			{/each}
		</div>
	{/if}
</main>

<style>
	.side {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		box-sizing: border-box;
		height: 100vh;
		overflow-y: auto;
		padding: var(--space-l);
		background: var(--color-background);
		color: var(--color-text);
	}
	/* Skjema/Kart står fast øverst, så du kan bytte tilbake når du har rullet ned i skjemaet */
	.topp {
		position: sticky;
		top: calc(var(--space-l) * -1);
		z-index: 2;
		display: flex;
		justify-content: flex-end;
		margin: calc(var(--space-l) * -1) calc(var(--space-l) * -1) 0;
		padding: var(--space-s) var(--space-l);
		background: var(--color-background);
	}
	.kort-stabel {
		display: flex;
		flex-direction: column;
		gap: var(--space-l);
	}
	.visuelt-skjult {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
