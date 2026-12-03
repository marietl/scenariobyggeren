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
	import { t, sprak } from '#lib/i18n.svelte.ts';
	import { eksempelTitler, eksempelFor, finnEksempel } from '#lib/scenario.ts';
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
	const titler = eksempelTitler();
	let valgtTittel = $state(titler[0]);
	// Titlene vises på språket du har valgt, men eksemplet hentes med den norske tittelen
	const bankValg = $derived(titler.map((tittel) => ({ label: oversettTekst(tittel, sprak.kode), value: tittel })));
</script>

<section class="lag-samtale" aria-labelledby="lag-samtale-tittel">
	<p id="lag-samtale-tittel" class="intro">{t('usikker')}</p>

	<SegmentedControl
		label={t('lagMaate')}
		hideLabel
		bind:value={maate}
		options={[
			{ label: t('lagMedKi'), value: 'ki' },
			{ label: t('fraBanken'), value: 'bank' }
		]}
	/>

	{#if maate === 'ki'}
		<form
			class="del"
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
			<div class="handling">
				<Button type="submit" variant="secondary" size="s" disabled={lager}>
					<Icon name="sparkles" size="s" />
					{lager ? t('lagerSamtale') : t('lagSamtale')}
				</Button>
				<!-- Skjermlesere får vite at noe skjer, uten at fokus flyttes -->
				<span class="visuelt-skjult" role="status">{lager ? t('lagerSamtale') : ''}</span>
			</div>
			<!-- Ærlig om at dette er en demo, så ingen tror prototypen snakker med en KI -->
			<p class="demo">{t('kiDemo')}</p>
		</form>
	{:else}
		<div class="del">
			<SegmentedControl variant="tag" label={t('velgEksempel')} options={bankValg} bind:value={valgtTittel} />
			<div class="handling">
				<Button variant="secondary" size="s" onclick={() => onLag(eksempelFor(valgtTittel))}>{t('brukEksempel')}</Button>
			</div>
		</div>
	{/if}
</section>

<style>
	.lag-samtale {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-s);
		padding: var(--space-m);
		/* Boksen kan ikke trykkes, bare det som er inni: grå og stiplet, ikke blå */
		background: var(--color-surface-muted);
		border: var(--border-width-thin) dashed var(--color-border-strong);
		border-radius: var(--radius-m);
	}
	.intro {
		margin: 0;
		font-size: var(--font-size-small);
	}
	.del {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		align-self: stretch;
	}
	.handling {
		display: flex;
		align-items: center;
		gap: var(--space-s);
	}
	.demo {
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}
	.visuelt-skjult {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
