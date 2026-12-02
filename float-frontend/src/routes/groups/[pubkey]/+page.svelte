<!-- Screen 6 — Group detail (Balances). UI-complete mock. -->
<script lang="ts">
	import { onMount } from "svelte";
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import ChevronLeft from "@lucide/svelte/icons/chevron-left";
	import Ellipsis from "@lucide/svelte/icons/ellipsis";
	import CircleAlert from "@lucide/svelte/icons/circle-alert";
	import IconButton from "#lib/components/ui/IconButton.svelte";
	import Button from "#lib/components/ui/Button.svelte";
	import StatusCard from "#lib/components/ui/StatusCard.svelte";
	import BottomNav from "#lib/components/nav/BottomNav.svelte";
	import { getWalletContext } from "#lib/wallet/wallet.svelte.ts";
	import { loadGroupDetail } from "#lib/group-detail/load.ts";
	import type {
		DetailLoadState,
		DetailTab,
		DetailMember,
		GroupDetail,
	} from "#lib/group-detail/types.ts";
	import LoadingView from "#lib/group-detail/LoadingView.svelte";
	import BalancesTab from "#lib/group-detail/BalancesTab.svelte";
	import NudgeSheet from "#lib/group-detail/NudgeSheet.svelte";
	import { loadGroupHistory } from "#lib/group-detail/history.ts";
	import type { HistoryLoadState } from "#lib/group-detail/types.ts";
	import HistoryTab from "#lib/group-detail/HistoryTab.svelte";
	import {
		loadPoolView,
		type PoolLoadState,
	} from "#lib/group-detail/pool.ts";
	import PoolTab from "#lib/group-detail/PoolTab.svelte";
	import DepositSheet from "#lib/group-detail/DepositSheet.svelte";
	import DeploySheet from "#lib/group-detail/DeploySheet.svelte";
	import RecallSheet from "#lib/group-detail/RecallSheet.svelte";
	import CloseSheet from "#lib/group-detail/CloseSheet.svelte";
	import WithdrawSheet from "#lib/group-detail/WithdrawSheet.svelte";
	import GroupMenu from "#lib/group-detail/GroupMenu.svelte";
	import {
		enablePool,
		depositToPool,
		withdrawFromPool,
		closeGroup,
	} from "#lib/program/client.ts";
	import { mapProgramError } from "#lib/program/errors.ts";
	import { PublicKey } from "@solana/web3.js";
	import {
		deployToKamino,
		recallFromKamino,
		harvestYield,
	} from "#lib/program/client.ts";
	import {
		saveLastDeploySig,
		loadLastDeploySig,
		explorerAddress,
		explorerTx,
	} from "#lib/group-detail/pool-proof.ts";
	import { savePoolResult } from "#lib/group-detail/pool-result.ts";
	import { formatUsdc } from "#lib/groups/format.ts";

	const wallet = getWalletContext();
	const pubkey = $derived(page.params.pubkey ?? "");

	let LoadState = $state<DetailLoadState>({ status: "loading" });
	let tab = $state<DetailTab>("balances");
	let showSettled = $state(false);

	let nudgeOpen = $state(false);
	let nudgePeer = $state<DetailMember | null>(null);

	let historyState = $state<HistoryLoadState>({ status: "loading" });
	let historyLoaded = $state(false);

	let poolState = $state<PoolLoadState>({ status: "loading" });
	let poolBusy = $state(false);
	let poolError = $state<string | null>(null);

	let depositOpen = $state(false);
	let deployOpen = $state(false);
	let recallOpen = $state(false);
	let walletUsdcMinor = $state<number | null>(null);

	let menuOpen = $state(false);
	let menuAnchor = $state<HTMLElement | null>(null);

	let closeOpen = $state(false);
	let withdrawOpen = $state(false);

	const detail = $derived(
		LoadState.status === "ready" || LoadState.status === "meta-degraded"
			? LoadState.detail
			: null,
	);

	onMount(() => {
		// existing wallet + tab query…
		const q = page.url.searchParams.get("tab");
		if (q === "pool" || q === "history" || q === "balances") tab = q;
		if (page.url.searchParams.get("withdraw") === "1") {
			tab = "pool";
			// after pool loads:
			void loadPool().then(() => {
				withdrawOpen = true;
			});
		}
		void reload();
	});

	async function reload() {
		if (!wallet.address) {
			await goto(resolve("/"), { replaceState: true });
			return;
		}
		LoadState = { status: "loading" };
		LoadState = await loadGroupDetail(pubkey, wallet.address);
	}

	async function loadHistory() {
		if (!wallet.address) return;
		historyState = { status: "loading" };
		historyState = await loadGroupHistory(pubkey, wallet.address);
		historyLoaded = true;
	}

	// Lazy-load when user opens the tab
	$effect(() => {
		if (tab === "history" && wallet.address) {
			void loadHistory();
		}
	});

	async function loadPool() {
		if (!wallet.address) return;
		poolState = { status: "loading" };
		poolError = null;
		poolState = await loadPoolView(pubkey, wallet.address);
	}

	$effect(() => {
		if (tab === "pool" && wallet.address) {
			void loadPool();
		}
	});
	let lastDeploySig = $state<string | null>(null);

	$effect(() => {
		if (tab === "pool" && pubkey) {
			lastDeploySig = loadLastDeploySig(pubkey)?.signature ?? null;
		}
	});

	function openDeposit() {
		poolError = null;
		depositOpen = true;
	}
	function openDeploy() {
		poolError = null;
		deployOpen = true;
	}
	function openRecall() {
		poolError = null;
		recallOpen = true;
	}

	function openCloseGroup() {
		poolError = null;
		closeOpen = true;
		// Prefer pool tab data; if not loaded yet, load then open
		if (poolState.status !== "ready") {
			tab = "pool";
			void loadPool().then(() => {
				closeOpen = true;
			});
		}
	}

	async function onEnablePool() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;
		poolBusy = true;
		poolError = null;
		try {
			await enablePool({ adapter: ad, groupName: v.groupName });
			await loadPool();
			await reload(); // refresh group.poolEnabled on balances
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	async function onDeposit(major: number) {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;

		const amountMinor = Math.round(major * 1_000_000);
		const depositTo = v.myPrincipal + amountMinor;
		let shareTo = 0;
		if (v.totalShares === 0 || v.totalValue === 0) {
			shareTo = amountMinor > 0 ? 100 : 0;
		} else {
			const price = v.totalValue / v.totalShares;
			const newShares = amountMinor / price;
			shareTo =
				((v.myShares + newShares) / (v.totalShares + newShares)) * 100;
		}
		const poolTotal = v.totalValue + amountMinor;

		poolBusy = true;
		poolError = null;
		try {
			await depositToPool({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
				amount: amountMinor,
			});
			savePoolResult({
				kind: "deposit",
				groupPubkey: v.groupPubkey,
				amountMinor,
				depositTo,
				shareTo,
				poolTotal,
			});
			depositOpen = false;
			await goto(
				resolve("/groups/[pubkey]/pool/deposit-ok", {
					pubkey: v.groupPubkey,
				}),
			);
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	async function onWithdraw() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;
		poolBusy = true;
		poolError = null;
		try {
			await withdrawFromPool({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
			});
			await loadPool();
		} catch (e) {
			poolError = mapProgramError(e).message;
		} finally {
			poolBusy = false;
		}
	}

	async function onDeploy() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;

		const amountMinor = v.totalValue;
		poolBusy = true;
		poolError = null;
		try {
			const { signature } = await deployToKamino({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
			});
			saveLastDeploySig(v.groupPubkey, signature);
			lastDeploySig = signature;
			savePoolResult({
				kind: "deploy",
				groupPubkey: v.groupPubkey,
				amountMinor,
				tx: signature,
			});
			deployOpen = false;
			await goto(
				resolve("/groups/[pubkey]/pool/deploy-ok", {
					pubkey: v.groupPubkey,
				}),
			);
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	async function onRecall() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;

		const amountMinor = v.totalValue;
		const yieldMinor = Math.max(0, v.totalValue - v.totalPrincipal);
		poolBusy = true;
		poolError = null;
		try {
			await recallFromKamino({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
			});
			savePoolResult({
				kind: "recall",
				groupPubkey: v.groupPubkey,
				amountMinor,
				yieldMinor,
			});
			recallOpen = false;
			await goto(
				resolve("/groups/[pubkey]/pool/recall-ok", {
					pubkey: v.groupPubkey,
				}),
			);
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	async function onHarvest() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;

		if (v.isDeployed || v.phase === "deployed") {
			poolError =
				"Refresh pool value is only available when funds are in the pool (not on Kamino). Recall first.";
			return;
		}
		if (v.phase !== "idle") {
			poolError =
				"Refresh pool value is only available when the pool is idle.";
			return;
		}

		poolBusy = true;
		poolError = null;
		try {
			await harvestYield({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
			});
			await loadPool();
		} catch (e) {
			poolError = mapProgramError(e).message;
		} finally {
			poolBusy = false;
		}
	}

	async function onCloseGroup() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;
		if (!v.isCreator) {
			poolError = "Only the creator can close the group.";
			throw new Error(poolError);
		}
		if (v.phase === "deployed") {
			// Should be blocked UI, not this path
			poolError = "Recall funds from Kamino before closing.";
			throw new Error(poolError);
		}
		if (unsettledLines.length > 0) {
			poolError = "Settle all balances before closing the group.";
			throw new Error(poolError);
		}

		poolBusy = true;
		poolError = null;
		try {
			const { signature } = await closeGroup({
				adapter: ad,
				groupName: v.groupName,
				poolEnabled: v.poolEnabled,
			});
			savePoolResult({
				kind: "close",
				groupPubkey: v.groupPubkey,
				groupName: v.groupName,
				poolTotal: v.totalValue,
				myShare: v.myValue,
				depositorCount: v.depositors?.length ?? 0,
				openBalanceCount: unsettledLines.length,
				tx: signature,
			});
			closeOpen = false;
			await goto(
				resolve("/groups/[pubkey]/pool/close-ok", {
					pubkey: v.groupPubkey,
				}),
			);
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	async function onWithdrawShare() {
		const ad = wallet.getActiveAdapter();
		const v = poolState.status === "ready" ? poolState.view : null;
		if (!ad || !v) return;

		const received = v.myValue;
		const y = Math.max(0, v.myValue - v.myPrincipal);
		const remaining = Math.max(0, v.totalValue - v.myValue);

		poolBusy = true;
		poolError = null;
		try {
			const { signature } = await withdrawFromPool({
				adapter: ad,
				creator: new PublicKey(v.creator),
				groupName: v.groupName,
			});
			savePoolResult({
				kind: "withdraw",
				groupPubkey: v.groupPubkey,
				receivedMinor: received,
				yieldMinor: y,
				poolRemaining: remaining,
				tx: signature,
			});
			withdrawOpen = false;
			await goto(
				resolve("/groups/[pubkey]/pool/withdraw-ok", {
					pubkey: v.groupPubkey,
				}),
			);
		} catch (e) {
			poolError = mapProgramError(e).message;
			throw e;
		} finally {
			poolBusy = false;
		}
	}

	function back() {
		void goto(resolve("/groups"));
	}

	function openNudge(m: DetailMember) {
		nudgePeer = m;
		nudgeOpen = true;
	}

	function closeNudge() {
		nudgeOpen = false;
		nudgePeer = null;
	}

	/** Placeholders until Add Expense / Settle screens exist. */
	function toastSoon(label: string) {
		// Keep CTAs live without navigating to missing routes.
		console.info(`[float] ${label} — screen not built yet`);
	}

	function inviteFriends() {
		if (!detail) return;
		const q = new URLSearchParams({
			creator: detail.creator,
			name: detail.name,
		});
		const url = `${window.location.origin}/groups/join?${q.toString()}`;
		void navigator.clipboard?.writeText(url);
		toastSoon("Invite link copied");
	}

	const unsettledLines = $derived.by(() => {
		if (!detail) return [];
		return detail.members
			.filter((m) => m.netVsYou !== 0)
			.map((m) => {
				if (m.netVsYou > 0) {
					return {
						label: `${m.displayName} owes`,
						amountMinor: m.netVsYou,
					};
				}
				return {
					label: `you owe ${m.displayName}`,
					amountMinor: Math.abs(m.netVsYou),
				};
			});
	});

	const withdrawDebtNote = $derived.by(() => {
		if (!detail) return null;
		const debts = detail.members.filter((m) => m.netVsYou < 0);
		if (debts.length === 0) return null;
		const parts = debts.map(
			(m) =>
				`${m.displayName} ${formatUsdc(Math.abs(m.netVsYou), { signed: false })}`,
		);
		return `You still owe ${parts.join(" · ")}. Withdrawing does not settle it, so settle it separately.`;
	});
</script>

{#if LoadState.status === "loading"}
	<LoadingView />
{:else if LoadState.status === "error"}
	<main
		class="flex min-h-dvh flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]"
	>
		<header
			class="flex items-center gap-3 px-5 pt-[max(20px,env(safe-area-inset-top))]"
		>
			<IconButton label="Back" onclick={back}>
				<ChevronLeft size={20} aria-hidden="true" />
			</IconButton>
		</header>
		<div class="mx-5 mt-6 rounded-[28px] bg-surface p-[22px]">
			<StatusCard
				icon={CircleAlert}
				title="Could not load balances"
				body={LoadState.message}
			>
				{#snippet actions()}
					<Button onclick={() => void reload()}>Try again</Button>
					<Button variant="secondary" onclick={back}>
						Back to groups
					</Button>
				{/snippet}
			</StatusCard>
		</div>
	</main>
{:else if detail}
	<main class="flex min-h-dvh flex-col">
		<header
			class="flex items-center gap-3 px-5 pt-[max(20px,env(safe-area-inset-top))]"
		>
			<IconButton label="Back" onclick={back}>
				<ChevronLeft size={20} aria-hidden="true" />
			</IconButton>
			<div class="min-w-0 flex-1">
				<h1 class="truncate font-display text-[20px] font-semibold">
					{detail.name}
				</h1>
				<p class="text-[12px] font-bold text-mute">
					{detail.memberCount}
					{detail.memberCount === 1 ? "member" : "friends"}
				</p>
			</div>
			<div class="relative" bind:this={menuAnchor}>
				<IconButton
					label="Group menu"
					onclick={() => (menuOpen = !menuOpen)}
				>
					<Ellipsis size={20} aria-hidden="true" />
				</IconButton>
			</div>
		</header>

		{#if LoadState.status === "meta-degraded"}
			<div
				class="mx-5 mt-3 rounded-[16px] bg-amber/13 px-3.5 py-2.5 text-[12px] font-semibold text-amber"
				role="status"
			>
				Notes and receipts unavailable right now
				<button
					type="button"
					class="ml-2 font-extrabold underline"
					onclick={() => void reload()}
				>
					Retry
				</button>
			</div>
		{/if}

		<!-- Tabs -->
		<div
			class="mx-5 mt-4 flex gap-1 rounded-full bg-raised p-1"
			role="tablist"
			aria-label="Group sections"
		>
			{#each [{ id: "balances" as const, label: "Balances" }, { id: "pool" as const, label: "Pool" }, { id: "history" as const, label: "History" }] as t}
				<button
					type="button"
					role="tab"
					aria-selected={tab === t.id}
					class={[
						"flex-1 rounded-full py-2.5 text-[13px] font-extrabold transition-colors",
						tab === t.id
							? "bg-surface text-ink shadow-sm"
							: "text-mute",
					]}
					onclick={() => (tab = t.id)}
				>
					{t.label}
				</button>
			{/each}
		</div>

		{#if tab === "balances"}
			<div class="flex flex-1 flex-col">
				<BalancesTab
					{detail}
					{showSettled}
					ontoggleSettled={() => (showSettled = !showSettled)}
					onnudge={openNudge}
					onsettle={(m) =>
						void goto(
							resolve("/groups/[pubkey]/settle", {
								pubkey: detail.pubkey,
							}) + `?peer=${encodeURIComponent(m.wallet)}`,
						)}
					onaddexpense={() =>
						void goto(
							resolve("/groups/[pubkey]/expense/new", {
								pubkey: detail.pubkey,
							}),
						)}
					onsettleup={() =>
						void goto(
							resolve("/groups/[pubkey]/settle", {
								pubkey: detail.pubkey,
							}),
						)}
					oninvite={inviteFriends}
					onwithdraw={() => toastSoon("Withdraw pool share")}
				/>
			</div>
		{:else if tab === "pool"}
			{#if poolState.status === "loading"}
				<p class="py-16 text-center text-sm font-bold text-mute">
					Loading pool…
				</p>
			{:else if poolState.status === "error"}
				<div class="mx-5 mt-6 rounded-[28px] bg-surface p-[22px]">
					<StatusCard
						icon={CircleAlert}
						title="Could not load pool"
						body={poolState.message}
					>
						{#snippet actions()}
							<Button onclick={() => void loadPool()}>
								Try again
							</Button>
						{/snippet}
					</StatusCard>
				</div>
			{:else}
				<PoolTab
					view={poolState.view}
					busy={poolBusy}
					error={poolError}
					lastDeploySignature={lastDeploySig}
					depositors={poolState.status === "ready"
						? (poolState.view.depositors ?? [])
						: []}
					creatorDisplayName={poolState.view.creator}
					onenable={() => void onEnablePool()}
					ondeposit={() => openDeposit()}
					ondeploy={openDeploy}
					onrecall={openRecall}
					onwithdraw={() => {
						poolError = null;
						withdrawOpen = true;
					}}
					onharvest={() => void onHarvest()}
					onverify={() => void loadPool()}
				/>
			{/if}
		{:else if tab === "history"}
			{#if historyState.status === "error"}
				<div class="mx-5 mt-6 rounded-[28px] bg-surface p-[22px]">
					<StatusCard
						icon={CircleAlert}
						title="Could not load history"
						body={historyState.message}
					>
						{#snippet actions()}
							<Button onclick={() => void loadHistory()}>
								Try again
							</Button>
						{/snippet}
					</StatusCard>
				</div>
			{:else}
				<HistoryTab
					items={historyState.status === "ready"
						? historyState.items
						: []}
					metaDegraded={historyState.status === "ready" &&
						historyState.metaDegraded}
					loading={historyState.status === "loading"}
					onretry={() => void loadHistory()}
				/>
			{/if}
		{/if}

		<BottomNav active="groups" />
	</main>

	{#if nudgePeer}
		<NudgeSheet
			open={nudgeOpen}
			groupName={detail.name}
			peerName={nudgePeer.displayName}
			amount={nudgePeer.netVsYou}
			onclose={closeNudge}
		/>
	{/if}
	<GroupMenu
		open={menuOpen}
		anchorEl={menuAnchor}
		groupName={detail.name}
		groupPubkey={detail.pubkey}
		creator={detail.creator}
		isCreator={detail.creator === wallet.address}
		onclose={() => (menuOpen = false)}
		onclosegroup={openCloseGroup}
	/>
	{#if poolState.status === "ready"}
		<DepositSheet
			open={depositOpen}
			view={poolState.view}
			busy={poolBusy}
			error={poolError}
			{walletUsdcMinor}
			onclose={() => {
				depositOpen = false;
				poolError = null;
			}}
			onconfirm={(n) => onDeposit(n)}
		/>
		<DeploySheet
			open={deployOpen}
			view={poolState.view}
			busy={poolBusy}
			error={poolError}
			onclose={() => {
				deployOpen = false;
				poolError = null;
			}}
			onconfirm={() => onDeploy()}
		/>
		<RecallSheet
			open={recallOpen}
			view={poolState.view}
			busy={poolBusy}
			error={poolError}
			yieldMinor={Math.max(
				0,
				poolState.view.totalValue - poolState.view.totalPrincipal,
			)}
			onclose={() => {
				recallOpen = false;
				poolError = null;
			}}
			onconfirm={() => onRecall()}
			/* onuseyield={() => {
				
			}} */
		/>
		<CloseSheet
			open={closeOpen}
			view={poolState.view}
			blocked={poolState.view.phase === "deployed"}
			busy={poolBusy}
			error={poolError}
			depositorCount={poolState.view.depositors?.length ?? 0}
			unsettled={unsettledLines}
			onclose={() => {
				closeOpen = false;
				poolError = null;
			}}
			onconfirm={() => onCloseGroup()}
			onrecall={() => {
				closeOpen = false;
				openRecall(); // your existing recall opener
			}}
		/>

		<WithdrawSheet
			open={withdrawOpen}
			view={poolState.view}
			busy={poolBusy}
			error={poolError}
			walletAddress={wallet.address}
			debtNote={withdrawDebtNote}
			onclose={() => {
				withdrawOpen = false;
				poolError = null;
			}}
			onconfirm={() => onWithdrawShare()}
		/>
	{/if}
{/if}
