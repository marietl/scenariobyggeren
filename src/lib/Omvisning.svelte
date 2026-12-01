<!--
	Omvisning: en liten boble med pil som viser hoveddelene i verktøyet, ett steg om gangen.
	Brukes i porteføljen, der adressen har ?omvisning=1. Vises bare med tre kolonner (PC og iPad liggende).
	Den flytter seg ikke av seg selv: du trykker «Neste». Da rekker alle å lese, og ingenting beveger seg mens du leser.
	Boblen flyttes med transform, som skjermkortet tar seg av, og hopper rett dit med redusert bevegelse.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Button from '#lib/ui/Button.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import { t, type Nokkel } from '#lib/i18n.svelte.ts';

	let { onLukk }: { onLukk: () => void } = $props();

	// Hva pila peker på (en CSS-velger) og hva boblen sier
	const steg: { mal: string; tekst: Nokkel }[] = [
		{ mal: '.samtale-liste .tittel', tekst: 'omvisning1' },
		{ mal: '.topp-høyre > :last-child', tekst: 'omvisning2' },
		{ mal: '.kort-stabel textarea', tekst: 'omvisning3' },
		{ mal: '.seksjon-topp .segmented__option:last-child', tekst: 'omvisning4' },
		{ mal: '.forhandsvisning .verktoy .segmented', tekst: 'omvisning5' }
	];

	let indeks = $state(0);
	let boble = $state<HTMLElement>();
	// Hvor boblen står, hvor pila peker inn, og om boblen står over (true) eller under målet
	let plass = $state({ x: 0, y: 0, pilX: 24, over: false, klar: false });

	const LUFT = 12; // avstand mellom målet og pila

	function plasser() {
		const mal = document.querySelector(steg[indeks].mal);
		if (!mal || !boble) return;
		const r = mal.getBoundingClientRect();
		const b = boble.offsetWidth;
		const h = boble.offsetHeight;
		const midt = r.left + r.width / 2;
		// Midt under målet, men aldri utenfor vinduet
		const x = Math.min(Math.max(8, midt - b / 2), innerWidth - b - 8);
		// Under målet hvis det er plass, ellers over
		const over = r.bottom + LUFT + h > innerHeight - 8;
		const y = over ? r.top - LUFT - h : r.bottom + LUFT;
		plass = { x, y, pilX: Math.min(Math.max(16, midt - x), b - 16), over, klar: true };
	}

	// Mål på nytt når du går til neste steg
	$effect(() => {
		void indeks;
		tick().then(plasser);
	});

	onMount(() => {
		addEventListener('resize', plasser);
		addEventListener('scroll', plasser, true); // true: også når et panel inni siden ruller
		return () => {
			removeEventListener('resize', plasser);
			removeEventListener('scroll', plasser, true);
		};
	});

	function neste() {
		if (indeks < steg.length - 1) indeks++;
		else onLukk();
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onLukk()} />

<!-- Ikke et vindu som stopper deg: du kan bruke verktøyet mens boblen står der -->
<section
	class="omvisning"
	class:over={plass.over}
	class:klar={plass.klar}
	bind:this={boble}
	aria-label={t('omvisning')}
	style="transform: translate({plass.x}px, {plass.y}px); --pil-x: {plass.pilX}px"
>
	<div class="topp">
		<span class="teller">{t('omvisningSteg', { n: indeks + 1, antall: steg.length })}</span>
		<Button variant="ghost" size="s" iconOnly aria-label={t('lukkOmvisning')} onclick={onLukk}>
			<Icon name="x" size="s" />
		</Button>
	</div>
	<!-- aria-live: skjermlesere leser den nye teksten når du trykker «Neste» -->
	<p aria-live="polite">{t(steg[indeks].tekst)}</p>
	<div class="bunn">
		<Button variant="primary" size="s" onclick={neste}>
			{indeks < steg.length - 1 ? t('neste') : t('ferdig')}
		</Button>
	</div>
</section>

<style>
	.omvisning {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 50;
		box-sizing: border-box;
		width: var(--dimension-240);
		padding: var(--space-s) var(--space-m) var(--space-m);
		/* Motsatt farge av temaet (mørk boble i lyst tema, lys i mørkt), så den skiller seg fra verktøyet bak.
		   Fargene inni settes på nytt her, så krysset, teksten og fokusringen passer på den nye flaten. */
		--color-text: var(--color-on-omvisning);
		--color-text-muted: var(--color-on-omvisning);
		--color-focus: var(--color-on-omvisning);
		--color-hover-wash: color-mix(in srgb, var(--color-on-omvisning) 12%, transparent);
		background: var(--color-omvisning-surface);
		color: var(--color-on-omvisning);
		border: var(--border-width-thin) solid var(--color-omvisning-surface);
		border-radius: var(--radius-m);
		box-shadow: 0 var(--dimension-8) var(--dimension-24) var(--color-shadow);
		opacity: 0;
		/* Glir til neste mål. Bare transform og opacity: billig for skjermkortet. */
		transition:
			transform 400ms ease,
			opacity 200ms ease;
	}
	.omvisning.klar {
		opacity: 1;
	}

	/* Pila: en liten firkant vridd 45 grader, som peker mot målet */
	.omvisning::before {
		content: '';
		position: absolute;
		left: calc(var(--pil-x) - var(--dimension-6));
		top: calc(-1 * var(--dimension-6) - var(--border-width-thin));
		width: var(--dimension-12);
		height: var(--dimension-12);
		background: var(--color-omvisning-surface);
		rotate: 45deg;
	}
	/* Boblen står over målet: pila peker ned */
	.omvisning.over::before {
		top: auto;
		bottom: calc(-1 * var(--dimension-6) - var(--border-width-thin));
		rotate: 225deg;
	}

	.topp {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.teller {
		opacity: 0.8; /* litt svakere enn teksten, men fortsatt god kontrast */
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-button);
		letter-spacing: var(--letter-spacing-eyebrow);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	p {
		margin: var(--space-xs) 0 var(--space-s);
		font-size: var(--font-size-small);
		line-height: var(--line-height-body);
		text-wrap: pretty;
	}
	.bunn {
		display: flex;
		justify-content: flex-end;
	}

	@media (prefers-reduced-motion: reduce) {
		.omvisning {
			transition: none;
		}
	}
	/* Høy kontrast i Windows: skyggen vises ikke, kanten gjør jobben */
	@media (forced-colors: active) {
		.omvisning {
			border-color: Highlight;
		}
	}
</style>
