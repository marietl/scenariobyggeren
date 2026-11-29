<!--
	Innstillinger bak et tannhjul. Bygd på samme måte som Menu i mitt-designsystem, men i Svelte.
	Bruker nettleserens egen «popover»: menyen legger seg øverst over alt (også utenfor kartet),
	og lukkes med Esc eller klikk utenfor uten ekstra kode.
	Tastatur: piltaster opp og ned, Home og End, Enter eller mellomrom for å velge.

	Bruk:
	<Menu label="Valg for steg 1" items={[
		{ label: 'Endre tekst', onclick: endre },
		{ type: 'valg', label: 'Betenkningstid', value: '15', options: [...], onvalg: sett },
		{ type: 'skille' },
		{ label: 'Slett', onclick: slett, farlig: true }
	]} />
-->
<script lang="ts" module>
	import type { IkonNavn } from '#lib/ui/Icon.svelte';

	// ikon: valgfritt ikon foran teksten, så hver handling er lett å kjenne igjen
	export type MenyValg =
		| { type?: 'handling'; label: string; onclick: () => void; farlig?: boolean; ikon?: IkonNavn }
		| {
				type: 'valg';
				label: string;
				ikon?: IkonNavn;
				value: string;
				liste?: boolean; // ett valg per linje med hake, som en nedtrekksliste
				options: { label: string; value: string; lang?: string }[]; // lang: språket teksten er på, så skjermleseren uttaler den riktig
				onvalg: (verdi: string) => void;
		  }
		| { type: 'skille' };
</script>

