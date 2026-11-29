<!--
	Toppen av arbeidsområdet: hva samtalen handler om.
	Den skal se viktigere ut enn stegene, og ikke som et skjema.
	Vanligvis står den som ferdig tekst (stor tittel, kunden og situasjonen).
	Trykk «Endre» for å få feltene. Er tittelen tom, starter den rett i redigering.
-->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import type { Scenario } from '#lib/types.ts';
	import TextField from '#lib/ui/TextField.svelte';
	import Button from '#lib/ui/Button.svelte';
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import type { Status } from '#lib/scenario.ts';
	import type { KundeFigur } from '#lib/types.ts';
	import { t, humorTekst, sprak } from '#lib/i18n.svelte.ts';

	type Props = {
		scenario: Scenario;
		status: Status; // utkast, publisert eller endret etter publisering
		publisertNa: boolean; // nettopp publisert: vis kort beskjed ved knappen
		onPubliser: () => void;
		feilNavn?: string; // feilmeldinger etter at du prøvde å publisere
		feilKunde?: string;
	};
	let { scenario = $bindable(), status, publisertNa, onPubliser, feilNavn, feilKunde }: Props = $props();

	// Mangler navnet på samtalen eller kunden, åpnes feltene, så du ser hvor du skal skrive
	$effect(() => {
		if (feilNavn || feilKunde) redigerer = true;
	});

	// Status som en kort setning ved knappen, i stedet for et merke. Den sier hva som gjelder nå.
	const statusTekst = $derived(
		status === 'publisert'
			? t('publisertDato', {
					dato: new Date(scenario.publisert!.tid).toLocaleDateString(sprak.kode === 'no' ? 'nb-NO' : 'en-GB', {
						day: 'numeric',
						month: 'long',
						year: 'numeric'
					})
				})
			: status === 'endret'
				? t('harEndringer')
				: t('ikkePublisert') // utkast: en kort tekst, så knappen ikke står alene
	);

	let redigerer = $state(untrack(() => !scenario.tittel.trim()));
	let hode: HTMLElement;

	const navn = $derived(scenario.kundeNavn.trim() || t('kunden'));

	// Valgene for hvem som står i forhåndsvisningen
	// Navnet som følger med figuren. Det er bare et forslag: du kan skrive et annet.
	const navnFor = (f: KundeFigur) => figurValg.find((v) => v.value === f)?.label ?? '';

	// Bytter du figur, får kunden figurens navn, men bare hvis navnet er tomt
	// eller fortsatt er navnet til forrige figur. Et navn du har skrevet selv, blir stående.
	function velgFigur(ny: KundeFigur) {
		const gammeltNavn = navnFor(scenario.kundeFigur ?? 'mann');
		scenario.kundeFigur = ny;
		if (!scenario.kundeNavn.trim() || scenario.kundeNavn === gammeltNavn) scenario.kundeNavn = navnFor(ny);
	}

	const figurValg = $derived<{ label: string; value: KundeFigur }[]>([
		{ label: t('figurMann'), value: 'mann' },
		{ label: t('figurKvinne'), value: 'kvinne' },
		{ label: t('figurKort'), value: 'kort' },
		{ label: t('figurKroller'), value: 'kroller' },
		{ label: t('figurLangt'), value: 'langt' }
	]);
	const forbokstav = $derived(navn.charAt(0).toUpperCase());

	// Kundens humør i starten av samtalen. Gløden øverst får samme farge, og ordet står ved navnet.
	const startHumor = $derived(scenario.steg.find((s) => s.id === scenario.forsteSteg)?.humor ?? 'rolig');

	async function startRedigering() {
		redigerer = true;
		await tick();
		hode.querySelector('input')?.focus(); // Markøren rett i tittelfeltet
	}

	async function ferdig() {
		redigerer = false;
		await tick();
		hode.querySelector<HTMLButtonElement>('.endre-knapp button')?.focus(); // Fokus tilbake dit du var
	}
</script>

