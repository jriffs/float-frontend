<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Droplet from '@lucide/svelte/icons/droplet';
	import Check from '@lucide/svelte/icons/check';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import { takePoolResult, type DeployResult } from '#lib/group-detail/pool-result.ts';
	import { explorerTx } from '#lib/group-detail/pool-proof.ts';

	const pubkey = $derived(page.params.pubkey ?? '');
	let result = $state<DeployResult | null>(null);

	onMount(() => {
		result = takePoolResult('deploy', pubkey);
		if (!result) {
			void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool', {
				replaceState: true
			});
		}
	});

	function backToPool() {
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
				class="grid size-24 place-items-center rounded-[32px] grad-yield text-white animate-bob"
			>
				<Droplet size={46} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<h1
				class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]"
			>
				Your pool is earning
			</h1>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				{formatUsdc(result.amountMinor, { signed: false })} is now working on Kamino.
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

		<div class="mx-5 mt-6 space-y-3 rounded-[28px] bg-surface px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Deployed</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(result.amountMinor, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Yield earned so far</span>
				<span class="font-bold tabular-nums text-amber">{formatYield(0)} est.</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Status</span>
				<span class="font-bold tabular-nums">Earning on Kamino</span>
			</div>
		</div>

		<div class="mx-5 mt-3 rounded-[24px] bg-surface px-4 py-3.5">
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

		<div class="flex-1"></div>

		<div class="px-5 pb-5 space-y-1">
			<Button onclick={backToPool}>Back to pool</Button>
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