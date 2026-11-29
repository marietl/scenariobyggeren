<!--
	Logoen til Scenariobyggeren: to snakkebobler som overlapper.
	Boblen bak er kunden, boblen foran er den ansatte som svarer. Det er hele verktøyet: en samtale.
	Mellomrommet rundt boblen foran er klippet ut av boblen bak (maske), så de skilles
	på alle bakgrunner uten en kant i bakgrunnsfargen.
	Logoen er pynt (aria-hidden): navnet «Scenariobyggeren» står alltid ved siden av.
	Bruk: <Logo />  <Logo storrelse="var(--dimension-32)" />
-->
<script lang="ts">
	let { storrelse = 'var(--dimension-20)' }: { storrelse?: string } = $props();
	// Egen id per logo, så flere logoer på samme side ikke deler maske
	const id = `logo-${Math.random().toString(36).slice(2, 8)}`;
</script>

<svg class="logo" viewBox="0 0 24 24" style="width: {storrelse}; height: {storrelse}" aria-hidden="true">
	<defs>
		<mask id={id}>
			<rect width="24" height="24" fill="white" />
			<!-- Boblen foran, litt større (tykk strek), klippes ut av boblen bak -->
			<path d={FORAN} fill="black" stroke="black" stroke-width="3" stroke-linejoin="round" />
		</mask>
	</defs>
	<!-- Bak: kunden, halen til venstre -->
	<path class="bak" d={BAK} mask="url(#{id})" />
	<!-- Foran: den ansatte, halen til høyre -->
	<path class="foran" d={FORAN} />
</svg>

<script lang="ts" module>
	// Boblene er avrundede rektangler med en hale. Tegnet på et rutenett på 24 × 24, som ikonene.
	const BAK = 'M5.5 2h8a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1 -3.5 3.5h-5.5l-3.5 3v-3.2a3.5 3.5 0 0 1 -2.5 -3.3v-4a3.5 3.5 0 0 1 3.5 -3.5z';
	const FORAN = 'M10.5 9h8a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1 -2.5 3.3v3.2l-3.5 -3h-5.5a3.5 3.5 0 0 1 -3.5 -3.5v-4a3.5 3.5 0 0 1 3.5 -3.5z';
</script>

<style>
	.logo {
		flex-shrink: 0;
		display: block;
	}
	/* Bak: hovedfargen, svakere. Foran: hovedfargen. Virker i både mørkt og lyst tema. */
	.bak {
		fill: color-mix(in srgb, var(--color-accent) 50%, transparent);
	}
	.foran {
		fill: var(--color-accent);
	}
	/* Høy kontrast: begge boblene i tekstfargen, så logoen synes */
	@media (forced-colors: active) {
		.bak,
		.foran {
			fill: CanvasText;
		}
	}
</style>
