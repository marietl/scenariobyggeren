<!--
	Tekstfelt med etikett, hjelpetekst og feilmelding. Fra TextField.astro i mitt-designsystem.
	Etiketten finnes alltid, så skjermlesere vet hva feltet er.
	hideLabel skjuler den bare for øyet, der feltet forklarer seg selv (som teksten i et replikk-kort).
	Bruk: <TextField label="Replikk" bind:value={replikk.tekst} multiline hideLabel />
-->
<script lang="ts">
	import Icon from '#lib/ui/Icon.svelte';
	type Props = {
		label: string;
		value: string;
		multiline?: boolean;
		rows?: number;
		hideLabel?: boolean;
		hint?: string;
		error?: string;
		placeholder?: string;
		/** «Stille» felt: ser ut som vanlig tekst til du holder over eller klikker. Til tekst inni kort. */
		quiet?: boolean;
		/** Stor tekst i feltet, for overskrifter som navnet på samtalen */
		size?: 'm' | 'l';
	};

	let {
		label,
		value = $bindable(),
		multiline = false,
		rows = 2,
		hideLabel = false,
		hint,
		error,
		placeholder,
		quiet = false,
		size = 'm'
	}: Props = $props();

	// $props.id() gir en unik id, så etiketten blir koblet til riktig felt
	const id = $props.id();

	// ─── Feltet vokser med teksten ───
	// Hele teksten skal kunne leses uten å rulle inni feltet.
	// Nye nettlesere gjør det selv med CSS (field-sizing: content, se stilen under).
	// Eldre nettlesere: vi måler teksten og setter høyden selv hver gang den endres.
	let felt = $state<HTMLTextAreaElement>();
	const cssVokser = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');
	$effect(() => {
		if (!felt || cssVokser) return;
		value; // leses her, så dette kjører på nytt når teksten endres
		felt.style.height = 'auto';
		// scrollHeight = høyden på all teksten. Kanten legges til, fordi den ikke er med.
		felt.style.height = `${felt.scrollHeight + felt.offsetHeight - felt.clientHeight}px`;
	});
</script>

<div class="field" class:field--error={!!error} class:field--quiet={quiet} class:field--large={size === 'l'}>
	<label for={id} class="field__label" class:visually-hidden={hideLabel}>{label}</label>
	{#if hint}
		<p class="field__hint" id="{id}-hint">{hint}</p>
	{/if}

	{#if multiline}
		<textarea
			{id}
			bind:this={felt}
			class="field__control field__control--multiline"
			style="--rader: {rows}"
			{rows}
			{placeholder}
			bind:value
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
				undefined}
		></textarea>
	{:else}
		<input
			{id}
			class="field__control"
			{placeholder}
			bind:value
			aria-invalid={error ? 'true' : undefined}
			aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
				undefined}
		/>
	{/if}

	{#if error}
		<!-- Feil vises under feltet med NB-ikonet. Farge alene ser ikke alle. -->
		<p class="field__error" id="{id}-error"><Icon name="alert-circle" size="s" />{error}</p>
	{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	.field__label {
		font-family: var(--font-heading);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		color: var(--color-text);
	}
	.field__hint {
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-subtle);
	}
	.field__control {
		box-sizing: border-box;
		width: 100%;
		min-height: var(--field-height);
		padding: var(--field-padding-y) var(--field-padding-x);
		background: var(--color-field-surface);
		color: var(--color-text);
		border: var(--border-width-thin) solid var(--color-field-border);
		border-radius: var(--radius-field);
		font-family: var(--font-body);
		font-size: var(--font-size-body);
		line-height: var(--line-height-body);
		transition: border-color 120ms ease, background-color 120ms ease;
	}
	/* Plassholder: kursiv, så den ikke ser ut som noe du har skrevet selv */
	.field__control::placeholder {
		color: var(--color-placeholder, var(--color-text-subtle));
		font-style: italic;
		opacity: 1;
	}
	/* Flerlinjefelt vokser med teksten, så du ser alt du har skrevet.
	   Minst så mange linjer som «rows» sier. 1lh = én tekstlinje. */
	.field__control--multiline {
		field-sizing: content;
		min-height: max(var(--field-height), calc(var(--rader) * 1lh + 2 * var(--field-padding-y) + 2 * var(--border-width-thin)));
		resize: none; /* trengs ikke: feltet blir så høyt som teksten */
		overflow: hidden;
	}
	.field__control:hover {
		border-color: var(--color-field-border-hover);
	}
	.field__control:focus-visible {
		outline: var(--border-width-focus) solid var(--color-focus);
		outline-offset: var(--focus-offset);
	}

	/* Stille felt: ingen kant før du holder over eller skriver */
	.field--quiet .field__control {
		background: transparent;
		border-color: transparent;
		padding-inline: var(--space-xs);
		resize: none;
	}
	.field--quiet .field__control:hover {
		border-color: var(--color-border-strong);
	}
	.field--quiet .field__control:focus-visible {
		background: var(--color-field-surface);
		border-color: var(--color-field-border);
		outline-offset: 0;
	}

	/* Stort felt: overskrift-størrelse, så feltet ser ut som det det blir */
	.field--large .field__control {
		font-family: var(--font-heading);
		font-size: var(--font-size-h2);
		font-weight: var(--font-weight-button);
		line-height: var(--line-height-heading);
	}

	/* I det store feltet: vanlig vekt på plassholderen, så den ikke ligner en ferdig overskrift */
	.field--large .field__control::placeholder {
		font-weight: var(--font-weight-regular);
	}

	.field--error .field__control {
		border-color: var(--color-danger);
	}
	.field__error {
		display: flex;
		align-items: flex-start;
		gap: var(--space-xs);
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-danger);
	}
	/* Ikonet midt på første linje: (linjehøyden – ikonet) / 2 ned.
	   1lh = høyden på én tekstlinje. Går feilen over to linjer, står ikonet ved den første. */
	.field__error :global(.ikon) {
		margin-top: calc((1lh - var(--icon-size-s)) / 2);
	}

	/* Høy kontrast i Windows: felt uten kant får en synlig kant */
	@media (forced-colors: active) {
		.field--quiet .field__control {
			border-color: CanvasText;
		}
	}
</style>
