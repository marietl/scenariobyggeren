<!--
	Ikon fra Tabler (samme ikonsett som mitt-designsystem), tegnet med strek.
	Ikonet er alltid pynt (aria-hidden). Knappen rundt må ha et navn, for eksempel aria-label="Slett svar 1".
	Bruk: <Icon name="trash" />  <Icon name="clock" size="s" />
-->
<script lang="ts" module>
	const ikoner = {
		trash: [
			'M4 7l16 0',
			'M10 11l0 6',
			'M14 11l0 6',
			'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12',
			'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3'
		],
		pencil: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
		clock: ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 7v5l3 3'],
		plus: ['M12 5l0 14', 'M5 12l14 0'],
		minus: ['M5 12l14 0'],
		bulb: [
			'M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7',
			'M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3',
			'M9.7 17l4.6 0'
		],
		'arrow-left': ['M5 12l14 0', 'M5 12l6 6', 'M5 12l6 -6'],
		'arrow-right': ['M5 12l14 0', 'M13 18l6 -6', 'M13 6l6 6'],
		copy: [
			'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z',
			'M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1'
		],
		'chevron-down': ['M6 9l6 6l6 -6'],
		// Tabler-ikoner til verktøylinjen på mobil
		list: ['M9 6l11 0', 'M9 12l11 0', 'M9 18l11 0', 'M5 6l0 .01', 'M5 12l0 .01', 'M5 18l0 .01'],
		sitemap: [
			'M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z',
			'M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z',
			'M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2z',
			'M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1',
			'M12 9l0 3'
		],
		'device-mobile': ['M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14z', 'M11 4h2', 'M12 17v.01'],
		check: ['M5 12l5 5l10 -10'],
		refresh: ['M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4', 'M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4'],
		// NB-ikonet: sirkel med utropstegn, brukes ved feilmeldinger
		'alert-circle': ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 8v4', 'M12 16h.01'],
		// Temaknappen: sol i lyst tema, måne i mørkt. Ikonet viser temaet du står i.
		sun: [
			'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
			'M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7'
		],
		moon: ['M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z'],
		filter: [
			'M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
			'M4 6l8 0',
			'M16 6l4 0',
			'M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
			'M4 12l2 0',
			'M10 12l10 0',
			'M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
			'M4 18l11 0',
			'M19 18l1 0'
		],
		star: [
			'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z'
		],
		sparkles: [
			'M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z',
			'M16 6a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2z',
			'M9 18a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z'
		],
		flag: ['M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9z', 'M5 21v-7'],
		sidebar: [
			'M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12',
			'M9 4l0 16'
		],
		grip: [
			'M8 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M8 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M14 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
		],
		settings: [
			'M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
			'M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'
		]
	} as const;
	export type IkonNavn = keyof typeof ikoner;
	// Alle navnene, så stilguiden kan vise hele ikonsettet
	export const alleIkoner = Object.keys(ikoner) as IkonNavn[];
</script>

<script lang="ts">
	// fylt: ikonet fylles med farge, for eksempel en valgt stjerne
	let { name, size = 'm', fylt = false }: { name: IkonNavn; size?: 's' | 'm'; fylt?: boolean } = $props();
</script>

<svg class="ikon ikon--{size}" class:ikon--fylt={fylt} viewBox="0 0 24 24" aria-hidden="true">
	{#each ikoner[name] as d, i (i)}
		<path {d} />
	{/each}
</svg>

<style>
	.ikon {
		flex-shrink: 0;
		fill: none;
		stroke: currentColor;
		stroke-width: var(--icon-stroke);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.ikon--fylt {
		fill: currentColor;
	}
	.ikon--s {
		width: var(--icon-size-s);
		height: var(--icon-size-s);
	}
	.ikon--m {
		width: var(--icon-size-m);
		height: var(--icon-size-m);
	}
</style>
