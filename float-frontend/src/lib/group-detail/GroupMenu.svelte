<script lang="ts">
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import Link from '@lucide/svelte/icons/link';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import DoorOpen from '@lucide/svelte/icons/door-open';
	import Check from '@lucide/svelte/icons/check';
	import { explorerAddress } from './pool-proof.ts';

	interface Props {
		open: boolean;
		/** Anchor: the ellipsis button element (for positioning). */
		anchorEl?: HTMLElement | null;
		groupName: string;
		groupPubkey: string;
		creator: string;
		isCreator: boolean;
		onclose: () => void;
		/** Optional: called after close-group is chosen (creator). */
		onclosegroup?: () => void;
	}

	let {
		open,
		anchorEl = null,
		groupName,
		groupPubkey,
		creator,
		isCreator,
		onclose,
		onclosegroup
	}: Props = $props();

	let copied = $state(false);
	let menuEl = $state<HTMLDivElement | null>(null);
	let pos = $state({ top: 0, right: 0 });

	const inviteUrl = $derived.by(() => {
		if (typeof window === 'undefined') return '';
		const q = new URLSearchParams({ creator, name: groupName });
		return `${window.location.origin}/groups/join?${q.toString()}`;
	});

	const shareText = $derived(
		`Join "${groupName}" on Float — split expenses and optionally earn on the pool.\n${inviteUrl}`
	);

	$effect(() => {
		if (!open) {
			copied = false;
			return;
		}
		// Position under the ellipsis, flush to the right edge of the header.
		const a = anchorEl;
		if (a) {
			const r = a.getBoundingClientRect();
			pos = {
				top: r.bottom + 8,
				right: Math.max(12, window.innerWidth - r.right)
			};
		} else {
			pos = { top: 72, right: 20 };
		}
	});

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
	}

	async function inviteFriends() {
		try {
			if (navigator.share) {
				await navigator.share({
					title: `Join ${groupName} on Float`,
					text: shareText,
					url: inviteUrl
				});
			} else if (navigator.clipboard) {
				await navigator.clipboard.writeText(shareText);
				copied = true;
				setTimeout(() => (copied = false), 1600);
				return; // keep menu open briefly so user sees "Copied"
			}
		} catch {
			/* user cancelled share */
		}
		onclose();
	}

	async function copyLink() {
		try {
			await navigator.clipboard?.writeText(inviteUrl);
			copied = true;
			setTimeout(() => {
				copied = false;
				onclose();
			}, 900);
		} catch {
			onclose();
		}
	}

	function viewExplorer() {
		const url = explorerAddress(groupPubkey, 'devnet');
		window.open(url, '_blank', 'noopener,noreferrer');
		onclose();
	}

	function closeGroup() {
		onclose();
		onclosegroup?.();
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
	<!-- Backdrop -->
	<button
		type="button"
		class="fixed inset-0 z-40 bg-[#050910]/45"
		aria-label="Close menu"
		onclick={onclose}
	></button>

	<!-- Floating card -->
	<div
		bind:this={menuEl}
		role="menu"
		aria-label="Group menu"
		class="fixed z-50 w-[min(280px,calc(100vw-24px))] overflow-hidden rounded-[22px] border border-raised-2/80 bg-surface shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
		style="top: {pos.top}px; right: {pos.right}px;"
	>
		<!-- Invite -->
		<button
			type="button"
			role="menuitem"
			class="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-raised/80"
			onclick={() => void inviteFriends()}
		>
			<span
				class="grid size-10 shrink-0 place-items-center rounded-[14px] bg-primary/15 text-primary"
			>
				<UserPlus size={18} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<span class="min-w-0 flex-1">
				<span class="block text-[14px] font-extrabold text-ink">Invite friends</span>
				<span class="block text-[12px] font-semibold text-mute">Share a join link</span>
			</span>
		</button>

		<!-- Copy link -->
		<button
			type="button"
			role="menuitem"
			class="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-raised/80"
			onclick={() => void copyLink()}
		>
			<span
				class="grid size-10 shrink-0 place-items-center rounded-[14px] bg-raised text-ink"
			>
				{#if copied}
					<Check size={18} strokeWidth={2.4} class="text-primary" aria-hidden="true" />
				{:else}
					<Link size={18} strokeWidth={2.2} aria-hidden="true" />
				{/if}
			</span>
			<span class="min-w-0 flex-1">
				<span class="block text-[14px] font-extrabold text-ink">
					{copied ? 'Copied' : 'Copy invite link'}
				</span>
				<span class="block truncate text-[12px] font-semibold text-mute">
					{copied ? 'Ready to paste' : 'For any chat or notes'}
				</span>
			</span>
		</button>

		<!-- Explorer -->
		<button
			type="button"
			role="menuitem"
			class="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-raised/80"
			onclick={viewExplorer}
		>
			<span
				class="grid size-10 shrink-0 place-items-center rounded-[14px] bg-raised text-ink"
			>
				<ExternalLink size={18} strokeWidth={2.2} aria-hidden="true" />
			</span>
			<span class="min-w-0 flex-1">
				<span class="block text-[14px] font-extrabold text-ink">View on Explorer</span>
				<span class="block text-[12px] font-semibold text-mute">Group account · Devnet</span>
			</span>
		</button>

		{#if isCreator}
			<div class="mx-3.5 h-px bg-raised-2/70" role="separator"></div>

			<button
				type="button"
				role="menuitem"
				class="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-coral/10"
				onclick={closeGroup}
			>
				<span
					class="grid size-10 shrink-0 place-items-center rounded-[14px] bg-coral/15 text-coral"
				>
					<DoorOpen size={18} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-[14px] font-extrabold text-coral">Close group</span>
					<span class="block text-[12px] font-semibold text-mute">
						Recall funds first if the pool is on Kamino
					</span>
				</span>
			</button>
		{/if}
	</div>
{/if}