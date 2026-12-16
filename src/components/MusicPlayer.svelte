<script lang="ts">
	import Music2 from 'lucide-svelte/icons/music-2';
	import Check from 'lucide-svelte/icons/check';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import ChevronUp from 'lucide-svelte/icons/chevron-up';
	import ListMusic from 'lucide-svelte/icons/list-music';
	import Pause from 'lucide-svelte/icons/pause';
	import Play from 'lucide-svelte/icons/play';
	import Repeat1 from 'lucide-svelte/icons/repeat-1';
	import Shuffle from 'lucide-svelte/icons/shuffle';
	import SkipBack from 'lucide-svelte/icons/skip-back';
	import SkipForward from 'lucide-svelte/icons/skip-forward';
	import Volume2 from 'lucide-svelte/icons/volume-2';
	import VolumeX from 'lucide-svelte/icons/volume-x';
	import { onMount, tick } from 'svelte';
	import Button from './Button.svelte';
	import { areSoundEffectsMuted, setSoundEffectsMuted } from '$lib/soundEffects.js';

	let tracks = [
		{ label: 'Survive The Hundred', src: '/Music/Survive1.mp3', type: 'audio/mpeg' },
		{ label: 'Survive The Hundred ... Again', src: '/Music/Survive2.mp3', type: 'audio/mpeg' },
		{ label: 'Surviving The Hundred', src: '/Music/Survive3.mp3', type: 'audio/mpeg' },
		{ label: 'Survive Kind of Day', src: '/Music/Survive5.mp3', type: 'audio/mpeg' },
		{ label: 'Survive You Tomorrow', src: '/Music/Survive4.mp3', type: 'audio/mpeg' },
		{ label: 'Survive Forever', src: '/Music/Survive6.mp3', type: 'audio/mpeg' },
		{ label: 'Survive The Future', src: '/Music/Survive7.mp3', type: 'audio/mpeg' }
	];
	let selectedTrack = $state.raw(tracks[0]);
	let isMuted = $state(false);
	let volume = $state(1);
	let lastVolume = 1;
	let isSoundEffectsMuted = $state(areSoundEffectsMuted());
	let isPlaying = $state(false);
	let isRepeat = $state(false);
	let isShuffle = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	let audioEl: HTMLAudioElement;
	let isOpen = $state(true);
	let trackMenu = $state<HTMLDetailsElement>();
	let trackTrigger = $state<HTMLElement>();
	let openTab = $state<HTMLDivElement>();
	let titleWidth = $state(0);
	let titleTextWidth = $state(0);
	let titleOverflow = $derived(Math.max(0, titleTextWidth - titleWidth));
	let history = [0];
	let historyIndex = 0;

	async function closePlayer() {
		if (trackMenu) trackMenu.open = false;
		isOpen = false;
		await tick();
		openTab?.querySelector('button')?.focus();
	}

	async function openPlayer() {
		isOpen = true;
		await tick();
		trackTrigger?.focus();
	}

	async function selectTrack(track: (typeof tracks)[number], addToHistory = true) {
		selectedTrack = track;
		currentTime = 0;
		duration = 0;
		if (addToHistory) {
			history = [...history.slice(0, historyIndex + 1), tracks.indexOf(track)];
			historyIndex = history.length - 1;
		}
		if (trackMenu?.open) {
			trackMenu.open = false;
			trackTrigger?.focus();
		}
		await tick();
		audioEl.load();
		tryAutoplay();
	}

	function nextTrack() {
		if (isShuffle && historyIndex < history.length - 1) {
			historyIndex += 1;
			void selectTrack(tracks[history[historyIndex]], false);
			return;
		}
		const offset = isShuffle ? 1 + Math.floor(Math.random() * (tracks.length - 1)) : 1;
		void selectTrack(tracks[(tracks.indexOf(selectedTrack) + offset) % tracks.length]);
	}

	function previousTrack() {
		if (audioEl.currentTime > 3) {
			audioEl.currentTime = 0;
		} else if (historyIndex > 0) {
			historyIndex -= 1;
			void selectTrack(tracks[history[historyIndex]], false);
		} else {
			void selectTrack(tracks[(tracks.indexOf(selectedTrack) - 1 + tracks.length) % tracks.length]);
		}
	}

	function togglePlayback() {
		if (audioEl.paused) tryAutoplay();
		else audioEl.pause();
	}

	function formatTime(seconds: number) {
		const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
		return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
	}

	function handleOutsidePointer(event: PointerEvent) {
		if (trackMenu?.open && !trackMenu.contains(event.target as Node)) trackMenu.open = false;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && trackMenu?.open) {
			trackMenu.open = false;
			trackTrigger?.focus();
		}
	}

	function toggleMute() {
		isMuted = !isMuted;
		if (!isMuted && volume === 0) {
			volume = lastVolume;
			audioEl.volume = volume;
		}
		audioEl.muted = isMuted;
	}

	function setVolume(value: number) {
		volume = value;
		if (value > 0) lastVolume = value;
		isMuted = value === 0;
		audioEl.volume = value;
		audioEl.muted = isMuted;
	}

	function toggleSoundEffectsMute() {
		isSoundEffectsMuted = !isSoundEffectsMuted;
		setSoundEffectsMuted(isSoundEffectsMuted);
	}

	function tryAutoplay() {
		if (audioEl) {
			void audioEl.play().then(
				() => (isPlaying = !audioEl.paused),
				() => (isPlaying = !audioEl.paused)
			);
		}
	}

	onMount(() => {
		isPlaying = !audioEl.paused;
		duration = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
		tryAutoplay();
	});
