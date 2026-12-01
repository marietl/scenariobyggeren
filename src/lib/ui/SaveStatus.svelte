<!--
	Lagringsstatus. Fra SaveStatus.astro i mitt-designsystem.
	I Astro ble statusen byttet med et eget skript. I Svelte er den bare en prop.
	role="status": skjermlesere leser endringen høyt, uten å avbryte.
	Bruk: <SaveStatus state={lagretStatus} />
-->
<script lang="ts">
	type Props = {
		state: 'saved' | 'saving' | 'error';
		savedLabel?: string;
		savingLabel?: string;
		errorLabel?: string;
		/** false: vises bare for øyet. Brukes når samme status allerede leses opp et annet sted, så den ikke leses to ganger. */
		annonser?: boolean;
	};
	let {
		state,
		savedLabel = 'Lagret',
		savingLabel = 'Lagrer …',
		errorLabel = 'Kunne ikke lagre',
		annonser = true
	}: Props = $props();
</script>

<p class="save save--{state}" role={annonser ? 'status' : undefined}>
	<span class="save__dot" aria-hidden="true"></span>
	{state === 'saved' ? savedLabel : state === 'saving' ? savingLabel : errorLabel}
</p>

<style>
	.save {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		margin: 0;
		font-size: var(--font-size-small);
		color: var(--color-text-muted);
	}
	.save__dot {
		width: var(--dimension-8);
		height: var(--dimension-8);
		border-radius: var(--radius-full);
		background: var(--color-success);
	}
	/* Prikken pulserer svakt mens det lagres (står stille med redusert bevegelse) */
	.save--saving .save__dot {
		background: var(--color-status-progress);
		animation: puls 1s ease-in-out infinite;
	}
	.save--error {
		color: var(--color-danger);
	}
	.save--error .save__dot {
		background: var(--color-danger);
	}
	@keyframes puls {
		50% {
			opacity: 0.3;
		}
	}
</style>
