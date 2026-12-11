<script lang="ts">
	import { fly } from 'svelte/transition';
	import { onMount } from 'svelte';
	import Gem from 'lucide-svelte/icons/gem';
	import FlaskCanonical from 'lucide-svelte/icons/flask-conical';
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
		<span in:fly={{ y: -60, duration: 400, delay: 20 }} class="flex items-center gap-2">
			<Gem size={28} class="shrink-0 text-orange-200 sm:size-9" />
			<span class="text-2xl text-orange-200 sm:text-4xl">= {gameState.inventory.gold}</span>
		</span>
		<span in:fly={{ y: -60, duration: 400, delay: 120 }} class="flex items-center gap-2">
			<FlaskCanonical size={28} class="shrink-0 text-orange-200 sm:size-9" />
			<span class="text-2xl text-orange-200 sm:text-4xl">
				= {gameState.inventory.healthPotions}/{gameState.inventory.maxPotions}
			</span>
		</span>
	{/if}
</div>