<script lang="ts">
	import Icon from '#lib/ui/Icon.svelte';

	// knappTekst: vis tekst på knappen (for eksempel «Filter»). Uten tekst vises bare ikonet.
	// Er teksten noe annet enn label (som «NO»), leser skjermleseren begge: «Språk, NO».
	type Props = { label: string; items: MenyValg[]; ikon?: IkonNavn; knappTekst?: string };
	let { label, items, ikon = 'settings', knappTekst }: Props = $props();

	const id = $props.id();
	let apen = $state(false);
	let knapp: HTMLButtonElement;
	let meny: HTMLDivElement;

	// Plasser menyen rett under knappen, og hold den innenfor vinduet
	function plasser() {
		const r = knapp.getBoundingClientRect();
		const bredde = meny.offsetWidth;
		const venstre = Math.min(Math.max(8, r.right - bredde), window.innerWidth - bredde - 8);
		const topp = Math.min(r.bottom + 4, window.innerHeight - meny.offsetHeight - 8);
		meny.style.left = `${venstre}px`;
		meny.style.top = `${topp}px`;
	}

	function lukkVedRulling() {
		meny?.hidePopover();
	}

	function vedToggle(e: ToggleEvent) {
		apen = e.newState === 'open';
		if (apen) {
			plasser();
			meny.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
			// Menyen følger ikke med når siden ruller, så den lukkes i stedet
			addEventListener('scroll', lukkVedRulling, { capture: true, once: true });
		} else {
			removeEventListener('scroll', lukkVedRulling, { capture: true });
		}
	}

	function vedTast(e: KeyboardEvent) {
		const valg = [...meny.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
		const her = valg.indexOf(document.activeElement as HTMLElement);
		let neste = -1;
		if (e.key === 'ArrowDown') neste = (her + 1) % valg.length;
		else if (e.key === 'ArrowUp') neste = (her - 1 + valg.length) % valg.length;
		else if (e.key === 'Home') neste = 0;
		else if (e.key === 'End') neste = valg.length - 1;
		if (neste >= 0) {
			e.preventDefault();
			valg[neste].focus();
		}
	}

	function velg(handling: () => void) {
		meny.hidePopover();
		knapp.focus();
		handling();
	}
</script>

<button
	bind:this={knapp}
	class="utloser"
	class:utloser--tekst={!!knappTekst}
	popovertarget={id}
	aria-label={!knappTekst ? label : knappTekst === label ? undefined : `${label}, ${knappTekst}`}
	aria-haspopup="menu"
	aria-expanded={apen}
>
	{#if knappTekst}<span>{knappTekst}</span>{/if}
	<Icon name={ikon} />
</button>

<div bind:this={meny} {id} popover="auto" class="meny" role="menu" aria-label={label} ontoggle={vedToggle} onkeydown={vedTast} tabindex="-1">
	{#each items as valg, i (i)}
		{#if valg.type === 'skille'}
			<div class="skille" role="separator"></div>
		{:else if valg.type === 'valg'}
			<div role="group" aria-label={valg.label} class="gruppe">
				<span class="gruppe-navn" aria-hidden="true">
					{#if valg.ikon}<Icon name={valg.ikon} size="s" />{/if}
					{valg.label}
				</span>
				{#if valg.liste}
					<!-- Nedtrekksliste: ett valg per linje, med hake ved det som er valgt -->
					<div class="radio-liste">
						{#each valg.options as o (o.value)}
							<button
								class="valg radio-linje"
								role="menuitemradio"
								aria-checked={o.value === valg.value}
								onclick={() => velg(() => valg.onvalg(o.value))}
							>
								<span lang={o.lang}>{o.label}</span>
								{#if o.value === valg.value}<Icon name="check" size="s" />{/if}
							</button>
						{/each}
					</div>
				{:else}
				<div class="radio-rad">
					{#each valg.options as o (o.value)}
						<button
							class="radio"
							role="menuitemradio"
							aria-checked={o.value === valg.value}
							onclick={() => velg(() => valg.onvalg(o.value))}>{o.label}</button
						>
					{/each}
				</div>
				{/if}
			</div>
		{:else}
			<button class="valg" class:farlig={valg.farlig} role="menuitem" onclick={() => velg(valg.onclick)}>
				{#if valg.ikon}<Icon name={valg.ikon} size="s" />{/if}
				{valg.label}
			</button>
		{/if}
	{/each}
</div>

<style>
	.utloser {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--button-height-s);
		height: var(--button-height-s);
		padding: 0;
		color: var(--color-text-muted);
		background: transparent;
		border: 0;
		border-radius: var(--radius-control);
		cursor: pointer;
		transition: color 120ms ease, background-color 120ms ease;
	}
	/* Knapp med tekst: små store bokstaver, som overskriftene i listen */
	.utloser--tekst {
		width: auto;
		gap: var(--space-xs);
		padding: 0 var(--space-s);
		font: inherit;
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
	}

	/* Samme som alle ikonknapper: dempet, tydelig og med svak bakgrunn når du holder over */
	.utloser:hover,
	.utloser[aria-expanded='true'] {
		color: var(--color-text);
		background: var(--color-hover-wash);
	}

	/* Menyen ligger i nettleserens øverste lag, plassert av plasser() */
	.meny {
		position: fixed;
		inset: auto;
		margin: 0;
		min-width: var(--layout-menu-min);
		padding: var(--space-xs);
		color: var(--color-text);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border-strong);
		border-radius: var(--radius-m);
		box-shadow: 0 var(--dimension-8) var(--dimension-24) var(--color-backdrop);
	}
	.meny:not(:popover-open) {
		display: none;
	}
	.meny:popover-open {
		display: flex;
		flex-direction: column;
	}

	.valg {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		box-sizing: border-box;
		min-height: var(--size-target-s);
		padding: var(--space-xs) var(--space-s);
		text-align: left;
		font: inherit;
		font-size: var(--font-size-small);
		color: var(--color-text);
		background: transparent;
		border: 0;
		border-radius: var(--radius-s);
		cursor: pointer;
	}
	.valg:hover,
	.valg:focus-visible {
		background: var(--color-surface-muted);
	}
	.farlig {
		color: var(--color-danger);
	}

	.skille {
		margin: var(--space-xs) 0;
		border-top: var(--border-width-thin) solid var(--color-border);
	}

	.gruppe {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-s);
	}
	.gruppe-navn {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		color: var(--color-text-subtle);
	}
	.radio-liste {
		display: flex;
		flex-direction: column;
		margin: 0 calc(var(--space-s) * -1);
	}
	.radio-linje {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}
	/* Valgt: hake og halvfet, i vanlig tekstfarge. Valgt er grått, blått betyr «trykk her». */
	.radio-linje[aria-checked='true'] {
		font-weight: var(--font-weight-button);
		color: var(--color-text);
	}

	.radio-rad {
		display: flex;
		gap: var(--space-xs);
	}
	.radio {
		min-height: var(--size-target-s);
		padding: 0 var(--space-s);
		font: inherit;
		font-size: var(--font-size-small);
		color: var(--color-text);
		background: var(--color-surface-muted);
		border: var(--border-width-thin) solid transparent;
		border-radius: var(--radius-s);
		cursor: pointer;
	}
	/* Valgt: kant og halvfet, ikke bare farge */
	.radio[aria-checked='true'] {
		border-color: var(--color-field-border);
		background: var(--color-segmented-thumb);
		font-weight: var(--font-weight-button);
	}
</style>
