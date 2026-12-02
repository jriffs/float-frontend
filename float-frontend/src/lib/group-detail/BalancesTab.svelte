<script lang="ts">
	import Sparkles from "@lucide/svelte/icons/sparkles";
	import Check from "@lucide/svelte/icons/check";
	import Link from "@lucide/svelte/icons/link";
	import Button from "#lib/components/ui/Button.svelte";
	import {
		formatUsdc,
		formatYield,
		balanceTone,
	} from "#lib/groups/format.ts";
	import type { GroupDetail, DetailMember } from "./types";

	interface Props {
		detail: GroupDetail;
		showSettled: boolean;
		ontoggleSettled: () => void;
		onnudge: (m: DetailMember) => void;
		onsettle: (m: DetailMember) => void;
		onaddexpense: () => void;
		onsettleup: () => void;
		oninvite: () => void;
		onwithdraw: () => void;
	}

	let {
		detail,
		showSettled,
		ontoggleSettled,
		onnudge,
		onsettle,
		onaddexpense,
		onsettleup,
		oninvite,
		onwithdraw,
	}: Props = $props();

	const shim =
		"animate-shimmer bg-[linear-gradient(90deg,var(--color-raised)_25%,var(--color-raised-2)_50%,var(--color-raised)_75%)] bg-[length:200%_100%]";

	const openMembers = $derived(
		detail.members.filter((m) => m.netVsYou !== 0),
	);
	const settledMembers = $derived(
		detail.members.filter((m) => m.netVsYou === 0),
	);
	const visible = $derived(
		showSettled ? [...openMembers, ...settledMembers] : openMembers,
	);

	const isEmpty = $derived(
		detail.status === "active" &&
			detail.members.every((m) => m.netVsYou === 0) &&
			detail.myBalance === 0 &&
			detail.memberCount <= 1,
	);

	const isEveryoneEven = $derived(
		detail.status === "active" &&
			!isEmpty &&
			detail.myBalance === 0 &&
			openMembers.length === 0,
	);

	const netClass = $derived.by(() => {
		const t = balanceTone(detail.myBalance);
		return t === "mint"
			? "text-mint"
			: t === "coral"
				? "text-coral"
				: "text-mute";
	});
</script>

