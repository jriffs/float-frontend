<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
	import { getAssociatedTokenAddressSync } from '@solana/spl-token';
	import Copy from '@lucide/svelte/icons/copy';
	import Check from '@lucide/svelte/icons/check';
	import Wallet from '@lucide/svelte/icons/wallet';
	import CircleHelp from '@lucide/svelte/icons/circle-help';
	import FileText from '@lucide/svelte/icons/file-text';
	import Sun from '@lucide/svelte/icons/sun';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import LogOut from '@lucide/svelte/icons/log-out';
	import { getWalletContext } from '#lib/wallet/wallet.svelte.ts';
	import { signOutUser } from '#lib/auth/session.ts';
	import {
		getProfile,
		avatarUrl,
		fallbackAvatarGradient,
		displayName,
		shortAddress
	} from '#lib/supabase/profiles.ts';
	import type { Profile } from '#lib/supabase/core.ts';
	import { RPC_URL, USDC_MINT } from '#lib/program/constants.ts';
	import NetworkBadge from '#lib/components/ui/NetworkBadge.svelte';
	import BottomNav from '#lib/components/nav/BottomNav.svelte';
	import DisconnectSheet from '#lib/profile/DisconnectSheet.svelte';
	import { formatUsdc } from '#lib/groups/format.ts';

	const wallet = getWalletContext();

	let profile = $state<Profile | null>(null);
	let loading = $state(true);
	let copied = $state(false);
	let disconnectOpen = $state(false);
	let usdcMinor = $state<number | null>(null);
	let solBalance = $state<number | null>(null);
	/** 'system' | 'dark' | 'light' — stored for future theming */
	let appearance = $state<'system' | 'dark' | 'light'>('system');

	const walletName = $derived(
		wallet.selected?.replace(/Wallet$/i, '') ||
			(wallet.address ? 'Wallet' : 'Not connected')
	);

	onMount(async () => {
		if (!wallet.address) {
			await goto(resolve('/'), { replaceState: true });
			return;
		}
		const saved = localStorage.getItem('float-appearance');
		if (saved === 'system' || saved === 'dark' || saved === 'light') {
			appearance = saved;
		}
		try {
			profile = await getProfile(wallet.address);
		} catch {
			profile = null;
		}
		loading = false;
		void loadBalances();
	});

	async function loadBalances() {
		if (!wallet.address) return;
		try {
			const conn = new Connection(RPC_URL, 'confirmed');
			const owner = new PublicKey(wallet.address);
			const [lamports, ataInfo] = await Promise.all([
				conn.getBalance(owner),
				conn.getTokenAccountBalance(
					getAssociatedTokenAddressSync(USDC_MINT, owner),
					'confirmed'
				).catch(() => null)
			]);
			solBalance = lamports / LAMPORTS_PER_SOL;
			usdcMinor = ataInfo ? Number(ataInfo.value.amount) : 0;
		} catch {
			solBalance = null;
			usdcMinor = null;
		}
	}

	async function copyAddress() {
		if (!wallet.address) return;
		try {
			await navigator.clipboard.writeText(wallet.address);
			copied = true;
			setTimeout(() => (copied = false), 1200);
		} catch {
			/* ignore */
		}
	}

	function setAppearance(next: 'system' | 'dark' | 'light') {
		appearance = next;
		localStorage.setItem('float-appearance', next);
		// App is dark-first today; wire real theme when CSS supports light.
	}

	function openFaucetUsdc() {
		window.open('https://faucet.circle.com/', '_blank', 'noopener,noreferrer');
	}

	function openFaucetSol() {
		window.open('https://faucet.solana.com/', '_blank', 'noopener,noreferrer');
	}

	async function confirmDisconnect() {
		disconnectOpen = false;
		await signOutUser();
		await wallet.disconnect();
		await goto(resolve('/'));
	}
</script>

