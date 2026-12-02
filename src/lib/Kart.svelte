<!--
	Kartet: hele samtalen som et tre, ovenfra og ned, slik forfatteren tenker om forgreiningen.
	Forskjellen: kvaliteten står med ord, humøret vises, og teksten kan leses.
	- Klikk på teksten i et kort for å endre den rett i kartet. Du ser treet mens du skriver.
	- «Åpne i skjema» i ⋯-menyen åpner kortet i skjemaet, for det som ikke står på kortet (som tilbakemeldingen).
	- ⋯ på hvert kort: endre, betenkningstid, flytt, slett.
	- «+ Nytt svar» på slutten av hver rad med svar.
	- Zoom med knappene eller Ctrl/Cmd + rullehjul. Dra i bakgrunnen for å flytte kartet.
	Kartet plasserer kortene selv, så det alltid er ryddig.
-->
<script lang="ts">
	import type { Scenario, Steg, Svar } from '#lib/types.ts';
	import { nyttSvar } from '#lib/scenario.ts';
	import { t, humorTekst, kvalitetTekst } from '#lib/i18n.svelte.ts';
	import Menu, { type MenyValg } from '#lib/ui/Menu.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { tick, onMount } from 'svelte';

	type Props = {
		scenario: Scenario;
		valgtId: string | null;
		onApne: (stegId: string, svarId?: string) => void;
		onSlettSteg: (steg: Steg) => void;
		onSlettSvar: (steg: Steg, indeks: number) => void;
	};
	let { scenario = $bindable(), valgtId, onApne, onSlettSteg, onSlettSvar }: Props = $props();

	// ─── Treet regnes ut fra dataene ───
	// Et steg vises bare én gang: fører to svar til samme steg, viser det andre «→ Steg 3».
	type Gren = { svar: Svar; indeks: number; barn: Node | null; lenke: number | null };
	type Node = { steg: Steg; nummer: number; grener: Gren[] };

	const nummerFor = (id: string) => scenario.steg.findIndex((s) => s.id === id) + 1;

	function byggTre(id: string, sett: Set<string>): Node | null {
		const steg = scenario.steg.find((s) => s.id === id);
		if (!steg) return null;
		sett.add(id);
		const grener = steg.svar.map((svar, indeks): Gren => {
			if (!svar.nesteSteg) return { svar, indeks, barn: null, lenke: null };
			if (sett.has(svar.nesteSteg)) return { svar, indeks, barn: null, lenke: nummerFor(svar.nesteSteg) };
			return { svar, indeks, barn: byggTre(svar.nesteSteg, sett), lenke: null };
		});
		return { steg, nummer: nummerFor(id), grener };
	}

	const resultat = $derived.by(() => {
		const sett = new Set<string>();
		const rot = byggTre(scenario.forsteSteg, sett);
		const lose = scenario.steg.filter((s) => !sett.has(s.id));
		return { rot, lose };
	});

	const navn = $derived(scenario.kundeNavn.trim() || t('kunden'));

	// ─── Handlinger fra menyene ───
	// Sletting og angre ligger på siden, så de virker likt i skjemaet og i kartet.
	function leggTilSvar(steg: Steg) {
		const svar = nyttSvar();
		steg.svar.push(svar);
		onApne(steg.id, svar.id);
	}

	function flyttSvar(steg: Steg, fra: number, til: number) {
		const [svar] = steg.svar.splice(fra, 1);
		steg.svar.splice(til, 0, svar);
	}

	// ─── Endre teksten rett i kartet ───
	// redigerer = id-en til kortet som er åpent for skriving (et steg eller et svar), eller null.
	// Som å dobbeltklikke på en tekst i Figma: du skriver der den står, og ser resten mens du skriver.
	let redigerer = $state<string | null>(null);

	async function startRedigering(id: string) {
		redigerer = id;
		await tick(); // vent til tekstfeltet finnes
		const felt = document.getElementById(`kart-felt-${id}`) as HTMLTextAreaElement | null;
		felt?.focus();
		felt?.select();
	}

	async function ferdig(id: string) {
		if (redigerer !== id) return;
		redigerer = null;
		await tick();
		// Fokus tilbake til kortet, så tastaturbrukere står der de var
		document.getElementById(`kart-knapp-${id}`)?.focus();
	}

	// Enter lagrer (Shift + Enter gir ny linje). Esc lagrer også: teksten er allerede oppdatert mens du skrev.
	function vedTast(e: KeyboardEvent, id: string) {
		if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') {
			e.preventDefault();
			e.stopPropagation(); // Esc skal ikke lukke noe annet
			ferdig(id);
		}
	}

	function kundeMeny(steg: Steg): MenyValg[] {
		const valg: MenyValg[] = [
			{ label: t('endreTekst'), ikon: 'pencil', onclick: () => startRedigering(steg.id) },
			{ label: t('apneISkjema'), ikon: 'arrow-right', onclick: () => onApne(steg.id) },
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
			},
			{ label: t('leggTilSvarMeny'), ikon: 'plus', onclick: () => leggTilSvar(steg) }
		];
		// Det første steget kan ikke slettes: samtalen må starte et sted
		if (steg.id !== scenario.forsteSteg) {
			valg.push({ type: 'skille' }, { label: t('slettSteg'), ikon: 'trash', onclick: () => onSlettSteg(steg), farlig: true });
		}
		return valg;
	}

	function svarMeny(steg: Steg, indeks: number): MenyValg[] {
		const valg: MenyValg[] = [
			{ label: t('endreTekst'), ikon: 'pencil', onclick: () => startRedigering(steg.svar[indeks].id) },
			// Tilbakemeldingen og «hvor godt er svaret» står ikke på kortet. De endres i skjemaet.
			{ label: t('apneISkjema'), ikon: 'arrow-right', onclick: () => onApne(steg.id, steg.svar[indeks].id) }
		];
		if (indeks > 0)
			valg.push({ label: t('flyttVenstre'), ikon: 'arrow-left', onclick: () => flyttSvar(steg, indeks, indeks - 1) });
		if (indeks < steg.svar.length - 1)
			valg.push({ label: t('flyttHoyre'), ikon: 'arrow-right', onclick: () => flyttSvar(steg, indeks, indeks + 1) });
		valg.push({ type: 'skille' }, { label: t('slettSvar'), ikon: 'trash', onclick: () => onSlettSvar(steg, indeks), farlig: true });
		return valg;
	}

	// ─── Zoom og flytting ───
	// CSS «zoom» endrer størrelsen på innholdet, så rullefeltene følger med.
	let zoom = $state(1);
	let kart: HTMLDivElement;
	let innhold: HTMLDivElement;
	const MIN = 0.4;
	const MAKS = 1.5;
	const begrens = (z: number) => Math.round(Math.min(MAKS, Math.max(MIN, z)) * 10) / 10;

	function tilpass() {
		const naturligBredde = innhold.getBoundingClientRect().width / zoom;
		zoom = begrens(Math.min(1, (kart.clientWidth * 0.95) / naturligBredde));
	}

	// På en smal skjerm (mobil) starter kartet litt mindre (80 %) og midt på, så man ser hele toppen av treet.
	// onMount kjører én gang når kartet er på plass, som «On load» i en Figma-prototype.
	onMount(async () => {
		if (kart.clientWidth >= 600) return;
		zoom = 0.8;
		await tick(); // vent til den nye størrelsen er tegnet
		kart.scrollLeft = (kart.scrollWidth - kart.clientWidth) / 2;
	});

	function vedHjul(e: WheelEvent) {
		if (!(e.ctrlKey || e.metaKey)) return; // vanlig rulling får være i fred
		e.preventDefault();
		zoom = begrens(zoom - Math.sign(e.deltaY) * 0.1);
	}

	// Dra i bakgrunnen (ikke på et kort) for å flytte kartet
	let drar = $state(false);
	let start = { x: 0, y: 0, venstre: 0, topp: 0 };

	function vedNed(e: PointerEvent) {
		if (e.button !== 0 || (e.target as Element).closest('button, [popover]')) return;
		drar = true;
		start = { x: e.clientX, y: e.clientY, venstre: kart.scrollLeft, topp: kart.scrollTop };
		kart.setPointerCapture(e.pointerId);
	}
	function vedFlytt(e: PointerEvent) {
		if (!drar) return;
		kart.scrollLeft = start.venstre - (e.clientX - start.x);
		kart.scrollTop = start.topp - (e.clientY - start.y);
	}
	function vedOpp(e: PointerEvent) {
		drar = false;
		if (kart.hasPointerCapture(e.pointerId)) kart.releasePointerCapture(e.pointerId);
	}