</script>

<svelte:window onpointerdown={handleOutsidePointer} onkeydowncapture={handleKeydown} />

<div class="pointer-events-auto relative w-full max-w-[21rem]">
	<div
		class:player-closed={!isOpen}
		class="player-panel absolute right-0 bottom-0 w-full rounded-t-lg border border-b-0 border-orange-200/30 p-4 shadow-xl"
		inert={!isOpen}
		aria-label="Music player"
		role="region"
	>
		<div class="flex items-center gap-3">
			<div
				class="flex size-10 shrink-0 items-center justify-center rounded-md border border-orange-200/20 bg-orange-200/10 text-orange-200"
			>
				<Music2 size={19} aria-hidden="true" />
			</div>
			<div class="min-w-0 flex-1">
				<p class="text-[10px] font-bold text-orange-200/65 uppercase">Soundtrack</p>
				<p bind:clientWidth={titleWidth} class="track-title text-sm font-bold text-orange-50">
					{#key selectedTrack.label}
						<span
							bind:offsetWidth={titleTextWidth}
							class:scrolling={titleOverflow > 0}
							style={`--scroll-distance: ${titleOverflow}px`}>{selectedTrack.label}</span
						>
					{/key}
				</p>
			</div>
			<details bind:this={trackMenu} class="relative shrink-0">
				<summary
					bind:this={trackTrigger}
					class="control track-trigger flex size-10 cursor-pointer list-none items-center justify-center rounded-md"
					aria-label="Choose track"
					title="Choose track"><ListMusic size={19} aria-hidden="true" /></summary
				>
				<div
					class="track-list absolute right-0 bottom-full z-10 mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-orange-200/30 p-1 shadow-xl"
					aria-label="Music tracks"
				>
					{#each tracks as track (track.label)}
						<button
							type="button"
							class="flex min-h-10 w-full items-center justify-between gap-2 rounded px-3 py-2 text-left text-sm text-orange-100 hover:bg-orange-200/10 focus-visible:outline-2 focus-visible:outline-orange-200"
							aria-pressed={track === selectedTrack}
							onclick={() => selectTrack(track)}
						>
							<span>{track.label}</span>
							{#if track === selectedTrack}<Check
									size={16}
									class="shrink-0"
									aria-hidden="true"
								/>{/if}
						</button>
					{/each}
				</div>
			</details>
			<button
				type="button"
				class="control flex size-10 shrink-0 items-center justify-center rounded-md"
				onclick={closePlayer}
				aria-label="Minimize music player"
				title="Minimize music player"><ChevronDown size={20} aria-hidden="true" /></button
			>
		</div>
		<div
			class="mt-3 flex items-center gap-2 text-[10px] font-medium text-orange-100/60 tabular-nums"
		>
			<span>{formatTime(currentTime)}</span>
			<input
				class="progress min-w-0 flex-1"
				type="range"
				min="0"
				max={duration || 0}
				step="0.1"
				value={Math.min(currentTime, duration)}
				disabled={!duration}
				aria-label="Track progress"
				oninput={(event) => (audioEl.currentTime = Number(event.currentTarget.value))}
			/>
			<span>{formatTime(duration)}</span>
		</div>
		<div class="mt-2 flex items-center justify-between gap-1">
			<button
				type="button"
				class:active={isShuffle}
				class="control flex size-10 items-center justify-center rounded-md"
				onclick={() => (isShuffle = !isShuffle)}
				aria-label="Shuffle"
				aria-pressed={isShuffle}
				title="Shuffle"><Shuffle size={17} aria-hidden="true" /></button
			>
			<button
				type="button"
				class="control flex size-10 items-center justify-center rounded-md"
				onclick={previousTrack}
				aria-label="Previous track"
				title="Previous track"><SkipBack size={19} aria-hidden="true" /></button
			>
			<button
				type="button"
				class="play-button flex size-11 items-center justify-center rounded-full"
				onclick={togglePlayback}
				aria-label={isPlaying ? 'Pause music' : 'Play music'}
				title={isPlaying ? 'Pause music' : 'Play music'}
				>{#if isPlaying}<Pause size={20} fill="currentColor" aria-hidden="true" />{:else}<Play
						size={20}
						fill="currentColor"
						aria-hidden="true"
					/>{/if}</button
			>
			<button
				type="button"
				class="control flex size-10 items-center justify-center rounded-md"
				onclick={nextTrack}
				aria-label="Next track"
				title="Next track"><SkipForward size={19} aria-hidden="true" /></button
			>
			<button
				type="button"
				class:active={isRepeat}
				class="control flex size-10 items-center justify-center rounded-md"
				onclick={() => (isRepeat = !isRepeat)}
				aria-label="Repeat track"
				aria-pressed={isRepeat}
				title="Repeat track"><Repeat1 size={18} aria-hidden="true" /></button
			>
		</div>
		<div class="mt-3 flex items-center gap-1 border-t border-orange-200/15 pt-2">
			<button
				type="button"
				class:muted={isMuted}
				class="control flex h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold"
				onclick={toggleMute}
				aria-label={isMuted ? 'Unmute music' : 'Mute music'}
				aria-pressed={isMuted}
				title={isMuted ? 'Unmute music' : 'Mute music'}
				><Music2 size={15} aria-hidden="true" /><span>Music</span>{#if isMuted}<VolumeX
						size={14}
						aria-hidden="true"
					/>{/if}</button
			>
			<input
				class="progress h-9 min-w-0 flex-1"
				type="range"
				min="0"
				max="100"
				step="1"
				value={isMuted ? 0 : Math.round(volume * 100)}
				aria-label="Music volume"
				aria-valuetext={`${isMuted ? 0 : Math.round(volume * 100)}%`}
				oninput={(event) => setVolume(Number(event.currentTarget.value) / 100)}
			/>
			<button
				type="button"
				class:muted={isSoundEffectsMuted}
				class="control flex h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold"
				onclick={toggleSoundEffectsMute}
				aria-label={isSoundEffectsMuted ? 'Unmute sound effects' : 'Mute sound effects'}
				aria-pressed={isSoundEffectsMuted}
				title={isSoundEffectsMuted ? 'Unmute sound effects' : 'Mute sound effects'}
				>{#if isSoundEffectsMuted}<VolumeX size={15} aria-hidden="true" />{:else}<Volume2
						size={15}
						aria-hidden="true"
					/>{/if}<span>SFX</span></button
			>
		</div>
	</div>
	<div
		bind:this={openTab}
		class:tab-hidden={isOpen}
		class="player-tab absolute right-0 bottom-0 rounded-t-lg border border-b-0 border-orange-200/30 shadow-xl"
		inert={isOpen}
	>
		<Button
			variant="unstyled"
			class="h-11 px-3 text-orange-100"
			onclick={openPlayer}
			aria-label="Open music player"
			title="Open music player"
			><Music2 size={17} aria-hidden="true" /><ChevronUp size={15} aria-hidden="true" /></Button
		>
	</div>
</div>

<audio
	bind:this={audioEl}
	autoplay
	loop={isRepeat}
	onended={nextTrack}
	onplay={() => (isPlaying = true)}
	onpause={() => (isPlaying = false)}
	ontimeupdate={() => {
		currentTime = audioEl.currentTime;
		if (Number.isFinite(audioEl.duration)) duration = audioEl.duration;
	}}
	ondurationchange={() => (duration = Number.isFinite(audioEl.duration) ? audioEl.duration : 0)}
>
	<source src={selectedTrack.src} type={selectedTrack.type} />
	Your browser does not support the audio element.
</audio>

<style>
	.player-panel,
	.player-tab,
	.track-list {
		background: #10373c;
	}

	.control {
		color: rgb(255 237 213 / 75%);
	}

	.control:hover,
	.control.active {
		background: rgb(254 215 170 / 12%);
		color: #fed7aa;
	}

	.control.muted {
		color: rgb(255 237 213 / 45%);
	}

	.play-button {
		background: #fed7aa;
		color: #10373c;
	}

	.play-button:hover {
		background: #ffedd5;
	}

	.control:focus-visible,
	.play-button:focus-visible,
	.progress:focus-visible {
		outline: 2px solid #ffedd5;
		outline-offset: 2px;
	}

	.progress {
		accent-color: #fed7aa;
	}

	.track-title {
		overflow: hidden;
	}

	.track-title span {
		display: inline-block;
		white-space: nowrap;
	}

	.track-title .scrolling {
		animation: scroll-title 8s ease-in-out infinite;
	}

	@keyframes scroll-title {
		0%,
		20% {
			transform: translateX(0);
		}
		60%,
		80% {
			transform: translateX(calc(-1 * var(--scroll-distance)));
		}
		100% {
			transform: translateX(0);
		}
	}

	.player-panel {
		transition: transform 280ms ease-in-out;
	}

	.player-closed {
		transform: translateY(100%);
	}

	.player-tab {
		transition: opacity 180ms ease-in-out;
	}

	.tab-hidden {
		opacity: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.player-panel,
		.player-tab {
			transition: none;
		}

		.track-title span {
			max-width: 100%;
			white-space: normal;
			overflow-wrap: anywhere;
			animation: none;
		}
	}

	.track-trigger::-webkit-details-marker {
		display: none;
	}
</style>
