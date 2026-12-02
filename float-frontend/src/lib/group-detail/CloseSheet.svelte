<script lang="ts">
	import Lock from "@lucide/svelte/icons/lock";
	import Droplet from "@lucide/svelte/icons/droplet";
	import Check from "@lucide/svelte/icons/check";
	import BottomSheet from "#lib/components/ui/BottomSheet.svelte";
	import Button from "#lib/components/ui/Button.svelte";
	import { formatUsdc } from "#lib/groups/format.ts";
	import type { PoolView } from "./pool.ts";

	export type UnsettledLine = { label: string; amountMinor: number };

	interface Props {
		open: boolean;
		view: PoolView;
		/** When true, show S12Blocked (recall first). */
		blocked?: boolean;
		busy?: boolean;
		error?: string | null;
		depositorCount?: number;
		unsettled?: UnsettledLine[];
		onclose: () => void;
		onconfirm: () => void | Promise<void>;
		/** Blocked mode: open recall flow. */
		onrecall?: () => void;
	}

	let {
		open,
		view,
		blocked = false,
		busy = false,
		error = null,
		depositorCount = 0,
		unsettled = [],
		onclose,
		onconfirm,
		onrecall,
	}: Props = $props();

	const yieldEst = $derived(
		Math.max(0, view.totalValue - view.totalPrincipal),
	);
	const canClose = $derived(unsettled.length === 0 && !busy);

	function formatYield(minor: number): string {
		const n = minor / 1_000_000;
		return n.toLocaleString("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 2,
			maximumFractionDigits: 6,
		});
	}

	async function submit() {
		if (busy) return;
		await onconfirm();
	}
</script>

{#if blocked}
	<!-- S12Blocked -->
	<BottomSheet {open} label="Recall the funds first" {onclose}>
		<div class="flex items-center gap-3.5">
			<span
				class="grid size-[52px] shrink-0 place-items-center rounded-[18px] grad-yield text-white"
			>
				<Droplet size={20} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<h2
					class="font-display text-[24px] font-semibold leading-tight"
				>
					Recall the funds first
				</h2>
				<p class="mt-0.5 text-[13px] font-semibold text-mute">
					The pool is still earning on Kamino
				</p>
			</div>
		</div>

		<p class="mt-4 text-[14px] font-semibold leading-snug text-mute">
			Closing needs the pool's money back in the pool, so everyone can
			withdraw. Recall it, then close the group.
		</p>

		<div
			class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4 text-[13px]"
		>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">In Kamino</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(view.totalValue, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Yield earned so far</span>
				<span class="font-bold tabular-nums text-amber">
					{formatYield(yieldEst)} est.
				</span>
			</div>
		</div>

		<div class="mt-4">
			<Button
				onclick={() => {
					onclose();
					onrecall?.();
				}}
			>
				Recall funds
			</Button>
		</div>
		<button
			type="button"
			class="mt-1 flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
			onclick={onclose}
		>
			Not now
		</button>
	</BottomSheet>
{:else}
	<!-- S12Close -->
	<BottomSheet {open} label="Close group" {onclose}>
		<div class="flex items-center gap-3.5">
			<span
				class="grid size-[52px] shrink-0 place-items-center rounded-[18px] bg-raised-2 text-white"
			>
				<Lock size={26} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<h2
					class="font-display text-[24px] font-semibold leading-tight"
				>
					Close {view.groupName}?
				</h2>
				<p class="mt-0.5 text-[13px] font-semibold text-mute">
					Only the creator can do this
				</p>
			</div>
		</div>

		{#if error}
			<p
				class="mt-3 rounded-[16px] bg-coral/15 px-3.5 py-2.5 text-[12px] font-semibold text-coral"
			>
				{error}
			</p>
		{/if}

		<div class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4">
			{#each ["No new expenses or members after this.", "The pool closes and everyone can withdraw their share, deposit and yield.", "This cannot be undone."] as line}
				<div class="flex items-start gap-2.5">
					<span class="mt-0.5 shrink-0 text-primary">
						<Check size={16} strokeWidth={2.6} aria-hidden="true" />
					</span>
					<span
						class="text-[13px] font-semibold leading-snug text-ink"
					>
						{line}
					</span>
				</div>
			{/each}
		</div>

		<div
			class="mt-3 space-y-2 rounded-[22px] bg-canvas px-4 py-3 text-[13px]"
		>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Pool to be shared out</span>
				<span class="font-bold tabular-nums">
					{formatUsdc(view.totalValue, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Depositors</span>
				<span class="font-bold tabular-nums">{depositorCount}</span>
			</div>
		</div>

		{#if unsettled.length > 0}
			<div class="mt-3 rounded-[24px] bg-coral/12 px-4 py-3.5">
				<p class="text-[13px] font-extrabold text-coral">
					Settle balances before closing
				</p>
				<p
					class="mt-1.5 text-[12px] font-semibold leading-snug text-ink"
				>
					{unsettled
						.map(
							(u) =>
								`${u.label} ${formatUsdc(u.amountMinor, { signed: false })}`,
						)
						.join(" · ")}
				</p>
				<p
					class="mt-1.5 text-[12px] font-semibold leading-snug text-mute"
				>
					The group can only close when every member’s balance is
					$0.00.
				</p>
			</div>
		{/if}

		<div class="mt-3.5">
			<Button
				loading={busy}
				disabled={!canClose}
				class="bg-coral text-[#2A0A06] [--edge:#C4483A] disabled:opacity-50"
				onclick={() => void submit()}
			>
				Close group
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
			{#if unsettled.length > 0}
				Settle open balances, then try again.
			{:else}
				Your wallet will ask you to approve.
			{/if}
		</p>
	</BottomSheet>
{/if}