<!-- Closed banner -->
{#if detail.status === "closed"}
	<div class="mx-5 mt-3 rounded-[18px] bg-raised px-4 py-3 text-center">
		<p class="text-[13px] font-extrabold text-mute">
			Group closed · expenses are read-only
		</p>
	</div>
{/if}

<!-- Balance hero -->
<section class="mx-5 mt-4 rounded-[28px] bg-surface p-5">
	<p class="text-[12px] font-extrabold tracking-[0.06em] text-mute">
		YOUR BALANCE
	</p>
	<p
		class={[
			"mt-1 font-display text-[36px] font-semibold tabular-nums leading-none",
			netClass,
		]}
	>
		{formatUsdc(detail.myBalance)}
	</p>
	{#if detail.myBalance !== 0}
		<p class="mt-2 text-[13px] font-semibold text-mute">
			{#if detail.owedToYou > 0}
				<span class="text-mint">
					Owed to you {formatUsdc(detail.owedToYou)}
				</span>
			{/if}
			{#if detail.owedToYou > 0 && detail.youOwe > 0}
				<span class="text-mute"> · </span>
			{/if}
			{#if detail.youOwe > 0}
				<span class="text-coral">
					You owe {formatUsdc(-detail.youOwe)}
				</span>
			{/if}
		</p>
	{/if}
</section>

<!-- Pool earning chip (active + earning) -->
{#if detail.poolEarning}
	<div
		class="mx-5 mt-3 flex items-center gap-3 rounded-[22px] bg-surface px-4 py-3"
	>
		<span
			class="grid size-10 place-items-center rounded-2xl grad-yield text-white"
		>
			<Sparkles size={20} strokeWidth={2.4} aria-hidden="true" />
		</span>
		<div class="min-w-0 flex-1 text-left">
			<p class="text-[11px] font-extrabold tracking-[0.06em] text-amber">
				POOL EARNING · EST.
			</p>
			<p class="font-display text-lg font-semibold tabular-nums text-ink">
				{formatYield(detail.estYield)}
			</p>
		</div>
		<span class="text-right text-[12px] font-bold text-mute">
			Deployed<br />to Kamino
		</span>
	</div>
{/if}

<!-- Pool share ready (closed) -->
{#if detail.status === "closed" && detail.poolShareReady}
	<div class="mx-5 mt-3 rounded-[22px] bg-surface p-4">
		<p class="text-[15px] font-extrabold">Your pool share is ready</p>
		<p class="mt-1 text-[13px] font-semibold text-mute">
			Withdraw your principal and yield
		</p>
		<div class="mt-3">
			<Button onclick={onwithdraw}>Withdraw your share</Button>
		</div>
	</div>
{/if}

<!-- Body states -->
{#if isEmpty}
	<!-- Title -->
	<div class="px-7 pt-[22px] text-center">
		<h2 class="font-display text-[28px] font-semibold">No expenses yet</h2>
		<p class="mt-1.5 text-[15px] font-semibold leading-snug text-mute">
			Add the first one and everyone sees who owes what.
		</p>
	</div>

	<!-- Shimmer placeholder rows (design-accurate empty list) -->
	<div class="mx-5 mt-5 flex flex-col gap-2" aria-hidden="true">
		{#each [1, 2] as _}
			<div
				class="flex items-center gap-3 rounded-[24px] bg-surface px-3.5 py-3 opacity-55"
			>
				<div class={["size-10 shrink-0 rounded-[14px]", shim]}></div>
				<div class="flex flex-1 flex-col gap-2">
					<div class={["h-3.5 w-[130px] rounded-lg", shim]}></div>
					<div class={["h-2.5 w-[90px] rounded-md", shim]}></div>
				</div>
				<div class={["h-[18px] w-14 rounded-lg", shim]}></div>
			</div>
		{/each}
	</div>

	<!-- Oval “Only you so far” + Invite card -->
	<div
		class="mx-5 mt-4 flex items-center gap-3 rounded-[24px] bg-surface px-4 py-3.5"
	>
		<span
			class="grid size-[34px] shrink-0 place-items-center rounded-full grad-brand text-[12px] font-extrabold text-white"
		>
			Y
		</span>
		<p class="min-w-0 flex-1 text-[13px] font-bold text-mute">
			Only you so far
		</p>
		<button
			type="button"
			class="inline-flex h-[34px] items-center gap-1.5 rounded-xl bg-raised px-3.5 text-[13px] font-extrabold text-ink shadow-[0_3px_0_var(--color-sink)] active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-sink)]"
			onclick={oninvite}
		>
			<Link size={14} strokeWidth={2.2} aria-hidden="true" />
			Invite friends
		</button>
	</div>
{:else if isEveryoneEven}
	<div
		class="relative flex flex-1 flex-col items-center justify-center px-8 text-center" style="min-height: 300px;"
	>
		<!-- Confetti bits (bob) -->
		<span
			class="pointer-events-none absolute left-[50px] top-10 size-3 animate-bob rounded-[3px] bg-primary"
			style="transform: rotate(20deg); animation-delay: 0s"
			aria-hidden="true"
		></span>
		<span
			class="pointer-events-none absolute right-10 top-[70px] size-2.5 animate-bob rounded-full bg-blush"
			style="animation-delay: -1s"
			aria-hidden="true"
		></span>
		<span
			class="pointer-events-none absolute bottom-16 left-16 size-2.5 animate-bob rounded-full bg-grape"
			style="animation-delay: -2s"
			aria-hidden="true"
		></span>
		<span
			class="pointer-events-none absolute bottom-12 right-8 h-1.5 w-3 animate-bob rounded-[3px] bg-mint"
			style="animation-delay: 0s"
			aria-hidden="true"
		></span>

		<!-- Floating check tile -->
		<span
			class="grid size-[88px] animate-bob place-items-center rounded-[30px] grad-brand text-white"
			aria-hidden="true"
		>
			<Check size={44} strokeWidth={2.6} />
		</span>

		<h2 class="mt-5 font-display text-[30px] font-semibold">
			Everyone is even
		</h2>
		<p
			class="mt-1.5 max-w-xs text-[15px] font-semibold leading-snug text-mute"
		>
			Nothing to settle. Add an expense when something comes up.
		</p>
	</div>
{:else}
	<section class="mx-5 mt-6">
		<p class="mb-3 text-[13px] font-extrabold text-mute">
			{detail.status === "closed" ? "Still to settle" : "Who owes who"}
		</p>
		<ul class="flex flex-col gap-2.5">
			{#each visible as m (m.wallet)}
				{@const owesYou = m.netVsYou > 0}
				{@const settled = m.netVsYou === 0}
				<li
					class="flex items-center gap-3 rounded-[22px] bg-surface px-3.5 py-3"
				>
					<span
						class="grid size-11 shrink-0 place-items-center rounded-full grad-brand font-display text-sm font-semibold text-white"
					>
						{m.displayName[0]?.toUpperCase() ?? "?"}
					</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate text-[15px] font-extrabold">
							{m.displayName}
						</span>
						<span class="text-[12px] font-bold text-mute">
							{#if settled}
								settled
							{:else if owesYou}
								owes you
							{:else}
								you owe
							{/if}
						</span>
					</span>
					<span class="shrink-0 text-right">
						<p
							class={[
								"font-display text-[16px] font-semibold tabular-nums",
								settled
									? "text-mute"
									: owesYou
										? "text-mint"
										: "text-coral",
							]}
						>
							{formatUsdc(m.netVsYou)}
						</p>
						{#if !settled && detail.status !== "closed"}
							<button
								type="button"
								class="mt-0.5 text-[12px] font-extrabold text-primary"
								onclick={() =>
									owesYou ? onnudge(m) : onsettle(m)}
							>
								{owesYou ? "Nudge" : "Settle"}
							</button>
						{:else if !settled && detail.status === "closed"}
							<button
								type="button"
								class="mt-0.5 text-[12px] font-extrabold text-primary"
								onclick={() =>
									owesYou ? onnudge(m) : onsettle(m)}
							>
								{owesYou ? "Nudge" : "Settle"}
							</button>
						{/if}
					</span>
				</li>
			{/each}
		</ul>

		{#if detail.settledCount > 0 && openMembers.length > 0}
			<button
				type="button"
				class="mt-3 w-full text-center text-[13px] font-extrabold text-mute"
				onclick={ontoggleSettled}
			>
				{showSettled
					? "Hide settled"
					: `Show settled (${detail.settledCount})`}
			</button>
		{/if}

		{#if detail.status === "closed"}
			<p class="mt-4 text-center text-[12px] font-semibold text-mute">
				Debts can still be settled after a group closes.
			</p>
		{/if}
	</section>
{/if}

<div class="flex-1"></div>

<!-- Footer actions -->
<div class="mx-5 mb-3 flex gap-2.5 pt-4">
	{#if detail.status === "closed"}
		<!-- Withdraw already shown above when share ready; keep settle path via rows -->
		{#if !detail.poolShareReady}
			<Button onclick={onaddexpense} disabled>Add expense</Button>
		{/if}
	{:else if isEmpty}
		<Button onclick={onaddexpense}>Add expense</Button>
	{:else if isEveryoneEven}
		<Button onclick={onaddexpense}>Add expense</Button>
	{:else}
		<Button class="flex-1" onclick={onaddexpense}>Add expense</Button>
		<Button class="flex-1" variant="secondary" onclick={onsettleup}>
			Settle up
		</Button>
	{/if}
</div>
