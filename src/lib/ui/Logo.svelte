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
	<!-- Treet: én replikk øverst som deler seg i to svar.
	     Én sammenhengende strek fra venstre til høyre gjennom midtpunktet, pluss én opp.
	     Linjene ender midt i prikkene, så endene gjemmes under dem. -->
	<path class="grein" d="M8 14.2L12 11L16 14.2M12 11V7" />
	<g class="punkt">
		<circle cx="12" cy="7" r="1.5" />
		<circle cx="8" cy="14.2" r="1.5" />
		<circle cx="16" cy="14.2" r="1.5" />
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
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-linejoin: round;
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
