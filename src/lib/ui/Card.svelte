<!--
	Kort. Fra Card.astro i mitt-designsystem, med én ny tilstand for editoren:
	  selected: kortet du jobber med nå (lysere grå kant, som valgt i en bryter)
	Feil vises ikke på selve kortet, men med et merke («1 mangler») og ved feltet som mangler.
	Bruk: <Card selected={erValgt} onfocusin={velg}>…</Card>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	type Props = HTMLAttributes<HTMLDivElement> & {
		selected?: boolean;
		children: Snippet;
	};
	let { selected = false, children, ...rest }: Props = $props();
</script>

<div class="card" class:card--selected={selected} {...rest}>
	{@render children()}
</div>

<style>
	.card {
		display: flex;
		flex-direction: column;
		/* Romslig: innholdet skal ikke stå trangt mot kanten */
		gap: var(--space-m);
		padding: var(--space-l);
		background: var(--color-surface);
		color: var(--color-text);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
		transition:
			border-color 150ms ease,
			box-shadow 150ms ease;
	}
	.card:hover {
		border-color: var(--color-border-strong);
	}

	/* Valgt: grå kant og en svak glød, så du ser hvor du er */
	.card--selected,
	.card--selected:hover {
		/* Valgt: grå kant, svak ring og en blå strek til venstre: «her jobber du».
		   Unntak fra «blått er bare det man trykker på»: «her er du» kan være blått. */
		border-color: var(--color-field-border);
		box-shadow:
			inset var(--dimension-3) 0 0 var(--color-accent),
			0 0 0 var(--dimension-3) var(--color-surface-muted);
	}

	/* Høy kontrast: gløden forsvinner, så valgt kort får tykkere kant */
	@media (forced-colors: active) {
		.card--selected {
			border-width: var(--dimension-3);
		}
	}
</style>
