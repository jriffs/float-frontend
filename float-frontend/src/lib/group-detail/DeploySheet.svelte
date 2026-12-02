<script lang="ts">
	import Droplet from '@lucide/svelte/icons/droplet';
	import Check from '@lucide/svelte/icons/check';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import type { PoolView } from './pool.ts';

	interface Props {
		open: boolean;
		view: PoolView;
		busy?: boolean;
		error?: string | null;
		onclose: () => void;
		/** Run deploy. Resolve only on success; throw on failure. */
		onconfirm: () => void | Promise<void>;
	}

	let { open, view, busy = false, error = null, onclose, onconfirm }: Props = $props();

	async function submit() {
		if (busy || view.totalValue <= 0) return;
		await onconfirm();
	}
</script>

<BottomSheet {open} label="Deploy to Kamino" {onclose}>
	<div class="flex items-center gap-3.5">
		<span
			class="grid size-[52px] shrink-0 place-items-center rounded-[18px] grad-yield text-white"
		>
			<Droplet size={20} strokeWidth={2.2} aria-hidden="true" />
		</span>
		<div class="min-w-0">
			<h2 class="font-display text-[24px] font-semibold leading-tight">Deploy to Kamino</h2>
			<p class="mt-0.5 text-[13px] font-semibold text-mute">
				Put the pool's idle money to work
			</p>
		</div>
	</div>

	{#if error}
		<p class="mt-3 rounded-[16px] bg-coral/15 px-3.5 py-2.5 text-[12px] font-semibold text-coral">
			{error}
		</p>
	{/if}

	<div class="mt-4 text-center">
		<p class="font-display text-[44px] font-semibold leading-none tabular-nums">
			{formatUsdc(view.totalValue, { signed: false })}
		</p>
		<p class="mt-1 text-[12px] font-bold text-mute">USDC · all idle funds</p>
	</div>

	<div class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4">
		{#each [
			'All idle USDC moves from the pool into Kamino.',
			'Deposits pause until you recall the funds.',
			'You can recall everything whenever you like.'
		] as line}
			<div class="flex items-start gap-2.5">
				<span class="mt-0.5 shrink-0 text-primary">
					<Check size={16} strokeWidth={2.6} aria-hidden="true" />
				</span>
				<span class="text-[13px] font-semibold leading-snug text-ink">{line}</span>
			</div>
		{/each}
	</div>

	<div
		class="mt-3 flex items-start gap-2.5 rounded-[20px] bg-raised px-3.5 py-3 text-[12px] font-semibold leading-snug text-mute"
	>
		<CircleAlert size={14} class="mt-0.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
		<span>
			Lending on Kamino carries risk, and yield can be zero or dip. This is Devnet test money.
		</span>
	</div>

	<div class="mt-4">
		<Button loading={busy} disabled={view.totalValue <= 0} onclick={() => void submit()}>
			Deploy {formatUsdc(view.totalValue, { signed: false })}
		</Button>
	</div>
	<button
		type="button"
		class="mt-1 flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
		onclick={onclose}
	>
		Cancel
	</button>
	<p class="mt-2 text-center text-[12px] font-semibold text-mute">
		Your wallet will ask you to approve.
	</p>
</BottomSheet>