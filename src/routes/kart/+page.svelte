<!--
	Samtalen alene: «Bensinpumpen virker ikke», med valget Skjema / Kart øverst, som i verktøyet.
	Brukes i casen på porteføljen. Samme komponenter som verktøyet: StegKort for skjemaet, Kart for kartet.
	Endringer lagres ikke: siden starter med eksempelet hver gang.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import Kart from '#lib/Kart.svelte';
	import StegKort from '#lib/StegKort.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { lagEksempler, fjernSteg, nyttSteg } from '#lib/scenario.ts';
	import { t } from '#lib/i18n.svelte.ts';
	import type { Scenario, Steg, Svar } from '#lib/types.ts';

	const eksempel = lagEksempler().find((s) => s.tittel === 'Bensinpumpen virker ikke')!;
	let scenario = $state<Scenario>(eksempel);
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
