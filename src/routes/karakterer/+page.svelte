<!--
	Galleri: alle fem kundene ved siden av hverandre, og ett valg for humør som gjelder alle.
	Brukes i casen på porteføljen. Som en side i Figma med fem instanser av samme komponent,
	der én variant-egenskap (humør) styrer alle samtidig.
-->
<script lang="ts">
	import Forhandsvisning from '#lib/Forhandsvisning.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import type { Humor, KundeFigur, Scenario } from '#lib/types.ts';

	const kunder: { figur: KundeFigur; navn: string }[] = [
		{ figur: 'mann', navn: 'Jonas' },
		{ figur: 'kvinne', navn: 'Nora' },
		{ figur: 'kort', navn: 'Ingrid' },
		{ figur: 'kroller', navn: 'Yasmin' },
		{ figur: 'langt', navn: 'Ella' }
	];

	const humorer: { label: string; value: Humor; tone: 'noytral' | 'ok' | 'darlig' | 'bra' }[] = [
		{ label: 'Rolig', value: 'rolig', tone: 'noytral' },
		{ label: 'Irritert', value: 'irritert', tone: 'ok' },
		{ label: 'Sint', value: 'sint', tone: 'darlig' },
		{ label: 'Fornøyd', value: 'fornoyd', tone: 'bra' }
	];

	const replikk: Record<Humor, string> = {
		rolig: 'Hei! Har dere denne i en større størrelse?',
		irritert: 'Jeg har ventet i ti minutter.',
		sint: 'Dette er tredje gang!',
		fornoyd: 'Så fint, tusen takk!'
	};

	let humor = $state<Humor>('rolig');

	// En liten samtale per kunde. Bygges på nytt når humøret endres.
	const samtale = (k: { figur: KundeFigur; navn: string }, h: Humor): Scenario => ({
		id: `galleri-${k.figur}`,
		tittel: k.navn,
		kundeNavn: k.navn,
		kundeFigur: k.figur,
		situasjon: 'En kunde kommer bort til kassen.',
		opprettet: 0,
		publisert: null,
		forsteSteg: 's1',
		steg: [
			{
				id: 's1',
				humor: h,
				tidsfrist: null,
				kundeSier: replikk[h],
				svar: [{ id: 'a', tekst: 'Hva kan jeg hjelpe deg med?', kvalitet: 'bra', tilbakemelding: '', nesteSteg: null }]
			}
		]
	});
</script>

<svelte:head>
	<title>Kundene – Scenariobyggeren</title>
</svelte:head>

<main class="galleri">
	<h1 class="visuelt-skjult">Kundene i Scenariobyggeren</h1>
	<SegmentedControl variant="tag" label="Humør" options={humorer} bind:value={humor} />

	<ul class="kunder">
		{#each kunder as k (k.figur)}
			<li>
				<!-- {#key} starter kunden på nytt, så reaksjonen spilles av når humøret byttes -->
				{#key humor}
					<Forhandsvisning scenario={samtale(k, humor)} kompakt />
				{/key}
			</li>
		{/each}
	</ul>
</main>

<style>
	.galleri {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-l);
		padding: var(--space-l);
		min-height: 100vh;
		box-sizing: border-box;
		background: var(--color-background);
	}
	.kunder {
		display: grid;
		/* Fem like brede kolonner. Under 900 px: tre per rad. */
		grid-template-columns: repeat(5, minmax(0, 1fr));
		width: 100%;
		max-width: calc(var(--dimension-360) * 5);
		gap: var(--space-m);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	@media (max-width: 900px) {
		.kunder {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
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
