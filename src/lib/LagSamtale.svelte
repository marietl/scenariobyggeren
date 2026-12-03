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

	async function lagMedKi() {
		if (!beskrivelse.trim()) {
			feil = t('kiMangler');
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
				<!-- Ærlig om at dette er en demo, så ingen tror prototypen snakker med en KI -->
				<p class="demo">{t('kiDemo')}</p>
				<Button type="submit" variant="secondary" size="s" disabled={lager}>
					<Icon name="sparkles" size="s" />
					{lager ? t('lagerSamtale') : t('lagSamtale')}
				</Button>
			</div>
			<!-- Skjermlesere får vite at noe skjer, uten at fokus flyttes -->
			<span class="visuelt-skjult" role="status">{lager ? t('lagerSamtale') : ''}</span>
		</form>
	{:else}
		<!-- En liste der hver rad kan åpnes med pila. Lukket: tittel, kunde og humør.
		     Åpen: situasjonen og en knapp som bruker eksemplet. Bygget på <details>, så den virker
		     med tastatur og skjermleser uten ekstra kode, og åpnes som et trekkspill. -->
		<ul class="bank" aria-label={t('velgEksempel')}>
			{#each kort as k (k.tittel)}
				<li>
					<details class="eksempel">
						<summary>
							<span class="eksempel-tittel">{pa(k.tittel)}</span>
							<span class="eksempel-meta">
								<span class="prikk humor-{k.humor}" aria-hidden="true"></span>
								{k.kunde} · {humorTekst(k.humor).toLowerCase()}
							</span>
							<span class="pil" aria-hidden="true"><Icon name="chevron-down" size="s" /></span>
						</summary>
						<div class="eksempel-innhold">
							<p class="eksempel-situasjon">{pa(k.situasjon)}</p>
							<Button variant="secondary" size="s" onclick={() => onLag(eksempelFor(k.tittel))}>
								{t('brukEksempel')}
							</Button>
						</div>
					</details>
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
	summary {
		display: flex;
		align-items: center;
		gap: var(--space-s);
		/* Hele raden kan trykkes, og den er minst like høy som en knapp (trykkflaten) */
		min-height: max(var(--size-target), var(--trykkflate));
		padding: 0 var(--space-xs);
		cursor: pointer;
		list-style: none; /* fjern nettleserens egen trekant */
		border-radius: var(--radius-s);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover {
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
	/* Pila peker ned når raden er lukket, og opp når den er åpen */
	.pil {
		display: inline-flex;
		color: var(--color-text-muted);
		transition: rotate 200ms ease;
	}
	.eksempel[open] .pil {
		rotate: 180deg;
	}
	.eksempel-innhold {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		padding: 0 var(--space-xs) var(--space-m);
	}
	.eksempel-situasjon {
		flex: 1 1 16rem;
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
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
	}
</style>
