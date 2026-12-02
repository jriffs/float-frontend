<script lang="ts">
	import Camera from '@lucide/svelte/icons/camera';
	import Image from '@lucide/svelte/icons/image';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import BottomSheet from '#lib/components/ui/BottomSheet.svelte';

	interface Props {
		open: boolean;
		/** Show remove when user already has a photo. */
		hasPhoto?: boolean;
		onclose: () => void;
		/** file from camera or library */
		onpick: (file: File) => void;
		onremove?: () => void;
	}

	let { open, hasPhoto = false, onclose, onpick, onremove }: Props = $props();

	let cameraInput = $state<HTMLInputElement | null>(null);
	let libraryInput = $state<HTMLInputElement | null>(null);

	function onFile(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (file) {
			onpick(file);
			onclose();
		}
	}
</script>

<input
	bind:this={cameraInput}
	type="file"
	accept="image/*"
	capture="user"
	class="hidden"
	onchange={onFile}
/>
<input
	bind:this={libraryInput}
	type="file"
	accept="image/jpeg,image/png,image/webp"
	class="hidden"
	onchange={onFile}
/>

<BottomSheet {open} label="Profile photo" {onclose}>
	<h2 class="mb-3.5 font-display text-[24px] font-semibold">Profile photo</h2>

	<div class="flex flex-col gap-2.5">
		<button
			type="button"
			class="fl-press flex h-14 w-full items-center gap-3.5 rounded-[20px] bg-raised px-4 text-left text-[15px] font-extrabold"
			style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
			onclick={() => cameraInput?.click()}
		>
			<Camera size={22} strokeWidth={2.2} aria-hidden="true" />
			Take a photo
		</button>
		<button
			type="button"
			class="fl-press flex h-14 w-full items-center gap-3.5 rounded-[20px] bg-raised px-4 text-left text-[15px] font-extrabold"
			style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
			onclick={() => libraryInput?.click()}
		>
			<Image size={22} strokeWidth={2.2} aria-hidden="true" />
			Choose from library
		</button>
		{#if hasPhoto}
			<button
				type="button"
				class="fl-press flex h-14 w-full items-center gap-3.5 rounded-[20px] bg-raised px-4 text-left text-[15px] font-extrabold text-coral"
				style="--edge: #0A101C; box-shadow: 0 3px 0 #0A101C;"
				onclick={() => {
					onremove?.();
					onclose();
				}}
			>
				<Trash2 size={22} strokeWidth={2.2} aria-hidden="true" />
				Remove photo
			</button>
		{/if}
	</div>

	<p class="mt-3.5 text-center text-[12px] font-semibold leading-snug text-mute">
		JPG, PNG or WebP. Photos are resized for you, up to 1 MB after resizing.
	</p>
	<button
		type="button"
		class="mt-1 flex h-11 w-full items-center justify-center text-[14px] font-extrabold text-primary"
		onclick={onclose}
	>
		Cancel
	</button>
</BottomSheet>