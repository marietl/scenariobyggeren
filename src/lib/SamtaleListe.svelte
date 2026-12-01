<!--
	Sidemenyen med alle samtalene, så forfatteren raskt finner og bytter samtale.
	Klikk for å åpne en samtale. Tannhjulet har «Lag kopi» og «Slett».
-->
<script lang="ts">
	import type { Scenario } from '#lib/types.ts';
	import { t, humorTekst } from '#lib/i18n.svelte.ts';
	import type { Humor } from '#lib/types.ts';
	import Menu, { type MenyValg } from '#lib/ui/Menu.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { statusFor, ukeFor } from '#lib/scenario.ts';

	type Props = {
		samtaler: Scenario[];
		aktivId: string;
		onVelg: (id: string) => void;
		onNy: () => void;
		onDupliser: (samtale: Scenario) => void;
		onSlett: (samtale: Scenario) => void;
		onSkjul: () => void;
		onFavoritt: (samtale: Scenario) => void;
		// Mobil: listen fyller skjermen og vises med verktøylinjen. Da trengs ikke skjul-knappen,
		// og filteret står øverst ved tittelen, fordi det gjelder hele listen.
		mobil?: boolean;
	};
	let { samtaler, aktivId, onVelg, onNy, onDupliser, onSlett, onSkjul, onFavoritt, mobil = false }: Props = $props();

	const tittel = (s: Scenario) => s.tittel.trim() || t('utenNavn');

	// ─── Sortering ───
	// Bare visningen sorteres; rekkefølgen i dataene endres ikke.
	let sortering = $state<'dato' | 'humor' | 'bruk'>('dato');

	type Gruppe = { nokkel: string; navn: string; humor?: Humor; favoritt?: boolean; samtaler: Scenario[] };

	const startHumor = (s: Scenario): Humor => s.steg.find((st) => st.id === s.forsteSteg)?.humor ?? 'rolig';

	// Kantfargen til samtaler som ikke er åpne: samme farge som humør-prikken, men svak.
	// Da ser du humøret i hele listen, uten at det konkurrerer med den åpne samtalen.
	const kantFarge: Record<Humor, string> = {
		rolig: 'var(--color-rolig)',
		irritert: 'var(--color-kvalitet-ok)',
		sint: 'var(--color-kvalitet-darlig)',
		fornoyd: 'var(--color-kvalitet-bra)'
	};
	const nyesteForst = (a: Scenario, b: Scenario) => b.opprettet - a.opprettet;

	// Favoritter ligger alltid øverst. Resten sorteres som valgt.
	const favoritter = $derived(samtaler.filter((s) => s.favoritt));
	const andre = $derived(samtaler.filter((s) => !s.favoritt));

	const grupper = $derived([
		...(favoritter.length ? sorter(favoritter).map((g) => ({ ...g, nokkel: 'fav-' + g.nokkel })) : []),
		...sorter(andre)
	]);

	// Favoritter får én overskrift, uansett sortering
	function sorter(liste: Scenario[]): Gruppe[] {
		const g = sortering === 'humor' ? etterHumor(liste) : sortering === 'bruk' ? etterBruk(liste) : etterUke(liste);
		if (liste === favoritter) {
			return [{ nokkel: 'favoritter', navn: t('favoritter'), favoritt: true, samtaler: g.flatMap((x) => x.samtaler) }];
		}
		return g;
	}

	// Mest brukt: én liste, uten overskrift. Tallene er eksempeldata.
	function etterBruk(samtaler: Scenario[]): Gruppe[] {
		const sortert = [...samtaler].sort((a, b) => (b.brukt ?? 0) - (a.brukt ?? 0) || nyesteForst(a, b));
		return [{ nokkel: 'alle', navn: '', samtaler: sortert }];
	}

	// Humør: de vanskeligste kundene først
	function etterHumor(samtaler: Scenario[]): Gruppe[] {
		const rekkefolge: Humor[] = ['sint', 'irritert', 'rolig', 'fornoyd'];
		return rekkefolge
			.map((h) => ({
				nokkel: h,
				navn: humorTekst(h),
				humor: h,
				samtaler: samtaler.filter((s) => startHumor(s) === h).sort(nyesteForst)
			}))
			.filter((g) => g.samtaler.length > 0);
	}

	// Dato: delt i uker, nyeste øverst og eldste nederst
	function etterUke(samtaler: Scenario[]): Gruppe[] {
		const na = ukeFor(Date.now());
		const forrige = ukeFor(Date.now() - 7 * 24 * 60 * 60 * 1000);
		const sortert = [...samtaler].sort((a, b) => b.opprettet - a.opprettet);
		const liste: Gruppe[] = [];
		for (const s of sortert) {
			const { aar, uke } = ukeFor(s.opprettet);
			const nokkel = `${aar}-${uke}`;
			let gruppe = liste.find((g) => g.nokkel === nokkel);
			if (!gruppe) {
				const navn =
					aar === na.aar && uke === na.uke
						? t('denneUken')
						: aar === forrige.aar && uke === forrige.uke
							? t('forrigeUke')
							: aar === na.aar
								? t('ukeN', { n: uke })
								: t('ukeNAar', { n: uke, aar });
				gruppe = { nokkel, navn, samtaler: [] };
				liste.push(gruppe);
			}
			gruppe.samtaler.push(s);
		}
		return liste;
	}

	function meny(s: Scenario): MenyValg[] {
		return [
			{ label: t('dupliser'), ikon: 'copy', onclick: () => onDupliser(s) },
			{ type: 'skille' },
			{ label: t('slettSamtale'), ikon: 'trash', onclick: () => onSlett(s), farlig: true }
		];
	}
