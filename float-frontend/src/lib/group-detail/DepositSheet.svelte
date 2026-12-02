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
		walletUsdcMinor?: number | null;
		/** Explorer tx URL after success (optional). */
		txUrl?: string | null;
		onclose: () => void;
		/** Must run the chain deposit and resolve only after success. Reject/throw on failure. */
		onconfirm: (amountMajor: number) => void | Promise<void>;
	}

	let {
		open,
		view,
		busy = false,
		error = null,
		walletUsdcMinor = null,
		txUrl = null,
		onclose,
		onconfirm
	}: Props = $props();

	const QUICK = [10, 25, 50] as const;
	const MIN_MAJOR = 1;

	type Phase = 'form' | 'done';
	let phase = $state<Phase>('form');
	let amountInput = $state('25.00');

	/** Snapshots for the success screen. */
	let doneAmountMinor = $state(0);
	let doneDepositTo = $state(0);
	let doneShareTo = $state(0);
	let donePoolTotal = $state(0);

	$effect(() => {
		if (!open) {
			phase = 'form';
			doneAmountMinor = 0;
			doneDepositTo = 0;
			doneShareTo = 0;
			donePoolTotal = 0;
		}
	});

	const amountMajor = $derived.by(() => {
		const n = Number.parseFloat(amountInput.replace(/[$,]/g, ''));
		return Number.isFinite(n) && n > 0 ? n : 0;
	});
	const amountMinor = $derived(Math.round(amountMajor * 1_000_000));

	const belowMin = $derived(amountMajor > 0 && amountMajor < MIN_MAJOR);
	const overBalance = $derived(
		walletUsdcMinor != null && amountMinor > walletUsdcMinor
	);
	const canSubmit = $derived(amountMajor >= MIN_MAJOR && !overBalance && !busy);

	const preview = $derived.by(() => {
		const depositFrom = view.myPrincipal;
		const depositTo = view.myPrincipal + Math.max(0, amountMinor);

		let shareFrom = 0;
		let shareTo = 0;
		if (view.totalShares === 0 || view.totalValue === 0) {
			shareFrom = view.myPrincipal > 0 ? 100 : 0;
			shareTo = amountMinor > 0 ? 100 : shareFrom;
		} else {
			const price = view.totalValue / view.totalShares;
			const newShares = amountMinor > 0 ? amountMinor / price : 0;
			shareFrom = (view.myShares / view.totalShares) * 100;
			shareTo =
				amountMinor > 0
					? ((view.myShares + newShares) / (view.totalShares + newShares)) * 100
					: shareFrom;
		}
		return { depositFrom, depositTo, shareFrom, shareTo };
	});

	function setQuick(n: number) {
		amountInput = n.toFixed(2);
	}

	function setMax() {
		if (walletUsdcMinor == null || walletUsdcMinor <= 0) return;
		amountInput = (walletUsdcMinor / 1_000_000).toFixed(2);
	}

	async function submit() {
		if (!canSubmit) return;
		const minor = amountMinor;
		const depositTo = preview.depositTo;
		const shareTo = preview.shareTo;
		const poolTotal = view.totalValue + minor;
		await onconfirm(amountMajor);
		// Only reached if onconfirm resolved (parent must throw on failure).
		doneAmountMinor = minor;
		doneDepositTo = depositTo;
		doneShareTo = shareTo;
		donePoolTotal = poolTotal;
		phase = 'done';
	}

	function fmtPct(n: number) {
		return `${n.toFixed(1)}%`;
	}
</script>