<section class="hode" bind:this={hode} aria-label={t('omSamtalen')} style="--lys: var(--color-humor-{startHumor})">
	<div class="topp">
		<span class="eyebrow">{t('omSamtalen')}</span>
		<span class="endre-knapp">
			{#if redigerer}
				<!-- Alt lagres mens du skriver. Knappen lukker bare feltene, derfor «Ferdig» og ikke «Lagre». -->
				<span class="auto">{t('lagresAutomatisk')}</span>
				<Button variant="secondary" size="s" onclick={ferdig}>{t('ferdig')}</Button>
			{:else}
				<Button variant="ghost" size="s" onclick={startRedigering}>
					<!-- Blyant-ikon (Tabler «pencil», samme ikonsett som mitt-designsystem) -->
					<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" />
						<path d="M13.5 6.5l4 4" />
					</svg>
					{t('endre')}
				</Button>
			{/if}
		</span>
	</div>

	{#if redigerer}
		<div class="felt">
			<TextField label={t('navnPaSamtalen')} size="l" bind:value={scenario.tittel} placeholder={t('navnPlaceholder')} error={feilNavn} />
			<!-- Velg kunde først. Navnet fylles inn, og du kan endre det etterpå.
			     Eldre samtaler har ikke valget lagret. Da vises Jonas, som før. -->
			<SegmentedControl
				variant="tag"
				label={t('kundeFigur')}
				options={figurValg}
				bind:value={() => scenario.kundeFigur ?? 'mann', velgFigur}
			/>
			<TextField label={t('kundensNavn')} bind:value={scenario.kundeNavn} placeholder={t('kundePlaceholder')} error={feilKunde} />
			<TextField
				label={t('situasjonen')}
				bind:value={scenario.situasjon}
				multiline
				hint={t('situasjonHint')}
				placeholder={t('situasjonPlaceholder')}
			/>
		</div>
	{:else}
		<h1 id="hode-tittel" class="tittel">{scenario.tittel || t('samtaleUtenNavn')}</h1>
		<div class="kunde">
			<span class="avatar" aria-hidden="true">{forbokstav}</span>
			<span>{t('kunde')} <strong>{navn}</strong> · {t('starter', { humor: humorTekst(startHumor).toLowerCase() })}</span>
		</div>
		{#if scenario.situasjon.trim()}
			<p class="situasjon">{scenario.situasjon}</p>
		{:else}
			<p class="situasjon tom">{t('ingenSituasjon')}</p>
		{/if}
	{/if}

	<!-- Publisering: status, og knappen når det er noe å publisere.
	     Beskjeden står ved knappen, der du trykket (role="status" leses opp uten å avbryte). -->
	<!-- Status til venstre som tekst, knappen til høyre: den viktigste handlingen står sist, der øyet ender. -->
	<div class="publiser-rad">
		<span class="publiser-status" role="status">
			{publisertNa && status === 'publisert' ? t('publisertMelding') : statusTekst}
		</span>
		{#if status !== 'publisert'}
			<Button variant="primary" size="s" onclick={onPubliser}>
				{status === 'endret' ? t('publiserEndringer') : t('publiser')}
			</Button>
		{/if}
	</div>
</section>

<style>
	/* Egen flate med blå glød, så den skiller seg fra kortene med samtalen */
	.hode {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		/* Like mye luft på alle sider, så innholdet ikke står trangt mot kanten */
		padding: var(--space-xl);
		background:
			radial-gradient(80% 140% at 0% 0%, var(--lys, var(--color-accent-surface)), transparent 70%),
			var(--color-surface);
		border: var(--border-width-thin) solid var(--color-border);
		border-radius: var(--radius-l);
		/* Blå strek til venstre, samme som samtalen som er åpen i listen: dette er samtalen du jobber med */
		box-shadow: inset var(--dimension-3) 0 0 var(--color-accent);
	}

	.publiser-rad {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-s);
		/* Tydelig skille fra innholdet over: mer luft over streken enn mellom linjene i teksten */
		margin-top: var(--space-s);
		padding-top: var(--space-m);
		border-top: var(--border-width-thin) solid var(--color-border);
	}
	.publiser-status {
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}

	.topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.endre-knapp {
		display: flex;
		align-items: center;
		gap: var(--space-s);
	}

	.auto {
		font-size: var(--font-size-small);
		color: var(--color-text-subtle);
	}

	.eyebrow {
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted); /* Etikett, ikke noe å trykke på: grå, ikke blå */
	}

	.ikon {
		width: var(--icon-size-s);
		height: var(--icon-size-s);
		fill: none;
		stroke: currentColor;
		stroke-width: var(--icon-stroke);
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Luften viser hva som hører sammen, som grupper i auto layout:
	   etiketten står for seg, tittel og kunde hører sammen, teksten under har litt mer luft. */
	.tittel {
		margin: var(--space-s) 0 0;
		font-family: var(--font-heading);
		font-size: var(--font-size-h1);
		font-weight: var(--font-weight-button);
		line-height: var(--line-height-heading);
	}

	.kunde {
		margin-top: calc(var(--space-xs) * -1); /* nærmere tittelen: de hører sammen */
		display: flex;
		align-items: center;
		gap: var(--space-s);
		color: var(--color-text-muted);
	}
	.kunde strong {
		color: var(--color-text);
		font-weight: var(--font-weight-button);
	}

	/* Rund «profil» med forbokstaven, som kunden i telefonen */
	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--dimension-32);
		height: var(--dimension-32);
		border-radius: var(--radius-full);
		background: var(--color-surface-sunken); /* Pynt: grå, ikke blå. Den mørkeste flaten, så den synes mot kortet */
		color: var(--color-text);
		font-weight: var(--font-weight-button);
	}

	.situasjon {
		margin: var(--space-s) 0 0;
		max-width: var(--layout-prose);
		font-size: var(--font-size-lead);
		line-height: var(--line-height-normal); /* mer luft mellom linjene, lettere å lese */
		color: var(--color-text-muted);
	}
	.situasjon.tom {
		font-size: var(--font-size-body);
		font-style: italic;
		color: var(--color-text-subtle);
	}

	.felt {
		display: flex;
		flex-direction: column;
		gap: var(--space-m);
		max-width: var(--layout-prose);
	}
</style>
