<script lang="ts">
	import Waves from "@lucide/svelte/icons/waves";
	import Droplet from "@lucide/svelte/icons/droplet";
	import Check from "@lucide/svelte/icons/check";
	import Crown from "@lucide/svelte/icons/crown";
	import Button from "#lib/components/ui/Button.svelte";
	import type { PoolView } from "./pool.ts";
	import { explorerAddress, explorerTx } from "./pool-proof.ts";

	export type PoolDepositor = {
		wallet: string;
		displayName: string;
		principal: number;
		shares: number;
		pct: number;
		isYou: boolean;
		isCreator: boolean;
	};

	interface Props {
		view: PoolView;
		busy?: boolean;
		error?: string | null;
		lastDeploySignature?: string | null;
		depositors?: PoolDepositor[];
		creatorDisplayName?: string;
		onenable: () => void;
		/** Reserved for deposit flow route — amount UI lives elsewhere */
		ondeposit: (amountMajor: number) => void;
		onwithdraw: () => void;
		ondeploy?: () => void;
		onrecall?: () => void;
		onharvest?: () => void;
		onverify?: () => void;
		onuseyield?: () => void;
		onclosegroup?: () => void;
	}

	let {
		view,
		busy = false,
		error = null,
		lastDeploySignature = null,
		depositors = [],
		creatorDisplayName = "the creator",
		onenable,
		ondeposit,
		onwithdraw,
		ondeploy,
		onrecall,
		onharvest,
		onverify,
		onuseyield,
		onclosegroup,
	}: Props = $props();

	type SubTab = "deposit" | "earn" | "use-yield" | "close";
	let subTab = $state<SubTab>("deposit");
	let showAllDepositors = $state(false);

	const cluster = "devnet" as const;

	const yieldEst = $derived(
		Math.max(0, view.totalValue - view.totalPrincipal),
	);
	const myPct = $derived(
		view.totalShares > 0 ? (100 * view.myShares) / view.totalShares : 0,
	);
	const hasDeposits = $derived(
		depositors.length > 0 ||
			view.totalPrincipal > 0 ||
			view.poolAtaAmount > 0,
	);
	/** 1 Deposit · 2 Earn · 3 Use yield · 4 Close — active step number */
	const stepIndex = $derived(
		view.phase === "closed"
			? 4
			: view.phase === "deployed"
				? 2
				: hasDeposits
					? 2
					: 1,
	);
	const visibleDepositors = $derived(
		showAllDepositors ? depositors : depositors.slice(0, 3),
	);

	const BUBBLES = [
		{ left: 30, size: 8, delay: "0s" },
		{ left: 80, size: 10, delay: "-1.1s" },
		{ left: 140, size: 12, delay: "-2.2s" },
		{ left: 210, size: 8, delay: "-0.6s" },
		{ left: 270, size: 10, delay: "-1.7s" },
		{ left: 320, size: 12, delay: "-2.8s" },
	] as const;

	const STEPS = [
		{ id: 1, label: "Deposit", tab: "deposit" as const },
		{ id: 2, label: "Earn", tab: "earn" as const },
		{ id: 3, label: "Use yield", tab: "use-yield" as const },
		{ id: 4, label: "Close", tab: "close" as const },
	] as const;

	const creatorLabel = $derived.by(() => {
		// Prefer a display name if the parent passes one later.
		const name = (view as PoolView & { creatorDisplayName?: string }).creatorDisplayName;
		if (name && name.trim()) return name.trim();
		const w = view.creator;
		return w.length > 8 ? `${w.slice(0, 4)}…${w.slice(-4)}` : w;
	});

	function formatUsdc(minor: number): string {
		const n = minor / 1_000_000;
		return n.toLocaleString("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		});
	}

	function formatYield(minor: number): string {
		const n = minor / 1_000_000;
		return n.toLocaleString("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 2,
			maximumFractionDigits: 6,
		});
	}

	function formatWhen(ts: number): string {
		if (!ts) return "Updated —";
		const sec = Math.max(0, Math.floor(Date.now() / 1000 - ts));
		if (sec < 60) return "Updated just now";
		if (sec < 3600) return `Updated ${Math.floor(sec / 60)} min ago`;
		if (sec < 86400) return `Updated ${Math.floor(sec / 3600)} h ago`;
		return `Updated ${Math.floor(sec / 86400)} d ago`;
	}

	function onDepositClick() {
		// Deposit has its own screens — wire navigation later
		ondeposit(0);
	}
