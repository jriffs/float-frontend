<script lang="ts">
	import LogOut from '@lucide/svelte/icons/log-out';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		onconfirm: () => void;
	}

	let { open, onclose, onconfirm }: Props = $props();
</script>

<BottomSheet {open} label="Disconnect your wallet?" {onclose}>
	<div class="flex items-center gap-3.5">
		<span
			class="grid size-[52px] shrink-0 place-items-center rounded-[18px] bg-raised-2 text-white"
		>
			<LogOut size={26} strokeWidth={2.2} aria-hidden="true" />
		</span>
		<h2 class="font-display text-[24px] font-semibold leading-tight">
			Disconnect your wallet?
		</h2>
	</div>

	<p class="mt-4 text-[14px] font-semibold leading-snug text-mute">
		You will be signed out of Float on this device. Your groups, balances and funds stay safe
		on-chain. Connect again any time to pick up where you left off.
	</p>

	<div class="mt-[18px] flex flex-col gap-2.5">
		<button
			type="button"
			class="fl-press flex h-[52px] w-full items-center justify-center rounded-[18px] bg-raised text-[15px] font-extrabold text-coral"
			style="--edge: #0A101C; box-shadow: 0 4px 0 #0A101C;"
			onclick={onconfirm}
		>
			Disconnect
		</button>
		<button
			type="button"
			class="flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
			onclick={onclose}
		>
			Stay connected
		</button>
	</div>
</BottomSheet>