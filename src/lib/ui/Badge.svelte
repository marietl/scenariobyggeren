<!--
	Liten merkelapp. Fra Badge.astro i mitt-designsystem.
	Nytt i Scenariobyggeren: variantene «bra», «ok» og «darlig» for kvaliteten på et svar.
	Regel: kvalitet vises alltid med ord OG farge, aldri bare farge.
	Nytt: linje – bare en tynn grå kant og en farget prikk, ingen fylt flate. Roligere i lister.
	Bruk: <Badge>Karakter</Badge>  <Badge variant="bra">Bra</Badge>  <Badge variant="success" linje>Publisert</Badge>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		variant?: 'neutral' | 'accent' | 'success' | 'danger' | 'info' | 'bra' | 'ok' | 'darlig';
		linje?: boolean;
		children: Snippet;
	};
	let { variant = 'neutral', linje = false, children }: Props = $props();
</script>

<span class="badge badge--{variant}" class:badge--linje={linje}>{@render children()}</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-s);
		background: var(--color-surface-muted);
		color: var(--color-text-muted);
		border-radius: var(--radius-full);
		font-family: var(--font-heading);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		line-height: var(--line-height-heading);
		white-space: nowrap;
	}
	.badge--accent {
		background: var(--color-accent-surface);
		color: var(--color-on-accent-surface);
	}
	.badge--success { background: var(--color-success-surface); color: var(--color-text); }
	.badge--danger  { background: var(--color-danger-surface);  color: var(--color-on-danger-surface); }
	.badge--info    { background: var(--color-info-surface);    color: var(--color-text); }

	/* Tonet: kvalitet og feil får en flate i samme farge, lys (eller mørk) tekst og en farget kant.
	   Kanten gjør at merket synes mot kortet (minst 3 : 1), teksten har minst 9 : 1 mot flaten.
	   6 px hjørner, som tekstfeltene. Ordet bærer meningen, fargen forsterker. */
	.badge--bra,
	.badge--ok,
	.badge--darlig,
	.badge--danger {
		border: var(--border-width-thin) solid;
		border-radius: var(--radius-field);
		font-family: var(--font-body);
	}
	.badge--bra    { color: var(--color-on-kvalitet-bra-surface);    border-color: var(--color-kvalitet-bra); }
	.badge--ok     { color: var(--color-on-kvalitet-ok-surface);     border-color: var(--color-kvalitet-ok); }
	.badge--darlig { color: var(--color-on-kvalitet-darlig-surface); border-color: var(--color-kvalitet-darlig); }
	.badge--danger { border-color: var(--color-danger); }
	/* Linje: tynn grå kant, ingen flate. Fargen ligger bare i prikken, som i humør-valgene. */
	.badge.badge--linje {
		padding: var(--dimension-2) var(--space-s);
		background: transparent;
		color: var(--color-text-muted);
		border: var(--border-width-thin) solid var(--color-border-strong);
	}
	.badge--linje::before {
		content: '';
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
		background: var(--color-text-subtle);
	}
	.badge--linje.badge--success::before { background: var(--color-kvalitet-bra); }
	.badge--linje.badge--info::before    { background: var(--color-kvalitet-ok); }

	.badge--bra    { background: var(--color-kvalitet-bra-surface); }
	.badge--ok     { background: var(--color-kvalitet-ok-surface); }
	.badge--darlig { background: var(--color-kvalitet-darlig-surface); }
	/* Prikk foran, som på taggene: humør og kvalitet har alltid ord og prikk */
	.badge--bra::before,
	.badge--ok::before,
	.badge--darlig::before {
		content: '';
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
	}
	.badge--bra::before    { background: var(--color-kvalitet-bra); }
	.badge--ok::before     { background: var(--color-kvalitet-ok); }
	.badge--darlig::before { background: var(--color-kvalitet-darlig); }
</style>
