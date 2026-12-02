<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Camera from '@lucide/svelte/icons/camera';
	import { getWalletContext } from '#lib/wallet/wallet.svelte.ts';
	import {
		getProfile,
		updateProfile,
		uploadAvatar,
		removeAvatar,
		avatarUrl,
		fallbackAvatarGradient
	} from '#lib/supabase/profiles.ts';
	import type { Profile } from '#lib/supabase/core.ts';
	import NetworkBadge from '#lib/components/ui/NetworkBadge.svelte';
	import IconButton from '#lib/components/ui/IconButton.svelte';
	import Button from '#lib/components/ui/Button.svelte';
	import PhotoSheet from '#lib/profile/PhotoSheet.svelte';

	const wallet = getWalletContext();
	const NAME_MAX = 32;
	const BIO_MAX = 160;

	let profile = $state<Profile | null>(null);
	let name = $state('');
	let bio = $state('');
	let originalName = $state('');
	let originalBio = $state('');
	let saving = $state(false);
	let error = $state<string | null>(null);
	let photoOpen = $state(false);
	let localPreview = $state<string | null>(null);

	const dirty = $derived(
		name.trim() !== originalName.trim() || (bio.trim() || '') !== (originalBio.trim() || '')
	);
	const nameOk = $derived(name.trim().length >= 1 && name.trim().length <= NAME_MAX);
	const bioOk = $derived(bio.length <= BIO_MAX);
	const canSave = $derived(dirty && nameOk && bioOk && !saving);

	const shownAvatar = $derived(localPreview ?? avatarUrl(profile));

	onMount(async () => {
		if (!wallet.address) {
			await goto(resolve('/'), { replaceState: true });
			return;
		}
		try {
			profile = await getProfile(wallet.address);
			name = profile?.display_name ?? '';
			bio = profile?.bio ?? '';
			originalName = name;
			originalBio = bio;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Could not load profile';
		}
	});

	async function save() {
		if (!canSave) return;
		saving = true;
		error = null;
		try {
			profile = await updateProfile({
				display_name: name.trim(),
				bio: bio.trim() || null
			});
			originalName = profile.display_name;
			originalBio = profile.bio ?? '';
			await goto(resolve('/profile'));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Save failed';
		} finally {
			saving = false;
		}
	}

	async function onPhotoPick(file: File) {
		error = null;
		localPreview = URL.createObjectURL(file);
		try {
			profile = await uploadAvatar(file);
			localPreview = null;
		} catch (e) {
			localPreview = null;
			error = e instanceof Error ? e.message : 'Photo upload failed';
		}
	}

	async function onPhotoRemove() {
		error = null;
		try {
			profile = await removeAvatar();
			localPreview = null;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Could not remove photo';
		}
	}
</script>

<main class="flex min-h-dvh flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))]">
	<header
		class="flex items-center gap-3.5 px-5 pt-[max(20px,env(safe-area-inset-top))]"
	>
		<IconButton label="Back" onclick={() => goto(resolve('/profile'))}>
			<ArrowLeft size={20} aria-hidden="true" />
		</IconButton>
		<h1 class="flex-1 font-display text-[28px] font-semibold">Edit profile</h1>
		<NetworkBadge />
	</header>

	<div class="mt-5 flex flex-col items-center gap-1.5">
		<div class="relative size-32">
			{#if shownAvatar}
				<img src={shownAvatar} alt="" class="size-32 rounded-full object-cover" />
			{:else if wallet.address}
				<div
					class="grid size-32 place-items-center rounded-full font-display text-[52px] font-semibold text-white"
					style:background={fallbackAvatarGradient(wallet.address)}
				>
					{(name.trim()[0] ?? '?').toUpperCase()}
				</div>
			{/if}
			<button
				type="button"
				class="fl-press absolute -right-0.5 bottom-0.5 grid size-11 place-items-center rounded-2xl bg-primary text-[#06201E]"
				style="--edge: #129B90; box-shadow: 0 3px 0 #129B90;"
				aria-label="Change photo"
				onclick={() => (photoOpen = true)}
			>
				<Camera size={20} strokeWidth={2.2} aria-hidden="true" />
			</button>
		</div>
		<button
			type="button"
			class="text-[13px] font-extrabold text-primary"
			onclick={() => (photoOpen = true)}
		>
			Change photo
		</button>
	</div>

	{#if error}
		<p class="mx-5 mt-3 rounded-2xl bg-coral/15 px-3.5 py-2.5 text-[13px] font-semibold text-coral">
			{error}
		</p>
	{/if}

	<div class="px-5 pt-[18px]">
		<div class="mb-2 flex justify-between">
			<label for="nm" class="text-[14px] font-extrabold">Name</label>
			<span class="text-[12px] font-bold text-mute">{name.length} / {NAME_MAX}</span>
		</div>
		<input
			id="nm"
			type="text"
			maxlength={NAME_MAX + 8}
			bind:value={name}
			class="h-14 w-full rounded-[18px] bg-surface px-[18px] text-[17px] font-bold text-ink outline-none focus-visible:shadow-[0_0_0_3px_rgb(34_211_197_/_0.4)]"
		/>
	</div>

	<div class="px-5 pt-3.5">
		<div class="mb-2 flex justify-between">
			<label for="bio" class="text-[14px] font-extrabold">
				Bio <span class="font-bold text-mute">(optional)</span>
			</label>
			<span class="text-[12px] font-bold text-mute">{bio.length} / {BIO_MAX}</span>
		</div>
		<textarea
			id="bio"
			rows="3"
			maxlength={BIO_MAX + 20}
			bind:value={bio}
			class="w-full resize-none rounded-[18px] bg-surface px-[18px] py-3.5 text-[15px] font-bold text-ink outline-none focus-visible:shadow-[0_0_0_3px_rgb(34_211_197_/_0.4)]"
		></textarea>
	</div>

	<p class="mx-5 mt-3 text-[12px] font-semibold leading-snug text-mute">
		Other Float users can see your name, photo and bio.
	</p>

	<div class="flex-1"></div>

	<div class="px-5 pb-5">
		<Button disabled={!canSave} loading={saving} onclick={() => void save()}>
			Save changes
		</Button>
		<p class="mt-3 text-center text-[12px] font-semibold text-mute">
			{#if dirty}
				{dirty ? 'Unsaved changes' : ''}
			{:else}
				All changes saved
			{/if}
		</p>
	</div>
</main>

<PhotoSheet
	open={photoOpen}
	hasPhoto={!!avatarUrl(profile)}
	onclose={() => (photoOpen = false)}
	onpick={(f) => void onPhotoPick(f)}
	onremove={() => void onPhotoRemove()}
/>