{#if phase === 'form'}
	<BottomSheet {open} label="Deposit to the pool" {onclose}>
		<div class="flex items-center gap-3.5">
			<span
				class="grid size-[52px] shrink-0 place-items-center rounded-[18px] grad-yield text-white"
			>
				<Droplet size={20} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<h2 class="font-display text-[24px] font-semibold leading-tight">
					Deposit to the pool
				</h2>
				<p class="mt-0.5 truncate text-[13px] font-semibold text-mute">{view.groupName}</p>
			</div>
		</div>

		{#if error}
			<p class="mt-3 rounded-[16px] bg-coral/15 px-3.5 py-2.5 text-[12px] font-semibold text-coral">
				{error}
			</p>
		{/if}

		<div class="mt-4">
			<div class="mb-2 flex items-center justify-between text-[13px] font-extrabold">
				<span>Amount</span>
				{#if walletUsdcMinor != null}
					<span class="font-bold text-mute">
						Your USDC {formatUsdc(walletUsdcMinor, { signed: false })}
					</span>
				{/if}
			</div>
			<div
				class="flex h-16 items-center rounded-[18px] bg-canvas px-[18px] ring-[3px] ring-primary/40"
			>
				<input
					type="text"
					inputmode="decimal"
					class="w-full bg-transparent font-display text-[30px] font-semibold tabular-nums outline-none"
					bind:value={amountInput}
				/>
			</div>
			{#if belowMin}
				<p class="mt-2 text-[12px] font-semibold text-coral">The minimum deposit is $1.00</p>
			{:else if overBalance && walletUsdcMinor != null}
				<p class="mt-2 text-[12px] font-semibold text-coral">
					Your wallet has {formatUsdc(walletUsdcMinor, { signed: false })}, but you entered
					{formatUsdc(amountMinor, { signed: false })}.
				</p>
			{/if}
		</div>

		<div class="mt-3 flex gap-2">
			{#each QUICK as q}
				<button
					type="button"
					class={[
						'inline-flex h-[34px] items-center rounded-full px-3.5 text-[13px] font-extrabold',
						amountMajor === q ? 'bg-primary text-on-primary' : 'bg-raised text-ink'
					]}
					onclick={() => setQuick(q)}
				>
					${q}
				</button>
			{/each}
			<button
				type="button"
				class="inline-flex h-[34px] items-center rounded-full bg-raised px-3.5 text-[13px] font-extrabold text-ink disabled:opacity-40"
				disabled={walletUsdcMinor == null || walletUsdcMinor <= 0}
				onclick={setMax}
			>
				Max
			</button>
		</div>

		<div class="mt-4 space-y-3 rounded-[24px] bg-canvas px-4 py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your deposit</span>
				<span class="font-bold tabular-nums">
					{formatUsdc(preview.depositFrom, { signed: false })} to
					{formatUsdc(preview.depositTo, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your share of the pool</span>
				<span class="font-bold tabular-nums"
					>{fmtPct(preview.shareFrom)} to {fmtPct(preview.shareTo)}</span
				>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Minimum deposit</span>
				<span class="font-bold tabular-nums">$1.00</span>
			</div>
		</div>

		<p class="mt-3 text-[12px] font-semibold leading-snug text-mute">
			Deposited money stays in the pool until the group closes.
		</p>

		<div class="mt-3.5">
			<Button loading={busy} disabled={!canSubmit} onclick={() => void submit()}>
				{#if amountMajor > 0}
					Deposit {formatUsdc(amountMinor, { signed: false })}
				{:else}
					Deposit
				{/if}
			</Button>
		</div>
		<p class="mt-3 text-center text-[12px] font-semibold leading-snug text-mute">
			Your wallet will ask you to approve. A tiny Devnet SOL fee applies.
		</p>
	</BottomSheet>
{:else}
	<!-- S10DepositOk -->
	<BottomSheet {open} label="Deposit made" {onclose}>
		<div class="flex flex-col items-center text-center pt-6">
			<span
				class="grid size-24 place-items-center rounded-[32px] grad-brand text-white animate-bob"
			>
				<Check size={48} strokeWidth={2.6} aria-hidden="true" />
			</span>
			<h2
				class="mt-5 font-display text-[34px] font-semibold leading-tight tracking-[-0.01em]"
			>
				Deposit made
			</h2>
			<p class="mt-1.5 text-[16px] font-semibold leading-snug text-mute">
				You added {formatUsdc(doneAmountMinor, { signed: false })} to the pool.
			</p>
		</div>

		<div class="mt-6 space-y-3 rounded-[28px] bg-canvas px-[18px] py-4 text-[13px]">
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your deposit</span>
				<span class="font-extrabold tabular-nums">
					{formatUsdc(doneDepositTo, { signed: false })}
				</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Your share of the pool</span>
				<span class="font-bold tabular-nums">{doneShareTo.toFixed(1)}%</span>
			</div>
			<div class="flex justify-between gap-3">
				<span class="font-bold text-mute">Pool total</span>
				<span class="font-bold tabular-nums">
					{formatUsdc(donePoolTotal, { signed: false })}
				</span>
			</div>
		</div>

		<div class="mt-3 rounded-[24px] bg-canvas px-4 py-3.5">
			<p class="mb-2.5 text-[12px] font-extrabold tracking-[0.06em] text-mute">
				WHAT HAPPENS NEXT
			</p>
			<div class="space-y-2.5">
				{#each [
					'Your money stays in the pool until the group closes.',
					'The creator decides when it goes to work earning.'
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