</script>

<!-- ─── Malene for kortene. Snippet = en liten mal vi kan bruke om igjen, også inni seg selv. ─── -->

{#snippet kundeKort(node: Node)}
	<!-- Grått og stiplet til kunden sier noe. Humøret vises først når det finnes tekst. -->
	<div
		class="node kunde humor-{node.steg.humor}"
		class:valgt={valgtId === node.steg.id}
		class:tom={!node.steg.kundeSier.trim()}
	>
		<div class="node-topp">
			<span>{t('steg', { n: node.nummer })}</span>
			<span class="node-hjorne">
				{#if node.steg.tidsfrist}
					<span class="tid"><Icon name="clock" size="s" />{t('sekunder', { n: node.steg.tidsfrist })}</span>
				{/if}
				<Menu label={t('valgForSteg', { n: node.nummer })} items={kundeMeny(node.steg)} />
			</span>
		</div>
		{#if redigerer === node.steg.id}
			<!-- Skriver: et tekstfelt der teksten sto. Endringen vises i forhåndsvisningen med en gang. -->
			<span class="humor">{navn} · {humorTekst(node.steg.humor).toLowerCase()}</span>
			<textarea
				id="kart-felt-{node.steg.id}"
				class="kart-felt"
				aria-label={t('sier', { navn })}
				aria-describedby="kart-hjelp"
				placeholder={t('tomtSteg')}
				bind:value={node.steg.kundeSier}
				onkeydown={(e) => vedTast(e, node.steg.id)}
				onblur={() => ferdig(node.steg.id)}
			></textarea>
		{:else}
			<button id="kart-knapp-{node.steg.id}" class="node-hoved" onclick={() => startRedigering(node.steg.id)}>
				{#if node.steg.kundeSier.trim()}
					<span class="humor">{navn} · {humorTekst(node.steg.humor).toLowerCase()}</span>
					<span class="node-tekst">{node.steg.kundeSier}</span>
				{:else}
					<span class="node-tekst mangler">{t('tomtSteg')}</span>
				{/if}
			</button>
		{/if}
	</div>
{/snippet}

{#snippet svarKort(node: Node, g: Gren)}
	<div class="node svar kvalitet-{g.svar.kvalitet}" class:tom={!g.svar.tekst.trim()}>
		<div class="node-topp">
			<span class="merke">{kvalitetTekst(g.svar.kvalitet)}</span>
			<Menu label={t('valgForSvar', { n: g.indeks + 1, m: node.nummer })} items={svarMeny(node.steg, g.indeks)} />
		</div>
		{#if redigerer === g.svar.id}
			<textarea
				id="kart-felt-{g.svar.id}"
				class="kart-felt"
				aria-label={t('svaret')}
				aria-describedby="kart-hjelp"
				placeholder={t('tomtSvar')}
				bind:value={g.svar.tekst}
				onkeydown={(e) => vedTast(e, g.svar.id)}
				onblur={() => ferdig(g.svar.id)}
			></textarea>
		{:else}
			<button id="kart-knapp-{g.svar.id}" class="node-hoved" onclick={() => startRedigering(g.svar.id)}>
				<span class="node-tekst" class:mangler={!g.svar.tekst.trim()}>{g.svar.tekst.trim() || t('tomtSvar')}</span>
			</button>
		{/if}
	</div>
{/snippet}

{#snippet tre(node: Node)}
	<div class="gren">
		{@render kundeKort(node)}
		<div class="barn">
			{#each node.grener as g (g.svar.id)}
				<div class="gren">
					{@render svarKort(node, g)}
					<div class="barn">
						{#if g.barn}
							{@render tre(g.barn)}
						{:else if g.lenke}
							<div class="gren">
								<button class="slutt-merke lenke" onclick={() => onApne(g.svar.nesteSteg!)}>
									{t('tilSteg', { n: g.lenke })}
								</button>
							</div>
						{:else}
							<div class="gren"><span class="slutt-merke">{t('slutt')}</span></div>
						{/if}
					</div>
				</div>
			{/each}
			<!-- Tom plass for et nytt svar: stiplet, som i skjemaet -->
			<div class="gren">
				<button class="nytt-svar" onclick={() => leggTilSvar(node.steg)}>{t('nyttSvar')}</button>
			</div>
		</div>
	</div>
{/snippet}

<div class="kart-ramme">
	<div class="verktoy">
		<p class="hjelp">{t('kartHjelp')}</p>
		<!-- Leses opp av skjermlesere når du står i et tekstfelt i kartet -->
		<p id="kart-hjelp" class="visually-hidden">{t('ferdigRedigert')}</p>
		<div class="zoom">
			<Button variant="ghost" size="s" iconOnly aria-label={t('zoomUt')} title={t('zoomUt')} onclick={() => (zoom = begrens(zoom - 0.1))} disabled={zoom <= MIN}>
				<Icon name="minus" />
			</Button>
			<span class="prosent" aria-live="polite">{Math.round(zoom * 100)} %</span>
			<Button variant="ghost" size="s" iconOnly aria-label={t('zoomInn')} title={t('zoomInn')} onclick={() => (zoom = begrens(zoom + 0.1))} disabled={zoom >= MAKS}>
				<Icon name="plus" />
			</Button>
			<Button variant="secondary" size="s" onclick={tilpass}>{t('tilpass')}</Button>
		</div>
	</div>

	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="kart"
		class:drar
		role="region"
		aria-label={t('kartVisning')}
		bind:this={kart}
		onwheel={vedHjul}
		onpointerdown={vedNed}
		onpointermove={vedFlytt}
		onpointerup={vedOpp}
		onpointercancel={vedOpp}
	>
		<div class="innhold" bind:this={innhold} style="zoom: {zoom}">
			<div class="gren">
				<!-- Startkortet: rammen for samtalen. Bredere og med overskrift, så det ikke ser ut som en replikk. -->
				<!-- Grått og stiplet til samtalen har fått et navn. Da fylles kortet inn. -->
				<div
					class="start"
					class:tom={!scenario.tittel.trim()}
					style="--lys: var(--color-humor-{scenario.steg.find((s) => s.id === scenario.forsteSteg)?.humor ?? 'rolig'})"
				>
					<span class="start-merke"><Icon name="flag" size="s" />{t('start')}</span>
					<h3 class="start-tittel">{scenario.tittel.trim() || t('samtaleUtenNavn')}</h3>
					<span class="start-kunde">
						{#if scenario.kundeNavn.trim()}
							<span class="avatar" aria-hidden="true">{navn.charAt(0).toUpperCase()}</span>
							{t('kunde')} <strong>{navn}</strong>
						{:else}
							<span class="mangler">{t('ingenKunde')}</span>
						{/if}
					</span>
					{#if scenario.situasjon.trim()}
						<p class="start-situasjon">{scenario.situasjon}</p>
					{/if}
				</div>
				{#if resultat.rot}<div class="barn">{@render tre(resultat.rot)}</div>{/if}
			</div>
		</div>
	</div>

	{#if resultat.lose.length > 0}
		<div class="lose">
			<p class="hjelp">{t('ikkeKoblet')}</p>
			<div class="lose-rad">
				{#each resultat.lose as steg (steg.id)}
					{@render kundeKort({ steg, nummer: nummerFor(steg.id), grener: [] })}
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.kart-ramme {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}

	.verktoy {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}

	.hjelp {
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	.zoom {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}
	.prosent {
		min-width: var(--dimension-48);
		text-align: center;
		font-size: var(--font-size-small);
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
	}

	/* Kartflaten: kan rulles, og dras i med musen */
	.kart {
		overflow: auto;
		max-height: 75vh;
		padding: var(--space-l);
		background: var(--color-surface-sunken);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
		cursor: grab;
	}
	.kart.drar {
		cursor: grabbing;
		user-select: none;
	}

	.innhold {
		display: flex;
		justify-content: center;
		width: max-content;
		min-width: 100%;
	}

	/* ─── Linjene i treet ─── */
	.gren {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.barn {
		position: relative;
		display: flex;
		justify-content: center;
		gap: var(--space-m);
		padding-top: var(--space-l);
	}
	.barn::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		height: var(--space-l);
		border-left: var(--border-width-thin) solid var(--color-border-strong);
	}

	.barn > .gren {
		padding-top: var(--space-l);
	}
	.barn > .gren::before,
	.barn > .gren::after {
		content: '';
		position: absolute;
		top: 0;
		height: var(--space-l);
		border-top: var(--border-width-thin) solid var(--color-border-strong);
	}
	.barn > .gren::before {
		right: 50%;
		width: 50%;
	}
	.barn > .gren::after {
		left: 50%;
		width: calc(50% + var(--space-m));
		border-left: var(--border-width-thin) solid var(--color-border-strong);
	}
	.barn > .gren:first-child::before {
		border-top: 0;
	}
	.barn > .gren:last-child::after {
		width: 0;
		border-top: 0;
	}
	.barn > .gren:only-child {
		padding-top: 0;
	}
	.barn > .gren:only-child::before,
	.barn > .gren:only-child::after {
		display: none;
	}

	/* ─── Kortene ─── */
	.node {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		width: var(--dimension-240);
		padding: var(--space-s);
		color: var(--color-text);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
		cursor: default;
		transition: border-color 120ms ease;
	}
	.node:has(.node-hoved:hover) {
		border-color: var(--color-field-border);
	}

	.node-topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		min-height: var(--button-height-s);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		color: var(--color-text-subtle);
	}
	.node-hjorne {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}
	.tid {
		display: inline-flex;
		align-items: center;
		gap: var(--dimension-3);
		color: var(--color-text-muted);
	}

	/* Tekstfeltet når du skriver rett i kartet: samme skrift og plass som teksten, så kortet ikke hopper.
	   Vokser med teksten (field-sizing), som tekstfeltene i skjemaet. */
	.kart-felt {
		box-sizing: border-box;
		width: 100%;
		min-height: var(--button-height);
		field-sizing: content;
		resize: none;
		padding: var(--space-xs);
		font: inherit;
		font-size: var(--font-size-small);
		line-height: var(--line-height-body);
		color: var(--color-text);
		background: var(--color-field-surface);
		border: var(--border-width-thin) solid var(--color-field-border);
		border-radius: var(--radius-s);
	}

	/* Hoveddelen av kortet er en knapp: klikk for å skrive rett i kartet */
	.node-hoved {
		/* Minst 40 px høy, så kortet er lett å treffe også når kartet er zoomet ut (WCAG 2.5.8) */
		min-height: var(--button-height); /* 40 px med mus, 44 px med finger */
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		padding: 0;
		text-align: left;
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		border-radius: var(--radius-s);
		cursor: pointer;
	}

	.humor {
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		color: var(--color-text-subtle);
	}

	.node-tekst {
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-size: var(--font-size-small);
		line-height: var(--line-height-snug);
	}

	/* ─── Startkortet ─── */
	.start {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		width: var(--dimension-360);
		padding: var(--space-m);
		background:
			radial-gradient(80% 140% at 0% 0%, var(--lys, var(--color-accent-surface)), transparent 70%),
			var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border-strong);
		border-top: var(--dimension-6) solid var(--color-rolig);
		border-radius: var(--radius-m);
	}
	.start-merke {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted); /* Etikett: grå, ikke blå */
	}
	.start-tittel {
		margin: 0;
		font-size: var(--font-size-h3);
		font-weight: var(--font-weight-button);
		line-height: var(--line-height-heading);
	}
	.start-kunde {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}
	.start-kunde strong {
		color: var(--color-text);
		font-weight: var(--font-weight-button);
	}
	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--dimension-24);
		height: var(--dimension-24);
		border-radius: var(--radius-full);
		background: var(--color-surface-sunken); /* Stegnummer er pynt: grå, ikke blå */
		color: var(--color-text);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
	}
	.start-situasjon {
		margin: var(--space-xs) 0 0;
		padding-top: var(--space-s);
		border-top: var(--border-width-thin) solid var(--color-border);
		font-size: var(--font-size-small);
		font-style: italic;
		line-height: var(--line-height-body);
		color: var(--color-text-muted);
	}

	.kunde {
		border-top-width: var(--dimension-3);
	}
	.humor-rolig { border-top-color: var(--color-rolig); }
	.humor-irritert { border-top-color: var(--color-kvalitet-ok); }
	.humor-sint { border-top-color: var(--color-kvalitet-darlig); }
	.humor-fornoyd { border-top-color: var(--color-kvalitet-bra); }

	.valgt,
	.valgt:has(.node-hoved:hover) {
		/* Valgt: samme uttrykk som det valgte i Skjema/Kart-bryteren. Grått, ikke blått.
		   Blått brukes bare på knapper og ting du kan trykke på. */
		border-color: var(--color-field-border);
		box-shadow: 0 0 0 var(--dimension-3) var(--color-surface-muted);
	}

	.svar {
		border-left-width: var(--dimension-6);
	}
	.kvalitet-bra { background: var(--color-kvalitet-bra-surface); border-left-color: var(--color-kvalitet-bra); }
	.kvalitet-ok { background: var(--color-kvalitet-ok-surface); border-left-color: var(--color-kvalitet-ok); }
	.kvalitet-darlig { background: var(--color-kvalitet-darlig-surface); border-left-color: var(--color-kvalitet-darlig); }
	.svar .merke {
		color: var(--color-text);
	}

	.nytt-svar {
		box-sizing: border-box;
		width: var(--dimension-160);
		min-height: var(--dimension-64);
		font: inherit;
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		color: var(--color-text-muted);
		background: transparent;
		border: var(--border-width-thin) dashed var(--color-border-strong);
		border-radius: var(--radius-m);
		cursor: pointer;
	}
	.nytt-svar:hover {
		color: var(--color-text);
		border-color: var(--color-field-border);
		background: var(--color-surface);
	}

	.slutt-merke {
		padding: var(--space-xs) var(--space-s);
		font: inherit;
		font-size: var(--font-size-caption);
		color: var(--color-text-muted);
		background: var(--color-surface);
		border: var(--border-width-thin) dashed var(--color-border-strong);
		border-radius: var(--radius-full);
	}
	.lenke {
		cursor: pointer;
		color: var(--color-link);
	}

	.lose-rad {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-s);
	}

	/* ─── Tomme kort: grå og stiplet, som en ramme som venter på innhold ─── */
	.mangler {
		font-style: italic;
		color: var(--color-placeholder, var(--color-text-subtle));
	}
	.node.tom,
	.start.tom {
		background: transparent;
		border: var(--border-width-thin) dashed var(--color-border-strong);
		box-shadow: none;
	}
	.node.tom .node-topp,
	.start.tom .start-merke,
	.start.tom .start-tittel {
		color: var(--color-text-subtle);
	}
	.start.tom .start-tittel {
		font-style: italic;
	}
	/* Et tomt kort som er valgt, skal fortsatt vise at det er valgt */
	.node.tom.valgt {
		border-color: var(--color-field-border);
		box-shadow: 0 0 0 var(--dimension-3) var(--color-surface-muted);
	}

	@media (forced-colors: active) {
		.valgt {
			outline: var(--dimension-3) solid Highlight;
		}
	}
</style>
