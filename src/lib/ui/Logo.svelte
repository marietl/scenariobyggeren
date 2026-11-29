<!--
	Logoen til Scenariobyggeren: én snakkeboble med et lite tre inni.
	Boblen er samtalen, treet er forgreiningen: ett svar fører videre til ulike replikker.
	Det er det som skiller verktøyet fra en vanlig chat.
	Logoen er pynt (aria-hidden): navnet «Scenariobyggeren» står alltid ved siden av.
	Bruk: <Logo />  <Logo storrelse="var(--dimension-64)" />
-->
<script lang="ts">
	let { storrelse = 'var(--dimension-20)' }: { storrelse?: string } = $props();
</script>

<svg class="logo" viewBox="0 0 24 24" style="width: {storrelse}; height: {storrelse}" aria-hidden="true">
	<!-- Boblen, med halen nede til venstre -->
	<path
		class="boble"
		d="M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1 -3 3h-7l-4.5 3.5v-3.5h-2.5a3 3 0 0 1 -3 -3v-9a3 3 0 0 1 3 -3z"
	/>
	<!-- Treet: én replikk øverst som deler seg i to svar -->
	<path class="grein" d="M12 8.3v2M12 10.3l-3.4 2.4M12 10.3l3.4 2.4" />
	<g class="punkt">
		<circle cx="12" cy="7.2" r="1.3" />
		<circle cx="8.3" cy="13.4" r="1.3" />
		<circle cx="15.7" cy="13.4" r="1.3" />
	</g>
</svg>

<style>
	.logo {
		flex-shrink: 0;
		display: block;
	}
	/* Boblen i hovedfargen, treet i fargen som står på hovedfargen (som teksten på knappene) */
	.boble {
		fill: var(--color-accent);
	}
	.grein {
		fill: none;
		stroke: var(--color-on-cta);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.punkt {
		fill: var(--color-on-cta);
	}
	/* Høy kontrast: boblen i tekstfargen og treet i bakgrunnsfargen, så logoen synes */
	@media (forced-colors: active) {
		.boble {
			fill: CanvasText;
		}
		.grein {
			stroke: Canvas;
		}
		.punkt {
			fill: Canvas;
		}
	}
</style>
