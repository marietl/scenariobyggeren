<!--
	Valg mellom noen få alternativer, der ett er valgt om gangen.
	Oversatt fra SegmentedControl.astro i mitt-designsystem. Bygd som vanlige radioknapper,
	så det virker med tastatur (piltaster) og skjermleser.
	Nytt: et alternativ kan ha tone («bra», «ok», «darlig», «noytral»). Bare det valgte får fargen, de andre er grå.
	Variant «tag»: hvert valg ser ut som en merkelapp med svak kant, uten felles spor bak.
	Brukes når valgene beskriver noe (kvalitet, humør). Vanlig variant brukes for å bytte visning.
	Bruk: <SegmentedControl label="Kvalitet" bind:value={svar.kvalitet} options={[...]} />
-->
<script lang="ts" generics="T extends string">
	type Valg = { label: string; value: T; tone?: 'bra' | 'ok' | 'darlig' | 'noytral' };
	type Props = { label: string; options: Valg[]; value: T; hideLabel?: boolean; variant?: 'bryter' | 'tag' };

	let { label, options, value = $bindable(), hideLabel = false, variant = 'bryter' }: Props = $props();

	// Unik id, så radioknappene i hvert svar hører sammen og ikke blandes med andre svar
	const navn = $props.id();
</script>

<fieldset class="segmented">
	<legend class="segmented__legend" class:visually-hidden={hideLabel}>{label}</legend>
	<div class="segmented__options" class:segmented__options--tag={variant === 'tag'}>
		{#each options as o (o.value)}
			<label class="segmented__option" data-tone={o.tone}>
				<input class="segmented__input" type="radio" name={navn} value={o.value} bind:group={value} />
				<span>{o.label}</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.segmented {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	.segmented__legend {
		padding: 0;
		margin-bottom: var(--space-xs);
		font-family: var(--font-heading);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		color: var(--color-text);
	}

	/* Et spor med en «knott» som viser hva som er valgt */
	.segmented__options {
		display: inline-flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		padding: var(--space-xs);
		background: var(--color-segmented-track);
		border-radius: var(--radius-control);
	}

	.segmented__option {
		box-sizing: border-box;
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		min-height: calc(var(--button-height) - 2 * var(--space-xs));
		min-width: var(--trykkflate); /* med finger: også korte ord som «OK» blir minst 44 px brede */
		justify-content: center;
		padding: var(--space-xs) var(--button-padding-x-s);
		color: var(--color-on-segmented-track);
		border: var(--border-width-thin) solid transparent;
		border-radius: var(--radius-control);
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-medium);
		line-height: var(--line-height-heading);
		cursor: pointer;
		transition: background-color 120ms ease, color 120ms ease;
	}
	.segmented__option:hover {
		color: var(--color-on-segmented-thumb);
	}

	/* Selve radioknappen ligger usynlig over hele valget */
	.segmented__input {
		position: absolute;
		inset: 0;
		/* Berøring: radioknappen rekker ut over og under, så flaten du trykker på er minst --trykkflate høy,
		   selv om merket ser lite ut. Som Material: ikonet er 24 px, men trykkflaten 48. Med mus er dette 0. */
		inset-block: min(0px, calc((100% - var(--trykkflate)) / 2));
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	/* Valgt: knott med kant og halvfet tekst – ikke bare farge */
	.segmented__option:has(.segmented__input:checked) {
		background: var(--color-segmented-thumb);
		color: var(--color-on-segmented-thumb);
		border-color: var(--color-field-border);
		font-weight: var(--font-weight-button);
	}

	/* Kvalitet: prikk foran og kvalitetsfargen på knotten når den er valgt */
	.segmented__option[data-tone]::before {
		content: '';
		width: var(--dimension-8);
		height: var(--dimension-8);
		border-radius: var(--radius-full);
		background: var(--color-text-subtle);
	}
	/* Prikken er grå til alternativet er valgt. Da får bare det valgte farge,
	   og man ser med en gang hva som er valgt, uten at alle fargene konkurrerer. */
	.segmented__option[data-tone='bra']:has(:checked)::before { background: var(--color-kvalitet-bra); }
	.segmented__option[data-tone='ok']:has(:checked)::before { background: var(--color-kvalitet-ok); }
	.segmented__option[data-tone='darlig']:has(:checked)::before { background: var(--color-kvalitet-darlig); }
	.segmented__option[data-tone='noytral']:has(:checked)::before { background: var(--color-rolig); }
	.segmented__option[data-tone='bra']:has(:checked) { background: var(--color-kvalitet-bra-surface); border-color: var(--color-kvalitet-bra); }
	.segmented__option[data-tone='ok']:has(:checked) { background: var(--color-kvalitet-ok-surface); border-color: var(--color-kvalitet-ok); }
	.segmented__option[data-tone='darlig']:has(:checked) { background: var(--color-kvalitet-darlig-surface); border-color: var(--color-kvalitet-darlig); }
	.segmented__option[data-tone='noytral']:has(:checked) { background: var(--color-humor-rolig); border-color: var(--color-rolig); }

	/* ─── Tag: merkelapper med svak kant ─── */
	.segmented__options--tag {
		gap: var(--space-s);
		padding: 0;
		background: transparent;
	}
	/* Små merkelapper: monospace, store bokstaver og litt luft mellom dem.
	   Minst 25 px høye, så de er lette å treffe (WCAG 2.2 krever minst 24 px). */
	.segmented__options--tag {
		gap: var(--space-xs);
		/* Med finger: nok luft mellom radene, så de store trykkflatene ikke overlapper hverandre */
		row-gap: max(var(--space-xs), calc(var(--trykkflate) - var(--button-height-xs)));
	}
	/* Vanlig skrift og 6 px hjørner, som merkene og tekstfeltene */
	.segmented__options--tag .segmented__option {
		min-height: var(--button-height-xs);
		padding: 0 var(--button-padding-x-xs);
		gap: var(--space-xs);
		border-color: var(--color-border-strong);
		border-radius: var(--radius-field);
		font-family: var(--font-body);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-medium);
	}
	.segmented__options--tag .segmented__option[data-tone]::before {
		width: var(--dimension-6);
		height: var(--dimension-6);
	}
	.segmented__options--tag .segmented__option:hover {
		border-color: var(--color-field-border-hover);
		background: var(--color-surface-muted);
	}
	.segmented__options--tag .segmented__option:has(.segmented__input:checked) {
		font-weight: var(--font-weight-button);
	}
	/* Valgt tag med tone: tonet, som merkene. Flate i samme farge og kant i fargen.
	   Prikken blir stående, så valgt og ikke valgt har samme form: ord og prikk. */
	.segmented__options--tag .segmented__option[data-tone='bra']:has(.segmented__input:checked) {
		color: var(--color-on-kvalitet-bra-surface);
	}
	.segmented__options--tag .segmented__option[data-tone='ok']:has(.segmented__input:checked) {
		color: var(--color-on-kvalitet-ok-surface);
	}
	.segmented__options--tag .segmented__option[data-tone='darlig']:has(.segmented__input:checked) {
		color: var(--color-on-kvalitet-darlig-surface);
	}
	.segmented__options--tag .segmented__option[data-tone='noytral']:has(.segmented__input:checked) {
		color: var(--color-text);
	}

	.segmented__option:has(.segmented__input:focus-visible) {
		outline: var(--border-width-focus) solid var(--color-focus);
		outline-offset: var(--focus-offset);
		z-index: 1;
	}
</style>
