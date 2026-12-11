<script lang="ts">
	import Swords from 'lucide-svelte/icons/swords';
	import ShieldPlus from 'lucide-svelte/icons/shield-plus';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import { fly } from 'svelte/transition';
	import { onMount } from 'svelte';
	import MagicDefenseIcon from './MagicDefenseIcon.svelte';
	import { gameState } from '$lib/Stores/gameStats.svelte.js';

	let show = $state(false);

	onMount(() => {
		show = true;
	});
</script>

<div
	class="metal-mania flex w-full min-w-0 flex-wrap items-center justify-center gap-x-4 gap-y-3 rounded-lg border-2 border-orange-200 p-3 sm:p-4"
>
	{#if show}
		<span in:fly={{ y: -60, duration: 400, delay: 120 }} class="flex items-center gap-2">
			<Swords size={28} class="shrink-0 text-orange-200 sm:size-9 xl:size-11" />
			<span class="text-2xl text-orange-200 sm:text-4xl xl:text-5xl"
				>= {gameState.player.attack}</span
			>
		</span>
		<span in:fly={{ y: -60, duration: 400, delay: 240 }} class="flex items-center gap-2">
			<ShieldPlus size={28} class="shrink-0 text-orange-200 sm:size-9 xl:size-11" />
			<span class="text-2xl text-orange-200 sm:text-4xl xl:text-5xl"
				>= {gameState.player.defense}</span
			>
		</span>
		<span in:fly={{ y: -60, duration: 400, delay: 360 }} class="flex items-center gap-2">
			<Sparkles size={28} class="shrink-0 text-orange-200 sm:size-9 xl:size-11" />
			<span class="text-2xl text-orange-200 sm:text-4xl xl:text-5xl"
				>= {gameState.player.magicPower}</span
			>
		</span>
		<span in:fly={{ y: -60, duration: 400, delay: 480 }} class="flex items-center gap-2">
			<MagicDefenseIcon size={28} class="text-orange-200 sm:size-9 xl:size-11" />
			<span class="text-2xl text-orange-200 sm:text-4xl xl:text-5xl"
				>= {gameState.player.magicDefense}</span
			>
		</span>
	{/if}
</div>
