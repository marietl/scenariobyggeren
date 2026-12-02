<!--
	Karakterene: velg én kunde og ett humør, og se dem stort, slik de ansatte ser dem.
	Samme oppsett som «Karakterer» i designsystemet. Brukes i casen på porteføljen.
	Før stod alle fem små ved siden av hverandre, men da ble teksten for liten til å lese, særlig på mobil.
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

	let figur = $state<KundeFigur>('kvinne');
	let humor = $state<Humor>('irritert');

	// En liten samtale med kunden du har valgt. $derived bygger den på nytt når kunde eller humør endres.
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
				svar: [
					{ id: 'a', tekst: 'Beklager! Hva kan jeg hjelpe deg med?', kvalitet: 'bra', tilbakemelding: 'Du tok kunden på alvor.', nesteSteg: null },
					{ id: 'b', tekst: 'Det er mye å gjøre i dag.', kvalitet: 'darlig', tilbakemelding: 'Kunden føler seg avvist.', nesteSteg: null }
				]
			}
		]
	});
	const valgt = $derived(samtale(kunder.find((k) => k.figur === figur) ?? kunder[0], humor));
</script>

<svelte:head>
	<title>Kundene – Scenariobyggeren</title>
</svelte:head>

<main class="galleri">
	<h1 class="visuelt-skjult">Kundene i Scenariobyggeren</h1>
	<div class="valg">
		<SegmentedControl
			variant="tag"
			label="Kunde"
			options={kunder.map((k) => ({ label: k.navn, value: k.figur }))}
			bind:value={figur}
		/>
		<SegmentedControl variant="tag" label="Humør" options={humorer} bind:value={humor} />
	</div>

	<!-- {#key} starter kunden på nytt, så reaksjonen spilles av ved hvert bytte -->
	{#key `${figur}-${humor}`}
		<Forhandsvisning scenario={valgt} startVisning="mobil" utenValg />
	{/key}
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
	/* Valgene står over telefonen og bryter til ny linje på smale skjermer */
	.valg {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-m) var(--space-xl);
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
