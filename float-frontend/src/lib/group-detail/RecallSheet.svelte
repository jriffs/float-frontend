<script lang="ts">
	import Droplet from '@lucide/svelte/icons/droplet';
	import Check from '@lucide/svelte/icons/check';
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
		/** Yield earned estimate in minor units (totalValue - totalPrincipal). */
		yieldMinor?: number;
		/** Explorer tx URL after success (optional). */
		txUrl?: string | null;
		onclose: () => void;
		/** Must run recall and resolve only after success. */
		onconfirm: () => void | Promise<void>;
		/** Primary CTA on success — e.g. open use-yield. */
		onuseyield?: () => void;
	}

	let {
		open,
		view,
		busy = false,
		error = null,
		yieldMinor = 0,
		txUrl = null,
		onclose,
		onconfirm,
		onuseyield
	}: Props = $props();

	type Phase = 'form' | 'done';
	let phase = $state<Phase>('form');

	/** Snapshot amounts shown on the success screen. */
	let donePrincipal = $state(0);
	let doneYield = $state(0);

	$effect(() => {
		if (!open) {
			phase = 'form';
			donePrincipal = 0;
			doneYield = 0;
		}
	});

	async function submit() {
		if (busy || view.totalValue <= 0) return;
		const principal = view.totalValue;
		const y = Math.max(0, yieldMinor);
		await onconfirm();
		// Parent clears error and sets busy=false on success; if we still have no error, show done.
		// Parent should only resolve on success (throws/rejects on failure).
		donePrincipal = principal;
		doneYield = y;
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
	<BottomSheet {open} label="Recall from Kamino" {onclose}>
		<div class="flex items-center gap-3.5">
			<span
				class="grid size-[52px] shrink-0 place-items-center rounded-[18px] grad-yield text-white"
			>
				<Droplet size={20} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<h2 class="font-display text-[24px] font-semibold leading-tight">
					Recall from Kamino
				</h2>
				<p class="mt-0.5 text-[13px] font-semibold text-mute">
					Bring the pool's money back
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
			{#if yieldMinor > 0}
				<p class="mt-1 text-[12px] font-bold text-amber">
					+ {formatYield(yieldMinor)} yield earned · est.
				</p>
			{:else}
				<p class="mt-1 text-[12px] font-bold text-mute">USDC · all funds on Kamino</p>
			{/if}
		</div>

		<div class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4">
			{#each [
				'Everything in Kamino returns to the pool.',
				'The yield earned is added to the pool value.',
				'Deposits reopen, and you can use yield or close the group.'
			] as line}
				<div class="flex items-start gap-2.5">
					<span class="mt-0.5 shrink-0 text-primary">
						<Check size={16} strokeWidth={2.6} aria-hidden="true" />
					</span>
					<span class="text-[13px] font-semibold leading-snug text-ink">{line}</span>
				</div>
			{/each}
		</div>

		<div class="mt-4">
			<Button loading={busy} disabled={view.totalValue <= 0} onclick={() => void submit()}>
				Recall funds
			</Button>
		</div>
		<button
			type="button"
			class="mt-1 flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
			onclick={onclose}
		>
			Cancel
		</button>
		<p class="mt-2 text-center text-[12px] font-semibold leading-snug text-mute">
			Your wallet will ask you to approve. The final amount is read from Kamino when you confirm.
		</p>
	</BottomSheet>
{:else}
	<!-- Success: full-sheet layout matching S10RecallOk -->
	<BottomSheet {open} label="Funds are back in the pool" onclose={onclose}>
		<div class="flex flex-col items-center text-center pt-6">
			<span
				class="grid size-24 place-items-center rounded-[32px] grad-brand text-white animate-bob"
			>
				<Check size={48} strokeWidth={2.6} aria-hidden="true" />
			</span>
			<h2 class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]">
				Funds are back in the pool
			</h2>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				{formatUsdc(donePrincipal, { signed: false })} returned from Kamino.
			</p>
		</div>

		<div class="mt-6 space-y-3 rounded-[28px] bg-canvas px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Returned to the pool</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(donePrincipal, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Yield earned</span>
				<span class="font-extrabold tabular-nums text-amber">
					{formatYield(doneYield)}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Status</span>
				<span class="font-bold tabular-nums">Idle, ready to use</span>
			</div>
		</div>

		<div class="mt-3 rounded-[24px] bg-canvas px-4 py-3.5">
			<p class="mb-2.5 text-[12px] font-extrabold tracking-[0.06em] text-mute">
				WHAT HAPPENS NEXT
			</p>
			<div class="space-y-2.5">
				{#each [
					'Deposits are open again.',
					'Use yield for an expense, or close the group when you are done.'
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

		<div class="mt-6 space-y-2.5">
			{#if onuseyield}
				<Button
					class="[--edge:var(--color-amber-edge)] bg-amber text-[#2A1C00]"
					onclick={() => {
						onclose();
						onuseyield();
					}}
				>
					Use yield for an expense
				</Button>
			{/if}
			<Button variant="secondary" onclick={onclose}>Back to pool</Button>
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