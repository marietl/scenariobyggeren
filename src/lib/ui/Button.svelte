<!--
	Knapp. Oversatt fra Button.astro i mitt-designsystem: samme varianter og samme CSS.
	Bruk: <Button>Lagre</Button>
	      <Button variant="secondary" size="s" onclick={...}>Start på nytt</Button>
	      <Button variant="ghost" iconOnly aria-label="Bytt tema">☀</Button>
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// Props = egenskapene i Figma-komponenten. «...rest» sender resten videre (onclick, aria-label osv.)
	type Props = HTMLButtonAttributes & {
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
		size?: 'm' | 's';
		iconOnly?: boolean; // Bare ikon. Husk aria-label, så skjermlesere vet hva knappen gjør.
		children: Snippet;
	};

	let { variant = 'primary', size = 'm', iconOnly = false, type = 'button', children, ...rest }: Props =
		$props();
</script>

<button
	{type}
	class="button button--{variant}"
	class:button--small={size === 's'}
	class:button--icon-only={iconOnly}
	{...rest}
>
	{@render children()}
</button>

<style>
	.button {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--button-gap);
		min-height: var(--button-height);
		padding: var(--button-padding-y) var(--button-padding-x);
		border: var(--border-width-thin) solid transparent;
		border-radius: var(--radius-control);
		font-family: var(--font-heading);
		font-size: var(--font-size-body);
		font-weight: var(--font-weight-button);
		line-height: var(--line-height-heading);
		cursor: pointer;
		/* Liten, rask respons: knappen «svarer» når du holder over og trykker */
		transition:
			background-color 120ms ease,
			transform 80ms ease;
	}
	.button:active:not(:disabled) {
		transform: scale(0.97);
	}

	.button--primary {
		background: var(--color-cta);
		color: var(--color-on-cta);
	}
	.button--primary:hover:not(:disabled) {
		background: var(--color-cta-hover);
	}

	.button--secondary {
		background: var(--color-surface);
		color: var(--color-text);
		border-color: var(--color-border-strong);
	}
	.button--secondary:hover:not(:disabled) {
		background: var(--color-surface-muted);
	}

	/* Stille knapp: ingen bakgrunn før man holder over */
	.button--ghost {
		background: transparent;
		color: var(--color-text);
	}
	.button--ghost:hover:not(:disabled) {
		background: var(--color-hover-wash);
	}

	/* Farlig handling: Slett */
	.button--danger {
		background: var(--color-danger);
		color: var(--color-on-danger);
	}
	.button--danger:hover:not(:disabled) {
		background: var(--color-danger-hover);
	}

	.button--small {
		min-height: var(--button-height-s);
		padding: var(--button-padding-y-s) var(--button-padding-x-s);
		font-size: var(--font-size-small);
	}

	.button--icon-only {
		padding: 0;
		width: var(--button-height);
	}
	/* Ikonknapper uten bakgrunn: dempet farge, tydelig når du holder over.
	   Samme som tannhjulet, filteret og stjernen, så alle ikonene ser like ut. */
	.button--ghost.button--icon-only {
		color: var(--color-text-muted);
	}
	.button--ghost.button--icon-only:hover:not(:disabled) {
		color: var(--color-text);
	}
	.button--small.button--icon-only {
		width: var(--button-height-s);
	}

	.button:disabled {
		background: var(--color-disabled-surface);
		color: var(--color-on-disabled);
		border-color: transparent;
		cursor: not-allowed;
	}
</style>
