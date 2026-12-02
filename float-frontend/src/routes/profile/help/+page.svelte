<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Receipt from '@lucide/svelte/icons/receipt';
	import Zap from '@lucide/svelte/icons/zap';
	import Droplet from '@lucide/svelte/icons/droplet';
	import NetworkBadge from '#lib/components/ui/NetworkBadge.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import BottomNav from '#lib/components/nav/BottomNav.svelte';

	const steps = [
		{
			title: 'Log expenses',
			body: 'Everyone adds what they paid',
			grad: 'linear-gradient(135deg,#F472B6,#FB923C)',
			icon: Receipt
		},
		{
			title: 'Settle in one tap',
			body: 'USDC moves instantly, no bank transfers',
			grad: 'linear-gradient(135deg,#22D3C5,#3B82F6)',
			icon: Zap
		},
		{
			title: 'Pool and earn',
			body: 'Optional: deposit together, earn while you wait',
			grad: 'linear-gradient(135deg,#F5B83D,#FB923C)',
			icon: Droplet
		}
	] as const;
</script>

<main class="flex min-h-dvh flex-col pb-[72px]">
	<header
		class="flex items-center gap-3.5 px-5 pt-[max(20px,env(safe-area-inset-top))]"
	>
		<IconButton label="Back" onclick={() => goto(resolve('/profile'))}>
			<ArrowLeft size={20} aria-hidden="true" />
		</IconButton>
		<h1 class="flex-1 font-display text-[28px] font-semibold">How Float works</h1>
		<NetworkBadge />
	</header>

	<div class="mx-5 mt-[18px] flex flex-col gap-2">
		{#each steps as step, i}
			{@const Icon = step.icon}
			<div class="flex items-center gap-3.5 rounded-[24px] bg-surface px-4 py-3.5">
				<span
					class="grid size-11 shrink-0 place-items-center rounded-2xl text-white"
					style:background={step.grad}
				>
					<Icon size={22} strokeWidth={2.2} aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<p class="text-[15px] font-extrabold">{step.title}</p>
					<p class="mt-0.5 text-[12px] font-semibold text-mute">{step.body}</p>
				</div>
				<span class="font-display text-[18px] font-semibold text-raised-2">{i + 1}</span>
			</div>
		{/each}
	</div>

	<div class="mx-5 mt-3 rounded-[24px] bg-surface p-4">
		<p class="text-[13px] font-extrabold">What Devnet means</p>
		<p class="mt-1.5 text-[13px] font-semibold leading-snug text-mute">
			Float runs on Solana Devnet for now. The money here is test money with no real value.
			Yield works like real lending, but on test funds.
		</p>
	</div>

	<div class="mx-5 mt-3 rounded-[24px] bg-surface p-4">
		<p class="text-[13px] font-extrabold">Who controls the pool?</p>
		<p class="mt-1.5 text-[13px] font-semibold leading-snug text-mute">
			The group creator decides when pooled money goes to work and when the group closes.
			Everyone can withdraw their own share after it closes.
		</p>
	</div>

	<div class="flex-1"></div>
	<BottomNav active="profile" />
</main>