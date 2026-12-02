<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import { takePoolResult, type RecallResult } from '#lib/group-detail/pool-result.ts';
	import { explorerTx } from '#lib/group-detail/pool-proof.ts';

	const pubkey = $derived(page.params.pubkey ?? '');
	let result = $state<RecallResult | null>(null);

	onMount(() => {
		result = takePoolResult('recall', pubkey);
		if (!result) {
			void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool', {
				replaceState: true
			});
		}
	});

	function backToPool() {
		void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool');
	}

	function useYield() {
		// Pool tab still owns use-yield UI — land on pool for now.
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
				Funds are back in the pool
			</h1>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				{formatUsdc(result.amountMinor, { signed: false })} returned from Kamino.
			</p>
		</div>

		<div class="mx-5 mt-6 space-y-3 rounded-[28px] bg-surface px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Returned to the pool</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(result.amountMinor, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Yield earned</span>
				<span class="font-extrabold tabular-nums text-amber">
					{formatYield(result.yieldMinor)}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Status</span>
				<span class="font-bold tabular-nums">Idle, ready to use</span>
			</div>
		</div>

		<div class="mx-5 mt-3 rounded-[24px] bg-surface px-4 py-3.5">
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

		<div class="flex-1"></div>

		<div class="px-5 pb-5 space-y-2.5">
			<Button
				class="[--edge:var(--color-amber-edge)] bg-amber text-[#2A1C00]"
				onclick={useYield}
			>
				Use yield for an expense
			</Button>
			<Button variant="secondary" onclick={backToPool}>Back to pool</Button>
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