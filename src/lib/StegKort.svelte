<!--
	Ett steg i samtalen, som et skjema: hva kunden sier, og svarene den ansatte kan velge.
	Alt som kan endres ser ut som felt eller knapper. Alt som er tomt sier hva du skal skrive.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { tick } from 'svelte';
	import type { Steg, Svar } from '#lib/types.ts';
	import { nyttSvar, type Funn } from '#lib/scenario.ts';
	import Card from '#lib/ui/Card.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import SaveStatus from '#lib/ui/SaveStatus.svelte';
	import Menu, { type MenyValg } from '#lib/ui/Menu.svelte';
	import { t, humorTekst, kvalitetTekst } from '#lib/i18n.svelte.ts';

	type Props = {
		steg: Steg;
		nummer: number;
		kundeNavn: string;
		selected?: boolean;
		onvelg?: () => void;
		/** Lag et nytt steg der kunden reagerer på dette svaret */
		onLeggTilReaksjon: (svar: Svar) => void;
		/** Hopp til et annet steg */
		onGaTil: (stegId: string) => void;
		/** Hvilket nummer et steg har, så vi kan skrive «Gå til steg 3» */
		nummerFor: (stegId: string) => number;
		/** Det første steget kan ikke slettes */
		erForste: boolean;
		/** Det som mangler i dette steget. Tom til du har prøvd å publisere. */
		feil?: Funn[];
		onSlettSteg: (steg: Steg) => void;
		onSlettSvar: (steg: Steg, indeks: number) => void;
		/** Lagringsstatus vist i kortet du sist endret. null i de andre kortene. */
		lagreStatus?: 'saved' | 'saving' | null;
		/** Sier fra når du skriver eller velger noe i kortet */
		onEndret?: () => void;
	};

	let {
		steg = $bindable(),
		nummer,
		kundeNavn,
		selected = false,
		onvelg,
		onLeggTilReaksjon,
		onGaTil,
		nummerFor,
		erForste,
		feil = [],
		onSlettSteg,
		onSlettSvar,
		lagreStatus = null,
		onEndret
	}: Props = $props();

	// Hvor «Lagret» skal stå: i svaret du skrev i, eller øverst i steget hvis du endret noe annet.
	// Da står den nær feltet, også når steget er høyt og toppen er rullet ut av syne.
	let sistFelt = $state<string>('steg');
	function vedEndring(e: Event) {
		const svarBoks = (e.target as HTMLElement).closest<HTMLElement>('[id^="svar-"]');
		sistFelt = svarBoks ? svarBoks.id.slice('svar-'.length) : 'steg';
		onEndret?.();
	}

	// Navnet i starten av en etikett («Kunden sier») og midt i en setning («Hvordan har kunden det?»)
	const navn = $derived(kundeNavn.trim() || t('kunden'));
	const navnISetning = $derived(kundeNavn.trim() || t('kundenLiten'));

	// Humør bruker de samme fargene som kvalitet: grønt for fornøyd, gult for irritert, rødt for sint
	// $derived: navnene oppdateres når språket byttes
	const humorValg = $derived([
		{ label: humorTekst('rolig'), value: 'rolig' as const, tone: 'noytral' as const },
		{ label: humorTekst('irritert'), value: 'irritert' as const, tone: 'ok' as const },
		{ label: humorTekst('sint'), value: 'sint' as const, tone: 'darlig' as const },
		{ label: humorTekst('fornoyd'), value: 'fornoyd' as const, tone: 'bra' as const }
	]);

	const kvalitetsValg = $derived([
		{ label: kvalitetTekst('bra'), value: 'bra' as const, tone: 'bra' as const },
		{ label: kvalitetTekst('ok'), value: 'ok' as const, tone: 'ok' as const },
		{ label: kvalitetTekst('darlig'), value: 'darlig' as const, tone: 'darlig' as const }
	]);

	// Innstillinger for steget (tannhjulet øverst): betenkningstid og slett
	const stegMeny = $derived.by((): MenyValg[] => {
		const valg: MenyValg[] = [
			{
				type: 'valg',
				label: t('betenkningstid'),
				ikon: 'clock',
				value: String(steg.tidsfrist ?? 0),
				options: [
					{ label: t('ingenTid'), value: '0' },
					{ label: t('sekunder', { n: 10 }), value: '10' },
					{ label: t('sekunder', { n: 15 }), value: '15' },
					{ label: t('sekunder', { n: 30 }), value: '30' }
				],
				onvalg: (v) => (steg.tidsfrist = v === '0' ? null : Number(v))
			}
		];
		if (!erForste) valg.push({ type: 'skille' }, { label: t('slettSteg'), ikon: 'trash', onclick: () => onSlettSteg(steg), farlig: true });
		return valg;
	});

	// Innstillinger for ett svar: flytt og slett
	function svarMeny(j: number): MenyValg[] {
		const valg: MenyValg[] = [];
		if (j > 0) valg.push({ label: t('flyttVenstre'), ikon: 'arrow-left', onclick: () => flytt(j, j - 1) });
		if (j < steg.svar.length - 1)
			valg.push({ label: t('flyttHoyre'), ikon: 'arrow-right', onclick: () => flytt(j, j + 1) });
		if (valg.length) valg.push({ type: 'skille' });
		valg.push({ label: t('slettSvar'), ikon: 'trash', onclick: () => onSlettSvar(steg, j), farlig: true });
		return valg;
	}

	function flytt(fra: number, til: number) {
		const [svar] = steg.svar.splice(fra, 1);
		steg.svar.splice(til, 0, svar);
	}

	// ─── Dra med håndtaket ───
	// Mens du drar, bytter svaret plass så snart pekeren er over et annet svar.
	// animate:flip gjør at boksene glir på plass i stedet for å hoppe.
	let drasId = $state<string | null>(null);

	function startDra(e: PointerEvent, svarId: string) {
		if (e.button !== 0) return;
		drasId = svarId;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function dra(e: PointerEvent) {
		if (!drasId) return;
		// Finn svarboksen under pekeren, men bare i dette steget
		const under = document
			.elementsFromPoint(e.clientX, e.clientY)
			.find((el) => (el as HTMLElement).dataset?.stegId === steg.id && (el as HTMLElement).dataset.svarIndeks);
		if (!under) return;
		const til = Number((under as HTMLElement).dataset.svarIndeks);
		const fra = steg.svar.findIndex((s) => s.id === drasId);
		if (til !== fra) flytt(fra, til);
	}

	function slippDra() {
		drasId = null;
	}

	// Tastatur: piltast til venstre eller høyre flytter svaret, og fokus blir på håndtaket
	async function flyttMedTast(e: KeyboardEvent, j: number) {
		const til = e.key === 'ArrowLeft' ? j - 1 : e.key === 'ArrowRight' ? j + 1 : -1;
		if (til < 0 || til >= steg.svar.length) return;
		e.preventDefault();
		const id = steg.svar[j].id;
		flytt(j, til);
		await tick();
		document.querySelector<HTMLElement>(`#svar-${id} .handtak`)?.focus();
	}

	// Følger «redusert bevegelse»: da hopper boksene på plass uten å gli
	const rolig = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	const hvorforTekst = { bra: 'hvorforBra', ok: 'hvorforOk', darlig: 'hvorforDarlig' } as const;

	// ─── Det som mangler (vises etter at du har prøvd å publisere) ───
	const har = (kode: Funn['kode']) => feil.some((f) => f.kode === kode);
	const svarMangler = (svarId: string, kode: 'svarUtenTekst' | 'svarUtenTilbakemelding') =>
		feil.some((f) => f.kode === kode && 'svarId' in f && f.svarId === svarId);

	function leggTilSvar() {
		steg.svar.push(nyttSvar());
	}

</script>

<Card id="steg-{steg.id}" {selected} onfocusin={onvelg} onclick={onvelg} oninput={vedEndring}>
	<header class="topp">
		<span class="nummer">{t('steg', { n: nummer })}</span>
		<span class="hjorne">
			<!-- «Lagret» der du skriver: du ser at endringen er tatt vare på uten å se opp i hjørnet.
			     Står til du endrer et annet kort, så den ikke forsvinner før du har rukket å se den.
			     Leses ikke opp her, fordi statusen øverst allerede gjør det. -->
			{#if lagreStatus && sistFelt === 'steg'}
				<SaveStatus state={lagreStatus} savedLabel={t('lagret')} savingLabel={t('lagrer')} annonser={false} />
			{/if}
			{#if steg.tidsfrist}
				<span class="tid"><Icon name="clock" size="s" />{t('sekunder', { n: steg.tidsfrist })}</span>
			{/if}
			<Menu label={t('valgForSteg', { n: nummer })} items={stegMeny} />
		</span>
	</header>

	{#if har('ikkeKoblet')}
		<p class="feil-tekst"><Icon name="alert-circle" size="s" />{t('feil_ikkeKoblet')}</p>
	{/if}

	<SegmentedControl variant="tag" label={t('hvordanHar', { navn: navnISetning })} options={humorValg} bind:value={steg.humor} />

	<TextField
		label={t('sier', { navn })}
		bind:value={steg.kundeSier}
		multiline
		placeholder={t('sierPlaceholder', { navn: navnISetning })}
		error={har('tomtSteg') ? t('feil_tomtSteg', { navn: navnISetning }) : undefined}
	/>

	<section class="svar-del" aria-label={t('svarIStegAria', { n: nummer })}>
		<h3 class="del-tittel">{t('ansatteKanSvare')}</h3>

		{#if har('ingenSvarStart')}
			<p class="feil-tekst"><Icon name="alert-circle" size="s" />{t('feil_ingenSvarStart')}</p>
		{/if}
		{#if har('ingenBra')}
			<p class="feil-tekst"><Icon name="alert-circle" size="s" />{t('feil_ingenBra')}</p>
		{/if}

		{#if steg.svar.length === 0}
			<p class="tom">{t('ingenSvar')}</p>
		{/if}

		<!-- Svarene står ved siden av hverandre, så du ser alle valgene på én gang -->
		<div class="svar-rad">
		{#each steg.svar as svar, j (svar.id)}
			<div
				class="svar"
				class:dras={drasId === svar.id}
				id="svar-{svar.id}"
				data-steg-id={steg.id}
				data-svar-indeks={j}
				animate:flip={{ duration: rolig ? 0 : 200 }}
			>
				<div class="svar-topp">
					<span class="svar-tittel">
						<!-- Håndtaket: dra for å flytte svaret. Piltastene gjør det samme. -->
						<button
							class="handtak"
							aria-label={t('draSvar', { n: j + 1 })}
							title={t('draSvar', { n: j + 1 })}
							onpointerdown={(e) => startDra(e, svar.id)}
							onpointermove={dra}
							onpointerup={slippDra}
							onpointercancel={slippDra}
							onkeydown={(e) => flyttMedTast(e, j)}
						>
							<Icon name="grip" />
						</button>
						<span class="svar-nummer">{t('svarN', { n: j + 1 })}</span>
					</span>
					<span class="svar-hjorne">
						<!-- «Lagret» i svaret du skrev i -->
						{#if lagreStatus && sistFelt === svar.id}
							<SaveStatus state={lagreStatus} savedLabel={t('lagret')} savingLabel={t('lagrer')} annonser={false} />
						{/if}
						<!-- Tannhjul med innstillinger for svaret: flytt og slett -->
						<Menu label={t('valgForSvar', { n: j + 1, m: nummer })} items={svarMeny(j)} />
					</span>
				</div>

				<TextField
					label={t('svaret')}
					hideLabel
					bind:value={steg.svar[j].tekst}
					multiline
					rows={1}
					placeholder={t('svaretPlaceholder')}
					error={svarMangler(svar.id, 'svarUtenTekst') ? t('feil_svarUtenTekst') : undefined}
				/>

				<SegmentedControl variant="tag" label={t('hvorGodt')} options={kvalitetsValg} bind:value={steg.svar[j].kvalitet} />

				<TextField
					label={t('tilbakemelding')}
					bind:value={steg.svar[j].tilbakemelding}
					multiline
					rows={1}
					placeholder={t(hvorforTekst[svar.kvalitet])}
					error={svarMangler(svar.id, 'svarUtenTilbakemelding')
						? t('feil_svarUtenTilbakemelding')
						: undefined}
				/>

				<!-- Hva skjer etterpå? Enten en kobling til neste steg, eller en knapp for å lage det -->
				<div class="etterpa">
					{#if svar.nesteSteg}
						<span class="etterpa-tekst">{t('etterpaSvarer', { navn: navnISetning, n: nummerFor(svar.nesteSteg) })}</span>
						<Button variant="secondary" size="s" onclick={() => onGaTil(svar.nesteSteg!)}>
							{t('gaTilSteg', { n: nummerFor(svar.nesteSteg) })}
						</Button>
					{:else}
						<span class="etterpa-tekst">{t('slutterHer')}</span>
						<Button variant="secondary" size="s" onclick={() => onLeggTilReaksjon(svar)}>
							{t('hvaSierEtterpa', { navn: navnISetning })}
						</Button>
					{/if}
				</div>
			</div>
		{/each}

			<!-- Tom plass for neste svar: stiplet, så du ser at her kan det komme et til -->
			<button class="legg-til" onclick={leggTilSvar}>{t('leggTilSvar')}</button>
		</div>
	</section>
</Card>

<style>
	/* Melding om noe som mangler i hele steget (ikke ett felt): NB-ikon og tekst, som feltfeilene */
	.feil-tekst {
		display: flex;
		align-items: flex-start;
		gap: var(--space-xs);
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-danger);
	}
	/* Ikonet midt på første linje: (linjehøyden – ikonet) / 2 ned.
	   1lh = høyden på én tekstlinje. Går feilen over to linjer, står ikonet ved den første. */
	.feil-tekst :global(.ikon) {
		margin-top: calc((1lh - var(--icon-size-s)) / 2);
	}

	.topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.nummer {
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-subtle);
	}

	.hjorne {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}
	.tid {
		display: inline-flex;
		align-items: center;
		gap: var(--dimension-3);
		font-size: var(--font-size-caption);
		color: var(--color-text-muted);
	}

	.svar-del {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		/* Luft i stedet for strek: delen skilles fra det over med avstand, ikke en linje */
		padding-top: var(--space-s);
	}

	.del-tittel {
		margin: 0;
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
	}

	.tom {
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	/* Hvert svar i sin egen boks, så det er tydelig hva som hører sammen */
	.svar {
		display: flex;
		flex-direction: column;
		gap: var(--space-m); /* luft mellom spørsmålene, så hvert felt står med sin egen etikett */
		padding: var(--space-m);
		/* Bare bakgrunnsfarge, ingen kant: færre bokser i bokser.
		   Kanten er gjennomsiktig, så den kommer fram i høy kontrast (se under). */
		background: var(--color-surface-muted);
		border: var(--border-width-thin) solid transparent;
		border-radius: var(--radius-m);
	}

	/* Rutenett: like brede kolonner. Blir det trangt, går svarene over på en ny rad. */
	.svar-rad {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--dimension-240), 1fr));
		gap: var(--space-s);
		align-items: stretch;
	}

	.legg-til {
		min-height: var(--dimension-120);
		font: inherit;
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		color: var(--color-text-muted);
		background: transparent;
		border: var(--border-width-thin) dashed var(--color-border-strong);
		border-radius: var(--radius-m);
		cursor: pointer;
		transition: border-color 120ms ease, color 120ms ease, background-color 120ms ease;
	}
	.legg-til:hover {
		color: var(--color-text);
		border-color: var(--color-field-border);
		background: var(--color-surface-muted);
	}

	.svar-topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.svar-hjorne {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}

	.svar-tittel {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}

	.handtak {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--button-height-s);
		height: var(--button-height-s);
		margin-left: calc(var(--space-xs) * -1);
		padding: 0;
		/* Dempet til du holder over eller går til det med tastatur, men alltid synlig (minst 3 : 1) */
		color: var(--color-text-subtle);
		background: transparent;
		border: 0;
		border-radius: var(--radius-control);
		cursor: grab;
		touch-action: none; /* fingeren drar boksen, ikke hele siden */
		transition: color 120ms ease, background-color 120ms ease;
	}
	.handtak:hover,
	.handtak:focus-visible {
		color: var(--color-text);
		background: var(--color-hover-wash);
	}
	.dras .handtak {
		cursor: grabbing;
	}

	/* Boksen som dras, løftes litt opp */
	.svar.dras {
		position: relative;
		z-index: 1;
		border-color: var(--color-field-border); /* grå som alt annet som er valgt, ikke blått */
		box-shadow: 0 var(--dimension-8) var(--dimension-24) var(--color-backdrop);
	}

	.svar-nummer {
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		color: var(--color-text-muted);
	}

	/* «Etterpå» står alltid nederst i kolonnen, så knappene står på linje */
	.etterpa {
		margin-top: auto;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-s);
		padding-top: var(--space-s);
	}

	.etterpa-tekst {
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	/* Høy kontrast (Windows): bakgrunnsfarger forsvinner, så svarene får en synlig kant */
	@media (forced-colors: active) {
		.svar {
			border-color: CanvasText;
		}
	}
</style>
