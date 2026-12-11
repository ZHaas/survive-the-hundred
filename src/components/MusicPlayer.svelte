<script lang="ts">
	import Music2 from 'lucide-svelte/icons/music-2';
	import Slash from 'lucide-svelte/icons/slash';
	import Volume2 from 'lucide-svelte/icons/volume-2';
	import VolumeX from 'lucide-svelte/icons/volume-x';
	import Button from './Button.svelte';
	import { areSoundEffectsMuted, setSoundEffectsMuted } from '$lib/soundEffects.js';

	let tracks = [
		{ label: 'Survive The Hundred', src: '/Music/Survive1.mp3', type: 'audio/mpeg' },
		{ label: 'Survive The Hundred ... Again', src: '/Music/Survive2.mp3', type: 'audio/mpeg' },
		{ label: 'Surviving The Hundred', src: '/Music/Survive3.mp3', type: 'audio/mpeg' },
		{ label: 'Survive Kind of Day', src: '/Music/Survive5.mp3', type: 'audio/mpeg' },
		{ label: 'Survive You Tomorrow', src: '/Music/Survive4.mp3', type: 'audio/mpeg' }
	];
	let selectedTrack = $state(tracks[0]);
	let isMuted = $state(false);
	let isSoundEffectsMuted = $state(areSoundEffectsMuted());
	let audioEl: HTMLAudioElement;
	let needsUserPlay = $state(true);

	function handleTrackChange(event: Event) {
		const idx = +(event.target as HTMLSelectElement).value;
		selectedTrack = tracks[idx];
		audioEl.load();
		audioEl.play();
		needsUserPlay = audioEl.paused;
	}

	function toggleMute() {
		isMuted = !isMuted;
		audioEl.muted = isMuted;
	}

	function toggleSoundEffectsMute() {
		isSoundEffectsMuted = !isSoundEffectsMuted;
		setSoundEffectsMuted(isSoundEffectsMuted);
	}

	function tryAutoplay() {
		if (audioEl) {
			audioEl
				.play()
				.then(() => {
					needsUserPlay = false;
				})
				.catch(() => {
					needsUserPlay = true;
				});
		}
	}

	// Try to autoplay on mount, but show button if blocked
	import { onMount } from 'svelte';
	onMount(() => {
		tryAutoplay();
	});
</script>

<div
	class="music-controls mx-0 my-1 flex w-full flex-wrap items-center justify-center gap-2 px-3 sm:m-8 sm:w-auto sm:justify-end sm:gap-4"
>
	<select
		onchange={handleTrackChange}
		class="custom-select h-12 min-w-0 flex-1 cursor-pointer rounded-lg border-2 border-orange-200 bg-transparent px-3 text-sm font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950 focus:ring-2 focus:ring-orange-300 focus:outline-none sm:w-auto sm:flex-initial sm:px-4 sm:text-2xl"
	>
		{#each tracks as track, i (track.label)}
			<option value={i} selected={track === selectedTrack}>{track.label}</option>
		{/each}
	</select>
	<Button
		variant="icon"
		class="shrink-0"
		onclick={toggleMute}
		aria-label={isMuted ? 'Unmute music' : 'Mute music'}
		aria-pressed={isMuted}
		title={isMuted ? 'Unmute music' : 'Mute music'}
	>
		<span class="relative flex size-6 items-center justify-center">
			<Music2 size={22} aria-hidden="true" />
			{#if isMuted}
				<Slash class="absolute inset-0" size={24} aria-hidden="true" />
			{/if}
		</span>
	</Button>
	<Button
		variant="icon"
		class="shrink-0"
		onclick={toggleSoundEffectsMute}
		aria-label={isSoundEffectsMuted ? 'Unmute sound effects' : 'Mute sound effects'}
		aria-pressed={isSoundEffectsMuted}
		title={isSoundEffectsMuted ? 'Unmute sound effects' : 'Mute sound effects'}
	>
		{#if isSoundEffectsMuted}
			<VolumeX size={22} />
		{:else}
			<Volume2 size={22} />
		{/if}
	</Button>
	{#if needsUserPlay}
		<Button onclick={tryAutoplay} class="animate-pulse">▶ Play Music</Button>
	{/if}
</div>

<audio bind:this={audioEl} autoplay loop>
	<source src={selectedTrack.src} type={selectedTrack.type} />
	Your browser does not support the audio element.
</audio>

<style>
	.custom-select {
		appearance: none;
		-webkit-appearance: none;
		-moz-appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg width='32' height='32' fill='%23fed7aa' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M8 12l8 8 8-8'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 1.25rem center;
		background-size: 1.5em 1.5em;
		padding-right: 2.5em;
	}
	.custom-select:hover {
		background-image: url("data:image/svg+xml,%3Csvg width='32' height='32' fill='%23083344' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M8 12l8 8 8-8'/%3E%3C/svg%3E");
	}
</style>
