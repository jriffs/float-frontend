<script lang="ts">
	import Droplet from '@lucide/svelte/icons/droplet';
	import Check from '@lucide/svelte/icons/check';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import type { PoolView } from './pool.ts';

	interface Props {
		open: boolean;
		view: PoolView;
		busy?: boolean;
		error?: string | null;
		/** Explorer tx URL after success (optional). */
		txUrl?: string | null;
		onclose: () => void;
		/** Must run deploy and resolve only after success. Reject/throw on failure. */
		onconfirm: () => void | Promise<void>;
	}

	let { open, view, busy = false, error = null, txUrl = null, onclose, onconfirm }: Props =
		$props();

	type Phase = 'form' | 'done';
	let phase = $state<Phase>('form');

	/** Snapshot of amount deployed (shown on success). */
	let doneAmount = $state(0);

	$effect(() => {
		if (!open) {
			phase = 'form';
			doneAmount = 0;
		}
	});

	async function submit() {
		if (busy || view.totalValue <= 0) return;
		const amount = view.totalValue;
		await onconfirm();
		// Only reached if onconfirm resolved (parent must throw on failure).
		doneAmount = amount;
		phase = 'done';
	}

	function formatYield(minor: number): string {
		const n = minor / 1_000_000;
		return n.toLocaleString('en-US', {
			style: 'currency',
			currency: 'USD',
			minimumFractionDigits: 2,
			maximumFractionDigits: 6
		});
	}
</script>

{#if phase === 'form'}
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
{:else}
	<!-- S10DeployOk -->
	<BottomSheet {open} label="Your pool is earning" {onclose}>
		<div class="flex flex-col items-center text-center pt-6">
			<span
				class="grid size-24 place-items-center rounded-[32px] grad-yield text-white animate-bob"
			>
				<Droplet size={46} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<h2
				class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]"
			>
				Your pool is earning
			</h2>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				{formatUsdc(doneAmount, { signed: false })} is now working on Kamino.
			</p>
			<div class="mt-3.5">
				<span
					class="inline-flex h-7 items-center gap-1.5 rounded-full bg-amber/14 px-3 text-[12px] font-extrabold text-amber"
				>
					<span class="fl-pulse size-2 shrink-0 rounded-full bg-amber" aria-hidden="true"
					></span>
					Earning on Kamino
				</span>
			</div>
		</div>

		<div class="mt-6 space-y-3 rounded-[28px] bg-canvas px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Deployed</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(doneAmount, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Yield earned so far</span>
				<span class="font-bold tabular-nums text-amber">
					{formatYield(0)} est.
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Status</span>
				<span class="font-bold tabular-nums">Earning on Kamino</span>
			</div>
		</div>

		<div class="mt-3 rounded-[24px] bg-canvas px-4 py-3.5">
			<p class="mb-2.5 text-[12px] font-extrabold tracking-[0.06em] text-mute">
				WHAT HAPPENS NEXT
			</p>
			<div class="space-y-2.5">
				{#each [
					'Deposits are paused until you recall the funds.',
					'You can recall everything whenever you like.',
					'Yield updates when anyone taps Refresh.'
				] as line}
					<div class="flex items-start gap-2.5">
						<span class="mt-0.5 shrink-0 text-primary">
							<Check size={16} strokeWidth={2.6} aria-hidden="true" />
						</span>
						<span class="text-[13px] font-semibold leading-snug">{line}</span>
					</div>
				{/each}
			</div>
		</div>

		<div class="mt-6 space-y-1">
			<Button onclick={onclose}>Back to pool</Button>
			{#if txUrl}
				<a
					href={txUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="flex h-11 w-full items-center justify-center gap-1.5 text-[14px] font-extrabold text-primary"
				>
					View transaction
					<ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
				</a>
			{/if}
		</div>
	</BottomSheet>
{/if}