</script>

<div class="flex flex-1 flex-col pb-8">
	{#if error}
		<div
			class="mx-5 mt-3 rounded-[16px] bg-coral/12 px-3.5 py-2.5 text-[12px] font-semibold text-coral"
			role="alert"
		>
			{error}
		</div>
	{/if}

	{#if view.statusNote}
		<div
			class="mx-5 mt-3 rounded-[16px] bg-amber/13 px-3.5 py-2.5 text-[12px] font-semibold text-amber"
			role="status"
		>
			{view.statusNote}
			{#if onverify}
				<button
					type="button"
					class="ml-1 font-extrabold underline"
					onclick={onverify}
				>
					Verify
				</button>
			{/if}
		</div>
	{/if}

	<!-- ───────── OFF ───────── -->
	{#if view.phase === "off"}
		{#if view.isCreator}
			<!-- Creator: enable CTA (S9Off) -->
			<section
				class="mx-5 mt-5 rounded-[28px] bg-surface p-[22px] text-center"
			>
				<span
					class="inline-flex size-20 animate-bob items-center justify-center rounded-[28px] grad-yield text-white"
					aria-hidden="true"
				>
					<Droplet size={38} strokeWidth={2.2} />
				</span>

				<h2
					class="mt-4 font-display text-[26px] font-semibold leading-tight"
				>
					Put your group money to work
				</h2>
				<p
					class="mt-1.5 text-[14px] font-semibold leading-snug text-mute"
				>
					Members deposit USDC into a shared pool. Idle money can earn
					on Kamino.
				</p>

				<ul class="mt-[18px] space-y-3 text-left">
					{#each ["You decide when funds go to work.", "Earned yield can help pay for a shared expense.", "Money stays in the pool until the group closes."] as line}
						<li class="flex items-start gap-2.5">
							<span class="mt-0.5 shrink-0 text-amber">
								<Check
									size={16}
									strokeWidth={2.6}
									aria-hidden="true"
								/>
							</span>
							<span
								class="text-[14px] font-semibold leading-snug text-ink"
							>
								{line}
							</span>
						</li>
					{/each}
				</ul>
			</section>

			<div class="flex-1"></div>

			<div class="pb-1">
				<p
					class="mb-2.5 flex items-center gap-1.5 text-[12px] font-extrabold text-primary"
				>
					<Crown size={14} strokeWidth={2.2} aria-hidden="true" />
					Creator controls · only you can deploy, recall, use yield and
					close
				</p>
				<Button loading={busy} onclick={onenable}>Enable pool</Button>
				<p class="mt-3 text-center text-[12px] font-semibold text-mute">
					One-time setup. Your wallet will ask you to approve.
				</p>
			</div>
		{:else}
			<!-- Member: read-only (S9OffMember) -->
			<section
				class="mx-5 mt-5 rounded-[28px] bg-surface px-[22px] py-[26px] text-center"
			>
				<span
					class="inline-flex size-20 items-center justify-center rounded-[28px] bg-raised text-mute"
					aria-hidden="true"
				>
					<Droplet size={38} strokeWidth={2.2} />
				</span>

				<h2
					class="mt-4 font-display text-[26px] font-semibold leading-tight"
				>
					The pool is off
				</h2>
				<p
					class="mt-1.5 text-[14px] font-semibold leading-snug text-mute"
				>
					This group is splitting expenses without a yield pool. Only
					the creator can switch it on.
				</p>

				<!-- Creator chip -->
				<div
					class="mt-4 inline-flex items-center gap-2 rounded-full bg-canvas py-1.5 pl-1.5 pr-3.5"
				>
					<span
						class="grid size-7 place-items-center rounded-full grad-brand text-[11px] font-extrabold text-white"
					>
						{(creatorLabel[0] ?? "?").toUpperCase()}
					</span>
					<span class="text-[13px] font-extrabold">
						{creatorLabel}, creator
					</span>
				</div>
			</section>
		{/if}
		<!-- ═══════════════ CLOSED ═══════════════ -->
	{:else if view.phase === "closed"}
		<div class="mx-5 mt-3 rounded-[18px] bg-raised px-4 py-3 text-center">
			<p class="text-[13px] font-extrabold text-mute">
				Group closed · withdrawals are open
			</p>
		</div>

		<section
			class="relative mx-5 mt-4 overflow-hidden rounded-[28px] px-[18px] py-4"
			style="background: linear-gradient(160deg, #18274A, #131C2E);"
		>
			<div class="relative">
				<div class="flex items-center justify-between gap-3">
					<span class="text-[13px] font-bold text-mute">
						You can withdraw
					</span>
					<span
						class="inline-flex h-[26px] items-center rounded-full bg-[#1F2C47] px-[11px] text-[12px] font-extrabold text-mute"
					>
						Closed
					</span>
				</div>
				<p
					class="mt-0.5 font-display text-[44px] font-semibold leading-[1.15] tabular-nums"
				>
					{formatUsdc(view.myValue)}
				</p>
				<div
					class="mt-3 grid grid-cols-2 gap-3 text-[13px] font-semibold"
				>
					<div>
						<p class="text-[11px] font-bold text-mute">
							Your deposit
						</p>
						<p class="tabular-nums text-ink">
							{formatUsdc(view.myPrincipal)}
						</p>
					</div>
					<div>
						<p class="text-[11px] font-bold text-mute">
							Your yield
						</p>
						<p class="tabular-nums text-amber">
							{formatYield(
								Math.max(0, view.myValue - view.myPrincipal),
							)}
						</p>
					</div>
				</div>
				<p class="mt-3 text-[12px] font-bold text-mute">
					Final shares · Pool total {formatUsdc(view.totalValue)}
				</p>
			</div>
		</section>

		{#if depositors.length > 0}
			<section class="mx-5 mt-4">
				<p class="mb-2 text-[13px] font-extrabold text-mute">
					Final shares
				</p>
				<ul class="flex flex-col gap-2">
					{#each depositors as d (d.wallet)}
						<li
							class="flex items-center gap-3 rounded-[22px] bg-surface px-3.5 py-3"
						>
							<span
								class="grid size-11 shrink-0 place-items-center rounded-full grad-brand font-display text-sm font-semibold text-white"
							>
								{d.displayName[0]?.toUpperCase() ?? "?"}
							</span>
							<span class="min-w-0 flex-1">
								<span
									class="block truncate text-[15px] font-extrabold"
								>
									{d.displayName}
									{#if d.isYou}<span class="text-mute">
											· You
										</span>{/if}
								</span>
								<span class="text-[12px] font-bold text-mute">
									{d.pct.toFixed(1)}%
								</span>
							</span>
							<span
								class="font-display text-[15px] font-semibold tabular-nums"
							>
								{formatUsdc(
									view.totalShares > 0
										? Math.floor(
												(view.totalValue * d.shares) /
													view.totalShares,
											)
										: 0,
								)}
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<div class="mx-5 mt-6">
			{#if view.myShares > 0}
				<Button loading={busy} onclick={onwithdraw}>
					Withdraw {formatUsdc(view.myValue)}
				</Button>
				<p class="mt-2 text-center text-[12px] font-semibold text-mute">
					Withdrawing is final. Your pool shares are used up and USDC
					is sent to your wallet.
				</p>
			{:else}
				<p class="text-center text-[13px] font-bold text-mute">
					No pool share to withdraw.
				</p>
			{/if}
		</div>

		<!-- ═══════════════ IDLE / DEPLOYED ═══════════════ -->
	{:else}
		<!-- Hero card: gradient + optional bubbles -->
		<section
			class="relative mx-5 mt-4 overflow-hidden rounded-[28px] px-[18px] py-4"
			style="background: linear-gradient(160deg, #18274A, #131C2E);"
		>
			{#if view.phase === "deployed"}
				{#each BUBBLES as b}
					<div
						class="fl-rise pointer-events-none absolute bottom-1.5 rounded-full bg-amber opacity-0"
						style="left: {b.left}px; width: {b.size}px; height: {b.size}px; animation-delay: {b.delay};"
						aria-hidden="true"
					></div>
				{/each}
			{/if}

			<div class="relative">
				<div class="flex items-center justify-between gap-3">
					<span class="text-[13px] font-bold text-mute">
						Pool value
					</span>
					{#if view.phase === "deployed"}
						<span
							class="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-amber/14 px-[11px] text-[12px] font-extrabold text-amber"
						>
							<span
								class="fl-pulse size-2 shrink-0 rounded-full bg-amber"
								aria-hidden="true"
							></span>
							Earning on Kamino
						</span>
					{:else}
						<span
							class="inline-flex h-[26px] items-center rounded-full bg-[#1F2C47] px-[11px] text-[12px] font-extrabold text-ink"
						>
							Idle
						</span>
					{/if}
				</div>

				<p
					class="mt-0.5 font-display text-[44px] font-semibold leading-[1.15] tabular-nums"
				>
					{formatUsdc(view.totalValue)}
				</p>

				<div class="mt-1.5 flex gap-6">
					<div>
						<p class="text-[11px] font-bold text-mute">Deposited</p>
						<p class="text-[16px] font-extrabold tabular-nums">
							{formatUsdc(view.totalPrincipal)}
						</p>
					</div>
					<div>
						<p class="text-[11px] font-bold text-mute">
							Yield earned · est.
						</p>
						<p
							class="text-[16px] font-extrabold tabular-nums text-amber"
						>
							{formatYield(yieldEst)}
						</p>
					</div>
				</div>

				<div
					class="mt-3 flex items-center justify-between gap-2 rounded-[16px] bg-black/25 px-3 py-2.5"
				>
					<p class="text-[13px] font-bold text-mute">
						Your share
						<span class="font-extrabold tabular-nums text-ink">
							{formatUsdc(view.myValue)}
						</span>
						<span class="text-mute"> · {myPct.toFixed(1)}%</span>
					</p>
				</div>

				<div
					class="mt-3 flex flex-wrap items-center justify-between gap-2"
				>
					<span class="text-[12px] font-bold text-mute">
						{formatWhen(view.lastHarvestTs)}
					</span>

					{#if view.phase === "idle" && onharvest}
						<button
							type="button"
							class="inline-flex h-[34px] items-center gap-1.5 rounded-xl bg-[#1F2C47] px-3.5 text-[13px] font-extrabold text-ink shadow-[0_3px_0_#0A101C] disabled:opacity-50"
							disabled={busy}
							onclick={onharvest}
						>
							Refresh
						</button>
					{:else if view.phase === "deployed" && onverify}
						<!-- Design label "Refresh"; while deployed this only reloads chain status -->
						<button
							type="button"
							class="inline-flex h-[34px] items-center gap-1.5 rounded-xl bg-[#1F2C47] px-3.5 text-[13px] font-extrabold text-ink shadow-[0_3px_0_#0A101C] disabled:opacity-50"
							disabled={busy}
							onclick={onverify}
						>
							Refresh
						</button>
					{/if}
				</div>

				{#if view.phase === "deployed"}
					<ul
						class="mt-3 space-y-1 text-[11px] font-semibold text-mute"
					>
						{#if view.kaminoVault}
							<li>
								<a
									class="underline"
									href={explorerAddress(
										view.kaminoVault,
										cluster,
									)}
									target="_blank"
									rel="noopener noreferrer"
								>
									Vault {view.kaminoVault.slice(
										0,
										4,
									)}…{view.kaminoVault.slice(-4)}
								</a>
							</li>
						{/if}
						{#if lastDeploySignature}
							<li>
								<a
									class="underline"
									href={explorerTx(
										lastDeploySignature,
										cluster,
									)}
									target="_blank"
									rel="noopener noreferrer"
								>
									Deploy tx
								</a>
							</li>
						{/if}
						{#if view.poolAtaAmount <= 1000}
							<li class="text-mint">
								Pool wallet empty · expected while earning
							</li>
						{/if}
					</ul>
				{/if}

				{#if view.phase === "idle" && yieldEst > 0 && view.poolAtaAmount > 0}
					<p
						class="mt-3 rounded-[14px] bg-mint/12 px-3 py-2 text-[12px] font-extrabold text-mint"
					>
						Funds recalled · ready to use
					</p>
				{/if}
			</div>
		</section>

		<!-- Oval steps: circle on top, label centered below -->
		<nav
			class="mx-5 mt-3 flex rounded-[24px] bg-[#131C2E] px-2 py-2.5"
			aria-label="Pool progress"
		>
			{#each STEPS as s}
				{@const done = s.id < stepIndex}
				{@const active = s.id === stepIndex}
				<button
					type="button"
					class="flex flex-1 flex-col items-center gap-1"
					onclick={() => (subTab = s.tab)}
				>
					<span
						class={[
							"flex size-6 items-center justify-center rounded-full text-[12px] font-extrabold",
							done
								? "bg-mint/20 text-mint"
								: active
									? "bg-amber text-[#06201E]"
									: "bg-[#1F2C47] text-mute",
						]}
					>
						{#if done}
							<svg
								aria-hidden="true"
								width="13"
								height="13"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2.6"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M20 6 9 17l-5-5" />
							</svg>
						{:else}
							{s.id}
						{/if}
					</span>
					<span
						class={[
							"text-center text-[11px] font-extrabold leading-tight",
							done || active ? "text-ink" : "text-mute",
						]}
					>
						{s.label}
					</span>
				</button>
			{/each}
		</nav>

		<!-- Step panels (no deposit form — only info / actions) -->
		<div class="mx-5 mt-4">
			{#if subTab === "earn"}
				<section class="rounded-[24px] bg-surface p-5">
					{#if view.phase === "idle"}
						{#if view.isCreator}
							<p class="text-[14px] font-semibold text-mute">
								Move pool USDC to Kamino so idle funds can earn.
								You can recall anytime.
							</p>
							<div class="mt-4">
								<Button
									loading={busy}
									disabled={view.poolAtaAmount <= 0 &&
										view.totalValue <= 0}
									onclick={ondeploy}
								>
									Deploy to Kamino
								</Button>
							</div>
						{:else}
							<p class="text-[14px] font-semibold text-mute">
								Only {creatorDisplayName}, the creator, can
								deploy funds to Kamino.
							</p>
						{/if}
					{:else if view.isCreator}
						<p class="text-[14px] font-semibold text-mute">
							Funds are on Kamino. Recall to bring USDC back to
							the pool wallet.
						</p>
						<div class="mt-4">
							<Button loading={busy} onclick={onrecall}>
								Recall funds
							</Button>
						</div>
					{:else}
						<p class="text-[14px] font-semibold text-mute">
							Only {creatorDisplayName}, the creator, can recall
							funds from Kamino.
						</p>
					{/if}
				</section>
			{:else if subTab === "use-yield"}
				<section class="rounded-[24px] bg-surface p-5 text-center">
					<p class="text-[15px] font-extrabold">
						Use yield for an expense
					</p>
					<p class="mt-2 text-[13px] font-semibold text-mute">
						{#if view.phase === "deployed"}
							Recall from Kamino first. Yield can only be applied
							when funds are in the pool wallet.
						{:else if !view.isCreator}
							Only {creatorDisplayName}, the creator, can use
							yield for an expense.
						{:else}
							Coming next — apply pool yield toward a logged
							expense.
						{/if}
					</p>
					{#if view.isCreator && view.phase === "idle" && onuseyield}
						<div class="mt-4">
							<Button loading={busy} onclick={onuseyield}>
								Use yield
							</Button>
						</div>
					{/if}
				</section>
			{:else if subTab === "close"}
				<section class="rounded-[24px] bg-surface p-5 text-center">
					<p class="text-[15px] font-extrabold">Close group</p>
					<p class="mt-2 text-[13px] font-semibold text-mute">
						{#if !view.isCreator}
							Only {creatorDisplayName}, the creator, can close
							the group.
						{:else if view.phase === "deployed"}
							Recall funds from Kamino before closing.
						{:else}
							Closing stops new expenses and opens withdrawals of
							pool shares.
						{/if}
					</p>
					{#if view.isCreator && view.phase === "idle" && onclosegroup}
						<div class="mt-4">
							<Button
								variant="secondary"
								loading={busy}
								onclick={onclosegroup}
							>
								Close group
							</Button>
						</div>
					{/if}
				</section>
			{/if}
			<!-- subTab === 'deposit': no inline form — use footer Deposit button -->
		</div>

		<!-- Deposits list -->
		<section class="mx-5 mt-5">
			<p class="mb-2 text-[13px] font-extrabold text-mute">
				Deposits
				{#if depositors.length > 0}
					<span class="text-mute/70">
						· {depositors.length} members
					</span>
				{/if}
			</p>

			{#if depositors.length === 0}
				<div class="rounded-[22px] bg-surface px-4 py-6 text-center">
					<p class="text-[14px] font-extrabold">No deposits yet</p>
					<p class="mt-1 text-[13px] font-semibold text-mute">
						Be the first to add USDC while the pool is idle.
					</p>
				</div>
			{:else}
				<ul class="flex flex-col gap-2">
					{#each visibleDepositors as d (d.wallet)}
						<li
							class="flex items-center gap-3 rounded-[22px] bg-surface px-3.5 py-3"
						>
							<span
								class="grid size-11 shrink-0 place-items-center rounded-full grad-brand font-display text-sm font-semibold text-white"
							>
								{d.displayName[0]?.toUpperCase() ?? "?"}
							</span>
							<span class="min-w-0 flex-1">
								<span
									class="block truncate text-[15px] font-extrabold"
								>
									{d.displayName}
									{#if d.isYou}
										<span class="text-mute"> · You</span>
									{:else if d.isCreator}
										<span class="text-mute">
											· Creator
										</span>
									{/if}
								</span>
								<span class="text-[12px] font-bold text-mute">
									{d.pct.toFixed(1)}% of pool
								</span>
							</span>
							<span
								class="shrink-0 font-display text-[15px] font-semibold tabular-nums"
							>
								{formatUsdc(d.principal)}
							</span>
						</li>
					{/each}
				</ul>
				{#if depositors.length > 3}
					<button
						type="button"
						class="mt-2 w-full text-center text-[13px] font-extrabold text-mute"
						onclick={() => (showAllDepositors = !showAllDepositors)}
					>
						{showAllDepositors ? "Show less" : "See all"}
					</button>
				{/if}
			{/if}
		</section>

		<!-- Footer CTAs — no amount field -->
		<div class="mx-5 mt-6 flex flex-col gap-2.5">
			{#if view.phase === "idle"}
				{#if view.isCreator && (view.poolAtaAmount > 0 || view.totalValue > 0)}
					<button
						type="button"
						class="h-12 w-full rounded-[18px] bg-primary text-[15px] font-extrabold text-[#06201E] shadow-[0_4px_0_#0A101C] disabled:opacity-50"
						disabled={busy}
						onclick={ondeploy}
					>
						Deploy to Kamino
					</button>
				{/if}
				<button
					type="button"
					class="h-12 w-full rounded-[18px] bg-[#1F2C47] text-[15px] font-extrabold text-ink shadow-[0_3px_0_#0A101C] disabled:opacity-50"
					disabled={busy}
					onclick={onDepositClick}
				>
					Deposit
				</button>
				{#if view.isCreator}
					<p class="text-center text-[12px] font-bold text-mute">
						Creator controls · only you can deploy, recall, use
						yield and close
					</p>
				{:else}
					<p class="text-center text-[12px] font-bold text-mute">
						Only {creatorDisplayName}, the creator, can deploy funds
						to Kamino.
					</p>
				{/if}
			{:else if view.phase === "deployed"}
				{#if view.isCreator}
					<button
						type="button"
						class="h-12 w-full rounded-[18px] bg-primary text-[15px] font-extrabold text-[#06201E] shadow-[0_4px_0_#0A101C] disabled:opacity-50"
						disabled={busy}
						onclick={onrecall}
					>
						Recall funds
					</button>
				{/if}
				<button
					type="button"
					class="h-12 w-full rounded-[18px] bg-[#1F2C47] text-[15px] font-extrabold text-ink/40 shadow-[0_3px_0_#0A101C]"
					disabled
				>
					Deposit
				</button>
				<p class="text-center text-[12px] font-bold text-mute">
					{#if view.isCreator}
						Deposits reopen after the pool is recalled
					{:else}
						Only {creatorDisplayName}, the creator, can recall funds
						from Kamino.
					{/if}
				</p>
			{/if}
		</div>
	{/if}
</div>
