<script lang="ts">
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
		/** Your wallet base58 (shown truncated). */
		walletAddress?: string | null;
		/** Optional debt reminder, e.g. "You still owe Dev $6.50…" */
		debtNote?: string | null;
		onclose: () => void;
		onconfirm: () => void | Promise<void>;
	}

	let {
		open,
		view,
		busy = false,
		error = null,
		walletAddress = null,
		debtNote = null,
		onclose,
		onconfirm
	}: Props = $props();

	const myYield = $derived(Math.max(0, view.myValue - view.myPrincipal));
	const myPct = $derived(
		view.totalShares > 0 ? (100 * view.myShares) / view.totalShares : 0
	);

	const shortWallet = $derived.by(() => {
		if (!walletAddress || walletAddress.length < 8) return walletAddress ?? '—';
		return `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`;
	});

	function formatYield(minor: number): string {
		const n = minor / 1_000_000;
		return n.toLocaleString('en-US', {
			style: 'currency',
			currency: 'USD',
			minimumFractionDigits: 2,
			maximumFractionDigits: 6
		});
	}

	async function submit() {
		if (busy || view.myShares <= 0) return;
		await onconfirm();
	}
</script>

<BottomSheet {open} label="Withdraw your share" {onclose}>
	<div class="flex items-center gap-3.5">
		<span
			class="grid size-[52px] shrink-0 place-items-center rounded-[18px] grad-brand text-white"
		>
			<!-- coin-style mark: use a simple dollar path via text if no icon -->
			<span class="font-display text-[22px] font-semibold leading-none">$</span>
		</span>
		<div class="min-w-0">
			<h2 class="font-display text-[24px] font-semibold leading-tight">
				Withdraw your share
			</h2>
			<p class="mt-0.5 truncate text-[13px] font-semibold text-mute">
				{view.groupName} · closed
			</p>
		</div>
	</div>

	{#if error}
		<p class="mt-3 rounded-[16px] bg-coral/15 px-3.5 py-2.5 text-[12px] font-semibold text-coral">
			{error}
		</p>
	{/if}

	<div class="mt-4 text-center">
		<p class="font-display text-[46px] font-semibold leading-none tabular-nums">
			{formatUsdc(view.myValue, { signed: false })}
		</p>
		<p class="mt-1 text-[12px] font-bold text-mute">USDC</p>
	</div>

	<div class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4 text-[13px]">
		<div class="flex justify-between gap-3">
			<span class="font-bold text-mute">Your deposit</span>
			<span class="font-bold tabular-nums">
				{formatUsdc(view.myPrincipal, { signed: false })}
			</span>
		</div>
		<div class="flex justify-between gap-3">
			<span class="font-bold text-mute">Your yield</span>
			<span class="font-bold tabular-nums text-amber">{formatYield(myYield)}</span>
		</div>
		<div class="flex justify-between gap-3">
			<span class="font-bold text-mute">Your share of the pool</span>
			<span class="font-bold tabular-nums">{myPct.toFixed(1)}%</span>
		</div>
		<div class="flex justify-between gap-3">
			<span class="font-bold text-mute">Sent to</span>
			<span class="font-bold tabular-nums">{shortWallet}</span>
		</div>
		<div class="flex justify-between gap-3">
			<span class="font-bold text-mute">Network fee</span>
			<span class="font-bold">Small amount of Devnet SOL</span>
		</div>
	</div>

	{#if debtNote}
		<div
			class="mt-3 flex items-start gap-2.5 rounded-[20px] bg-raised px-3.5 py-3 text-[12px] font-semibold leading-snug text-mute"
		>
			<CircleAlert size={14} class="mt-0.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
			<span>{debtNote}</span>
		</div>
	{/if}

	<div class="mt-3.5">
		<Button loading={busy} disabled={view.myShares <= 0} onclick={() => void submit()}>
			Withdraw {formatUsdc(view.myValue, { signed: false })}
		</Button>
	</div>
	<p class="mt-3 text-center text-[12px] font-semibold leading-snug text-mute">
		Your wallet will ask you to approve. Withdrawing is final: your pool shares are used up and
		USDC is sent to your wallet.
	</p>
</BottomSheet>