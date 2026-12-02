<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import { takePoolResult, type WithdrawResult } from '#lib/group-detail/pool-result.ts';
	import { explorerTx } from '#lib/group-detail/pool-proof.ts';

	const pubkey = $derived(page.params.pubkey ?? '');
	let result = $state<WithdrawResult | null>(null);

	onMount(() => {
		result = takePoolResult('withdraw', pubkey);
		if (!result) {
			void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool', {
				replaceState: true
			});
		}
	});

	function done() {
		void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool');
	}

	const txUrl = $derived(result?.tx ? explorerTx(result.tx, 'devnet') : null);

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

{#if result}
	<main class="flex min-h-dvh flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]">
		<div class="flex flex-col items-center text-center px-7 pt-[84px]">
			<span
				class="grid size-24 place-items-center rounded-[32px] grad-brand text-white animate-bob"
			>
				<Check size={48} strokeWidth={2.6} aria-hidden="true" />
			</span>
			<h1
				class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]"
			>
				{formatUsdc(result.receivedMinor, { signed: false })} is in your wallet
			</h1>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				Your share has been withdrawn.
			</p>
		</div>

		<div class="mx-5 mt-6 space-y-3 rounded-[28px] bg-surface px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Received</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(result.receivedMinor, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Includes yield</span>
				<span class="font-bold tabular-nums text-amber">
					{formatYield(result.yieldMinor)}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your pool shares</span>
				<span class="font-bold">None left</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Pool still holds</span>
				<span class="font-bold tabular-nums">
					{formatUsdc(result.poolRemaining, { signed: false })}
				</span>
			</div>
		</div>

		<div class="flex-1"></div>

		<div class="space-y-1 px-5 pb-5">
			<Button onclick={done}>Done</Button>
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
	</main>
{/if}