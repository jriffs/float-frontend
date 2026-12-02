<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import Button from '#lib/components/ui/Button.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';
	import { takePoolResult, type CloseResult } from '#lib/group-detail/pool-result.ts';

	const pubkey = $derived(page.params.pubkey ?? '');
	let result = $state<CloseResult | null>(null);

	onMount(() => {
		result = takePoolResult('close', pubkey);
		if (!result) {
			void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool', {
				replaceState: true
			});
		}
	});

	function backToGroup() {
		void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool');
	}

	function goWithdraw() {
		void goto(resolve('/groups/[pubkey]', { pubkey }) + '?tab=pool&withdraw=1');
	}
</script>

{#if result}
	<main class="flex min-h-dvh flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]">
		<div class="flex flex-col items-center text-center px-7 pt-[84px]">
			<span
				class="grid size-24 place-items-center rounded-[32px] text-white animate-bob"
				style="background: linear-gradient(135deg, #34D399, #60A5FA);"
			>
				<Check size={48} strokeWidth={2.6} aria-hidden="true" />
			</span>
			<h1
				class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]"
			>
				{result.groupName} is closed
			</h1>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				Everyone can now withdraw their share.
			</p>
		</div>

		<div class="mx-5 mt-6 space-y-3 rounded-[28px] bg-surface px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Ready to withdraw</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(result.poolTotal, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your share</span>
				<span class="font-bold tabular-nums">
					{formatUsdc(result.myShare, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Members who can withdraw</span>
				<span class="font-bold tabular-nums">{result.depositorCount}</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Open balances</span>
				<span class="font-bold tabular-nums">
					{#if result.openBalanceCount > 0}
						{result.openBalanceCount}, still settleable
					{:else}
						None
					{/if}
				</span>
			</div>
		</div>

		<div class="flex-1"></div>

		<div class="space-y-1 px-5 pb-5">
			{#if result.myShare > 0}
				<Button onclick={goWithdraw}>Withdraw your share</Button>
			{/if}
			<button
				type="button"
				class="flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
				onclick={backToGroup}
			>
				Back to group
			</button>
		</div>
	</main>
{/if}