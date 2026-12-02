<!--
	Forhåndsvisningen alene, slik den står i verktøyet: viser bare mobilen, med skygge
	og «Start på nytt». Mørkt/Lyst øverst bytter tema. Skjerm/Mobil er skjult, siden siden heter «Mobilvisning».
	Brukes i casen på porteføljen. Samtalen er eksempelet «Kaffen er for kald».
-->
<script lang="ts">
	import Forhandsvisning from '#lib/Forhandsvisning.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import { eksempelScenario } from '#lib/scenario.ts';

	let tema = $state<'mork' | 'lys'>('lys');
	function settTema(nytt: 'mork' | 'lys') {
		tema = nytt;
		if (nytt === 'lys') document.documentElement.setAttribute('data-theme', 'light');
		else document.documentElement.removeAttribute('data-theme');
	}
	// Lyst som standard i casen, så den skiller seg fra det mørke verktøyet over
	settTema('lys');
</script>

<svelte:head>
	<title>Mobil – Scenariobyggeren</title>
</svelte:head>

<main class="side">
	<h1 class="visuelt-skjult">Slik ser de ansatte samtalen</h1>
	<div class="tema">
		<SegmentedControl
			label="Tema"
			hideLabel
			bind:value={() => tema, settTema}
			options={[
				{ label: 'Mørkt', value: 'mork' },
				{ label: 'Lyst', value: 'lys' }
			]}
		/>
	</div>
	<Forhandsvisning scenario={eksempelScenario} startVisning="mobil" utenValg />
</main>

<style>
	.side {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		box-sizing: border-box;
		min-height: 100vh;
		padding: var(--space-l);
		/* Samme flate som panelet bak forhåndsvisningen i verktøyet */
		background: var(--color-preview-panel);
		color: var(--color-text);
	}
	/* Midt over telefonen, på linje med den */
	.tema {
		display: flex;
		justify-content: center;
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