<main class="flex min-h-dvh flex-col pb-[72px]">
	<header
		class="flex items-center justify-between px-5 pt-[max(22px,env(safe-area-inset-top))]"
	>
		<h1 class="font-display text-[32px] font-semibold tracking-[-0.01em]">Profile</h1>
		<NetworkBadge />
	</header>

	{#if loading}
		<div class="mx-5 mt-4 h-[140px] animate-pulse rounded-[28px] bg-surface"></div>
	{:else if wallet.address}
		<!-- Identity card -->
		<section
			class="mx-5 mt-4 rounded-[28px] p-[18px]"
			style="background: linear-gradient(160deg, #18274A, #131C2E);"
		>
			<div class="flex items-center gap-4">
				{#if avatarUrl(profile)}
					<img
						src={avatarUrl(profile)}
						alt=""
						class="size-20 shrink-0 rounded-full object-cover"
					/>
				{:else}
					<div
						class="grid size-20 shrink-0 place-items-center rounded-full font-display text-[36px] font-semibold text-white"
						style:background={fallbackAvatarGradient(wallet.address)}
					>
						{(profile?.display_name ?? '?')[0]?.toUpperCase()}
					</div>
				{/if}
				<div class="min-w-0">
					<p class="truncate font-display text-[28px] font-semibold leading-tight">
						{displayName(wallet.address, profile)}
					</p>
					{#if profile?.bio}
						<p class="mt-1 text-[13px] font-semibold leading-snug text-mute">
							{profile.bio}
						</p>
					{/if}
				</div>
			</div>

			<div class="mt-4 flex items-center gap-2.5">
				<button
					type="button"
					class="flex h-[38px] min-w-0 flex-1 items-center justify-between rounded-[14px] bg-canvas px-3 font-mono text-[13px] font-semibold"
					onclick={() => void copyAddress()}
				>
					<span class="truncate">{shortAddress(wallet.address)}</span>
					<span class="shrink-0 text-primary">
						{#if copied}
							<Check size={16} strokeWidth={2.2} aria-hidden="true" />
						{:else}
							<Copy size={16} strokeWidth={2.2} aria-hidden="true" />
						{/if}
					</span>
				</button>
				<a
					href={resolve('/profile/edit')}
					class="fl-press inline-flex h-[34px] shrink-0 items-center rounded-xl bg-raised px-3.5 text-[13px] font-extrabold text-ink"
					style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
				>
					Edit profile
				</a>
			</div>
		</section>

		<!-- Wallet card -->
		<section class="mx-5 mt-3 rounded-[28px] bg-surface p-4">
			<div class="flex items-center gap-2.5">
				<span
					class="grid size-9 place-items-center rounded-xl text-white"
					style="background: linear-gradient(135deg, #A78BFA, #6D5AE6);"
				>
					<Wallet size={20} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<div>
					<p class="text-[14px] font-extrabold">{walletName}</p>
					<p class="text-[11px] font-bold text-emerald">Connected · Devnet</p>
				</div>
			</div>

			<div class="mt-3.5 flex gap-2.5">
				<div class="flex-1 rounded-[18px] bg-canvas px-3 py-2.5">
					<p class="text-[11px] font-bold text-mute">USDC</p>
					<p class="font-display text-[19px] font-semibold tabular-nums">
						{#if usdcMinor === null}
							—
						{:else}
							{formatUsdc(usdcMinor, { signed: false })}
						{/if}
					</p>
				</div>
				<div class="flex-1 rounded-[18px] bg-canvas px-3 py-2.5">
					<p class="text-[11px] font-bold text-mute">SOL (fees)</p>
					<p class="font-display text-[19px] font-semibold tabular-nums">
						{#if solBalance === null}
							—
						{:else}
							{solBalance.toLocaleString('en-US', {
								maximumFractionDigits: 4
							})}
						{/if}
					</p>
				</div>
			</div>

			<div class="mt-3 flex gap-2.5">
				<button
					type="button"
					class="fl-press flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-raised text-[13px] font-extrabold"
					style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
					onclick={openFaucetUsdc}
				>
					Get test USDC
				</button>
				<button
					type="button"
					class="fl-press flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-raised text-[13px] font-extrabold"
					style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
					onclick={openFaucetSol}
				>
					Get Devnet SOL
				</button>
			</div>
		</section>

		<!-- Settings list -->
		<section class="mx-5 mt-3 overflow-hidden rounded-[28px] bg-surface py-1.5">
			<div class="flex h-[52px] items-center gap-3 px-3.5">
				<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-raised text-primary">
					<Sun size={18} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<span class="flex-1 text-[15px] font-extrabold">Appearance</span>
				<div class="flex gap-0.5 rounded-full bg-canvas p-0.5">
					{#each (['system', 'dark', 'light'] as const) as opt}
						<button
							type="button"
							class={[
								'inline-flex h-7 items-center rounded-full px-2.5 text-[12px] font-extrabold',
								appearance === opt
									? 'bg-primary text-[#06201E]'
									: 'text-mute'
							]}
							onclick={() => setAppearance(opt)}
						>
							{opt[0]!.toUpperCase() + opt.slice(1)}
						</button>
					{/each}
				</div>
			</div>

			<a
				href={resolve('/profile/help')}
				class="flex h-[52px] items-center gap-3 px-3.5 active:bg-raised/60"
			>
				<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-raised text-primary">
					<CircleHelp size={18} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<span class="flex-1 text-[15px] font-extrabold">How Float works</span>
				<ChevronRight size={18} class="text-mute" strokeWidth={2.2} aria-hidden="true" />
			</a>

			<a
				href="https://github.com/voisascript/float-frontend"
				target="_blank"
				rel="noopener noreferrer"
				class="flex h-[52px] items-center gap-3 px-3.5 active:bg-raised/60"
			>
				<span class="grid size-9 shrink-0 place-items-center rounded-xl bg-raised text-primary">
					<FileText size={18} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<span class="flex-1 text-[15px] font-extrabold">Terms and privacy</span>
				<ChevronRight size={18} class="text-mute" strokeWidth={2.2} aria-hidden="true" />
			</a>
		</section>

		<div class="mx-5 mt-3">
			<button
				type="button"
				class="fl-press flex h-[52px] w-full items-center justify-center gap-2 rounded-[18px] bg-raised text-[15px] font-extrabold text-coral"
				style="--edge: #0A101C; box-shadow: 0 4px 0 #0A101C;"
				onclick={() => (disconnectOpen = true)}
			>
				<LogOut size={18} strokeWidth={2.2} aria-hidden="true" />
				Disconnect wallet
			</button>
		</div>
		<p class="mt-2.5 text-center text-[11px] font-semibold text-mute">
			Float beta · Solana Devnet · test funds only
		</p>
	{/if}

	<BottomNav active="profile" />
</main>

<DisconnectSheet
	open={disconnectOpen}
	onclose={() => (disconnectOpen = false)}
	onconfirm={() => void confirmDisconnect()}
/>