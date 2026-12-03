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
		<!-- Hvert kort er én knapp: trykk, så brukes eksemplet. Ingen egen «Bruk»-knapp å lete etter. -->
		<ul class="bank" aria-label={t('velgEksempel')}>
			{#each kort as k (k.tittel)}
				<li>
					<button type="button" class="eksempel" onclick={() => onLag(eksempelFor(k.tittel))}>
						<span class="eksempel-tittel">{pa(k.tittel)}</span>
						<span class="eksempel-situasjon">{pa(k.situasjon)}</span>
						<span class="eksempel-meta">
							<span class="prikk humor-{k.humor}" aria-hidden="true"></span>
							{k.kunde} · {humorTekst(k.humor).toLowerCase()}
						</span>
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
	.bank {
		display: grid;
		/* Så mange kolonner som får plass, minst 14rem brede */
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: var(--space-s);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.eksempel {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
		width: 100%;
		height: 100%;
		padding: var(--space-m);
		text-align: left;
		font: inherit;
		color: var(--color-text);
		background: var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-m);
		cursor: pointer;
		transition:
			border-color 150ms ease,
			translate 150ms ease;
	}
	/* Hover: kanten blir tydeligere og kortet løfter seg litt, så du ser at det kan trykkes */
	.eksempel:hover {
		border-color: var(--color-border-strong);
		translate: 0 -2px;
	}
	.eksempel-tittel {
		font-weight: var(--font-weight-medium);
	}
	.eksempel-situasjon {
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
		/* Høyst to linjer, så kortene blir like høye */
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.eksempel-meta {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		margin-top: auto;
		font-size: var(--font-size-small);
		color: var(--color-text-subtle);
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
		.eksempel { transition: none; }
		.eksempel:hover { translate: none; }
	}
</style>