</script>

<!-- Filter: sorteringen ligger i en meny. Står på samme linje som den første overskriften. -->
{#snippet filterMeny()}
	<Menu
			label={t('filter')}
			knappTekst={t('filter')}
			ikon="filter"
			items={[
				{
					type: 'valg',
					label: t('sorterEtter'),
					value: sortering,
					liste: true,
					options: [
						{ label: t('sortDato'), value: 'dato' },
						{ label: t('sortHumor'), value: 'humor' },
						{ label: t('sortBruk'), value: 'bruk' }
					],
					onvalg: (v) => (sortering = v as typeof sortering)
				}
			]}
		/>
{/snippet}

<div class="liste" class:mobil>
	<div class="topp">
		<h2 class="tittel">{t('samtaler')}</h2>
		{#if mobil}
			{@render filterMeny()}
		{:else}
		<!-- Skjul menyen. Samme knapp står i den smale stripen når menyen er skjult. -->
		<Button
			variant="ghost"
			size="s"
			iconOnly
			aria-label={t('skjulSamtaler')}
			title={t('skjulSamtaler')}
			aria-expanded="true"
			aria-controls="samtale-liste"
			onclick={onSkjul}
		>
			<Icon name="sidebar" />
		</Button>
		{/if}
	</div>


	{#each grupper as g, gi (g.nokkel)}
	<section class="uke" aria-label={g.navn || t('sortBruk')}>
		{#if g.navn || (gi === 0 && !mobil)}
			<div class="gruppe-topp">
				{#if g.navn}
					<h3 class="uke-navn">
						{#if g.humor}<span class="prikk humor-{g.humor}" aria-hidden="true"></span>{/if}
						{#if g.favoritt}<span class="stjerne-liten"><Icon name="star" size="s" fylt /></span>{/if}
						{g.navn}
					</h3>
				{:else}
					<span></span>
				{/if}
				{#if gi === 0 && !mobil}{@render filterMeny()}{/if}
			</div>
		{/if}
		{#if gi === 0 && sortering === 'bruk'}
			<!-- Ærlig merking: tallene er ikke ekte -->
			<p class="eksempeldata">{t('eksempeldata')}</p>
		{/if}
	<ul>
		{#each g.samtaler as s (s.id)}
			<!-- --lys: kundens humør i starten, samme farge som gløden i «Om samtalen» -->
			<li
				class="rad"
				class:aktiv={s.id === aktivId}
				style="--lys: var(--color-humor-{startHumor(s)}); --kant: {kantFarge[startHumor(s)]}"
			>
				<!-- aria-current forteller skjermlesere hvilken samtale som er åpen -->
				<button class="velg" aria-current={s.id === aktivId ? 'true' : undefined} onclick={() => onVelg(s.id)}>
					<span class="navn" class:uten-navn={!s.tittel.trim()}>{tittel(s)}</span>
					<span class="meta">
						<!-- Publisert, endret etter publisering, eller utkast.
						     Liten prikk og ord, ikke en hel merkelapp: listen blir roligere å skumlese.
						     Ordet står alltid med, så fargen ikke er det eneste som forteller statusen. -->
						<span class="status status-{statusFor(s)}">
							{statusFor(s) === 'publisert' ? t('statusPublisert') : statusFor(s) === 'endret' ? t('statusEndretKort') : t('statusUtkast')}
						</span>
						<span aria-hidden="true">·</span>
						<!-- Laget av noen andre? Da står navnet deres. Ellers kunden. -->
						<span class="meta-tekst">
							{#if sortering === 'bruk'}
								{s.brukt ? t('brukt', { n: s.brukt }) : t('aldriBrukt')}
							{:else}
								{s.forfatter ? t('av', { navn: s.forfatter }) : s.kundeNavn.trim() || t('kunden')} · {t('antallSteg', { n: s.steg.length })}
							{/if}
						</span>
					</span>
				</button>
				<!-- Stjerne: aria-pressed forteller skjermlesere om den er valgt -->
				<button
					class="stjerne"
					class:pa={s.favoritt}
					aria-pressed={!!s.favoritt}
					aria-label={t('merkFavoritt', { navn: tittel(s) })}
					title={t('merkFavoritt', { navn: tittel(s) })}
					onclick={() => onFavoritt(s)}
				>
					<Icon name="star" size="s" fylt={!!s.favoritt} />
				</button>
				<Menu label={t('valgForSamtale', { navn: tittel(s) })} items={meny(s)} />
			</li>
		{/each}
	</ul>
	</section>
	{/each}

	<!-- Mobil: listen er en egen skjerm, og «Ny samtale» er det viktigste du kan gjøre der. Da blir den fylt.
	     På PC er den rolig (secondary), fordi «Publiser» er den viktige knappen på skjermen. -->
	<Button variant={mobil ? 'primary' : 'secondary'} size={mobil ? 'm' : 's'} onclick={onNy}>
		<Icon name="plus" size="s" />
		{t('nySamtale')}
	</Button>
</div>

<style>
	.liste {
		display: flex;
		flex-direction: column;
		gap: var(--space-s);
		height: 100%;
		box-sizing: border-box;
		padding: var(--space-l) var(--space-s);
		overflow-y: auto;
	}

	.topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-left: var(--space-xs);
	}
	/* Mobil: listen er hele skjermen, så den trenger mindre luft øverst og litt mer på sidene */
	.liste.mobil {
		padding: var(--space-m);
	}

	/* Tittelen på hele sidemenyen: større og tydeligere enn gruppeoverskriftene under */
	.tittel {
		margin: 0;
		font-size: var(--font-size-body);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text);
	}

	.uke {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}

	/* Overskriften for gruppen til venstre, filteret til høyre */
	.gruppe-topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		margin-top: var(--space-s);
	}
	.gruppe-topp .uke-navn {
		margin: 0;
	}

	.eksempeldata {
		margin: 0;
		padding: var(--space-xs) var(--space-s);
		font-size: var(--font-size-caption);
		font-style: italic;
		color: var(--color-text-muted);
		background: var(--color-warning-surface);
		border-radius: var(--radius-s);
	}

	/* Stjernen: svak til den er valgt, gul når den er valgt */
	.stjerne {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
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
	.stjerne:hover {
		color: var(--color-text);
		background: var(--color-hover-wash);
	}
	/* Valgt stjerne er gul, men dempet, så den ikke tar oppmerksomheten fra titlene */
	.stjerne.pa,
	.stjerne.pa:hover {
		color: color-mix(in srgb, var(--color-kvalitet-ok) 70%, var(--color-text-muted));
	}
	.stjerne-liten {
		display: inline-flex;
		margin-right: var(--space-xs);
		color: color-mix(in srgb, var(--color-kvalitet-ok) 70%, var(--color-text-muted)); /* samme dempede gul som stjernene */
	}

	.prikk {
		display: inline-block;
		width: var(--dimension-8);
		height: var(--dimension-8);
		margin-right: var(--space-xs);
		border-radius: var(--radius-full);
	}
	.humor-rolig { background: var(--color-rolig); }
	.humor-irritert { background: var(--color-kvalitet-ok); }
	.humor-sint { background: var(--color-kvalitet-darlig); }
	.humor-fornoyd { background: var(--color-kvalitet-bra); }

	.uke-navn {
		display: flex;
		align-items: center;
		margin: var(--space-s) 0 0;
		padding: 0 var(--space-s);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		color: var(--color-text-muted);
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
	}

	.rad {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		padding-right: var(--space-xs);
		border-radius: var(--radius-m);
		/* Svak kant i humørfargen. color-mix blander fargen med gjennomsiktig, så den blir dempet. */
		border: var(--border-width-thin) solid color-mix(in srgb, var(--kant, transparent) 35%, transparent);
		transition: background-color 120ms ease, border-color 120ms ease;
	}
	.rad:hover {
		background: var(--color-surface-muted);
	}
	/* Åpen samtale: egen flate for valgt og en tydeligere kant, med svak glød i humørfargen.
	   Flaten skiller seg fra listen og fra hover i både mørkt og lyst tema. */
	.rad.aktiv {
		background:
			radial-gradient(120% 160% at 0% 0%, var(--lys, var(--color-surface-muted)), transparent 75%),
			var(--color-selected-surface);
		border-color: var(--color-field-border);
		/* Blå strek til venstre: «her er du», som det valgte punktet i en meny */
		box-shadow: inset var(--dimension-3) 0 0 var(--color-accent);
	}

	.velg {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--dimension-2);
		padding: var(--space-s);
		text-align: left;
		font: inherit;
		color: var(--color-text);
		background: none;
		border: 0;
		border-radius: var(--radius-m);
		cursor: pointer;
	}

	.navn {
		font-size: var(--font-size-small);
		font-weight: var(--font-weight-button);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.uten-navn {
		font-style: italic;
		font-weight: var(--font-weight-medium);
		color: var(--color-text-subtle);
	}

	.meta {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		min-width: 0;
		font-size: var(--font-size-caption);
		color: var(--color-text-muted);
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		flex-shrink: 0;
	}
	.status::before {
		content: '';
		width: var(--dimension-6);
		height: var(--dimension-6);
		border-radius: var(--radius-full);
		background: var(--color-text-subtle); /* utkast: grå */
	}
	.status-publisert::before { background: var(--color-kvalitet-bra); }
	.status-endret::before { background: var(--color-kvalitet-ok); }
	/* Høy kontrast: prikken får fargen til teksten, så den ikke forsvinner */
	@media (forced-colors: active) {
		.status::before { background: CanvasText; }
	}
	.meta-tekst {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
