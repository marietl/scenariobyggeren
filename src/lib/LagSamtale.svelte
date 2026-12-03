<!--
	Start på en tom samtale: lag den med KI, eller hent et ferdig eksempel fra samtalebanken.
	Som en komponent i Figma med to varianter, der bryteren øverst bytter variant.
	«Lag med KI» er en demo: prototypen velger eksemplet som passer best til det du skriver.
	I et ferdig produkt byttes finnEksempel ut med et kall til Claude, og resten av komponenten kan bli som den er.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import TextField from '#lib/ui/TextField.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { t, sprak, humorTekst } from '#lib/i18n.svelte.ts';
	import { eksempelKort, eksempelFor, finnEksempel } from '#lib/scenario.ts';
	import { oversettTekst } from '#lib/eksempelOversettelse.ts';
	import type { Scenario } from '#lib/types.ts';

	// onLag: får den ferdige samtalen. Siden legger den inn der den tomme samtalen står.
	let { onLag }: { onLag: (samtale: Scenario) => void } = $props();

	let maate = $state<'ki' | 'bank'>('ki');

	// ─── Lag med KI ───
	let beskrivelse = $state('');
	let feil = $state('');
	let lager = $state(false);
	let skjema = $state<HTMLFormElement>();

	async function lagMedKi() {
		if (!beskrivelse.trim()) {
			// Som resten av verktøyet: kort feil under feltet, og markøren flyttes dit,
			// så skjermleseren leser feilen (feltet er koblet til den med aria-describedby)
			feil = t('kiMangler');
			skjema?.querySelector('textarea')?.focus();
			return;
		}
		feil = '';
		lager = true;
		// En kort pause, så det føles som at noe lages. Et ekte kall til Claude tar også litt tid.
		await new Promise((ferdig) => setTimeout(ferdig, 900));
		lager = false;
		onLag(finnEksempel(beskrivelse));
	}

	// Feilmeldingen forsvinner så snart du begynner å skrive
	$effect(() => {
		if (beskrivelse.trim()) feil = '';
	});

	// ─── Fra samtalebanken ───
	// Kortene vises på språket du har valgt, men eksemplet hentes med den norske tittelen
	const kort = eksempelKort();
	const pa = (tekst: string) => oversettTekst(tekst, sprak.kode);
</script>

<section class="lag-samtale" aria-labelledby="lag-samtale-tittel">
	<div class="topp">
		<div>
			<h2 id="lag-samtale-tittel" class="tittel">{t('startSamtale')}</h2>
			<p class="hint">{t('startHint')}</p>
		</div>
		<SegmentedControl
			label={t('lagMaate')}
			hideLabel
			bind:value={maate}
			options={[
				{ label: t('lagMedKi'), value: 'ki' },
				{ label: t('fraBanken'), value: 'bank' }
			]}
		/>
	</div>

	{#if maate === 'ki'}
		<form
			bind:this={skjema}
			class="ki"
			onsubmit={(e) => {
				e.preventDefault();
				lagMedKi();
			}}
		>
			<TextField
				label={t('hvaHandlerOm')}
				bind:value={beskrivelse}
				multiline
				rows={2}
				placeholder={t('kiPlassholder')}
				error={feil}
			/>
			<div class="ki-bunn">
				<!-- Blå knapp: i Scenariobyggeren betyr blått «trykk her». -->
				<!-- Ærlig om at dette er en demo, så ingen tror prototypen snakker med en KI -->
				<p class="demo">{t('kiDemo')}</p>
				<Button type="submit" size="s" disabled={lager}>
					<Icon name="sparkles" size="s" />
					{lager ? t('lagerSamtale') : t('lagSamtale')}
				</Button>
			</div>
			<!-- Skjermlesere får vite at noe skjer, uten at fokus flyttes -->
			<span class="visuelt-skjult" role="status">{lager ? t('lagerSamtale') : ''}</span>
		</form>
	{:else}
		<!-- En liste der hver rad er én knapp: trykk, så brukes eksemplet. Pila viser at raden kan trykkes. -->
		<ul class="bank" aria-label={t('velgEksempel')}>
			{#each kort as k (k.tittel)}
				<li>
					<button type="button" class="eksempel" onclick={() => onLag(eksempelFor(k.tittel))}>
						<span class="eksempel-tittel">{pa(k.tittel)}</span>
						<span class="eksempel-meta">
							<span class="prikk humor-{k.humor}" aria-hidden="true"></span>
							{k.kunde} · {humorTekst(k.humor).toLowerCase()}
						</span>
						<span class="pil" aria-hidden="true"><Icon name="arrow-right" size="s" /></span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.lag-samtale {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		padding: var(--space-l);
		background: var(--color-surface-muted);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
	}
	/* Overskrift til venstre og bryteren til høyre. Bryter under når det er smalt. */
	.topp {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s) var(--space-m);
	}
	.tittel {
		margin: 0;
		font-size: var(--font-size-body);
		font-weight: var(--font-weight-medium);
	}
	.hint {
		margin: var(--space-xs) 0 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	/* ─── Lag med KI ─── */
	.ki {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
	}
	.ki-bunn {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
	}
	.demo {
		flex: 1 1 16rem;
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	/* ─── Fra samtalebanken ─── */
	/* En liste med tynne skillelinjer, som en meny. Kompakt, så boksen ikke vokser. */
	.bank {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: var(--border-width-thin) solid var(--color-border);
	}
	.bank li {
		border-bottom: var(--border-width-thin) solid var(--color-border);
	}
	.eksempel {
		display: flex;
		width: 100%;
		font: inherit;
		color: var(--color-text);
		text-align: left;
		background: none;
		border: none;
		align-items: center;
		gap: var(--space-s);
		/* Hele raden kan trykkes, og den er minst like høy som en knapp (trykkflaten) */
		min-height: max(var(--size-target), var(--trykkflate));
		padding: 0 var(--space-xs);
		cursor: pointer;
		border-radius: var(--radius-s);
	}
	.eksempel:hover {
		background: color-mix(in srgb, var(--color-text) 6%, transparent);
	}
	.eksempel-tittel {
		flex: 1;
		font-weight: var(--font-weight-medium);
	}
	.eksempel-meta {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		font-size: var(--font-size-small);
		color: var(--color-text-subtle);
		white-space: nowrap;
	}
	/* Pila glir litt mot høyre når du holder over raden, som et lite «gå videre» */
	.pil {
		display: inline-flex;
		color: var(--color-text-muted);
		transition: translate 150ms ease;
	}
	.eksempel:hover .pil {
		translate: var(--space-xs) 0;
	}
	/* Humøret som prikk og ord, samme farger som i resten av verktøyet */
	.prikk {
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
		background: var(--color-rolig);
	}
	.prikk.humor-irritert { background: var(--color-kvalitet-ok); }
	.prikk.humor-sint { background: var(--color-kvalitet-darlig); }
	.prikk.humor-fornoyd { background: var(--color-kvalitet-bra); }

	.visuelt-skjult {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	@media (prefers-reduced-motion: reduce) {
		.pil { transition: none; }
		.eksempel:hover .pil { translate: none; }
	}
</style>
