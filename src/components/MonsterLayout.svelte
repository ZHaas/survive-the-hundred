<script lang="ts">
	import { fly } from 'svelte/transition';
	import { onMount } from 'svelte';
	import { MonsterGenerator } from '$lib/Monsters/MonsterGenerator.js';
	import {
		ENRAGE_PER_STACK,
		gameState,
		initializeMonsterOrder
	} from '$lib/Stores/gameStats.svelte.js';
	import { getElementStyle } from '$lib/share.js';
	import StatsLayout from './StatsLayout.svelte';

	const today = new Date();
	const monsterOrder = MonsterGenerator(today);

	let show = $state(false);
	let elementStyle = $derived(getElementStyle(gameState.monster?.element));

	onMount(() => {
		initializeMonsterOrder(monsterOrder);
		show = true;
	});
</script>

<div
	class="metal-mania flex min-h-[600px] w-[400px] flex-col items-center justify-start rounded-lg border-2 border-orange-200 p-6"
>
	{#if show}
		<div in:fly={{ y: -60, duration: 400, delay: 20 }} class="flex w-full flex-col items-center">
			{#if gameState.monster}
				<span
					class="mb-2 flex h-14 w-full items-center justify-center text-center text-4xl text-orange-200"
				>
					{gameState.monster.name}
				</span>
				<div class="flex h-24 w-full items-center justify-center">
					<StatsLayout isMonster={true} />
				</div>
				<div
					class="order-2 mt-4 flex h-20 w-full max-w-[352px] shrink-0 items-center justify-center overflow-y-auto border-y border-orange-200/50 bg-slate-950/40 px-3 py-2 text-center"
					role="status"
					aria-live="polite"
				>
					{#if gameState.lastMonsterMove}
						<div>
							<span class="text-xs font-bold text-orange-200 uppercase">Last move</span>
							<p class="mt-1 text-sm leading-snug text-orange-50">{gameState.lastMonsterMove}</p>
						</div>
					{/if}
				</div>
				<div
					class="monster-frame relative order-1 mt-4 flex h-80 w-full max-w-[352px] items-center justify-center overflow-hidden rounded-lg"
					class:elite-frame={gameState.monster.elite}
					class:enraged={gameState.monsterEnrageStacks > 0}
					style:--element-color={elementStyle.color}
					style:--enrage-stacks={gameState.monsterEnrageStacks}
				>
					<span
						class="absolute top-2 left-2 z-3 rounded border border-orange-100/40 bg-slate-950/70 px-2 py-0.5 text-sm text-orange-50"
						title="{elementStyle.label} element"
					>
						{elementStyle.emoji}
						{elementStyle.label}
					</span>
					{#if gameState.monster.elite}
						<span
							class="absolute top-2 right-2 z-3 rounded border border-red-300 bg-red-950/80 px-2 py-0.5 text-sm font-bold tracking-wide text-red-200 uppercase"
						>
							Elite
						</span>
						<span
							class="absolute bottom-2 left-1/2 z-3 -translate-x-1/2 rounded border border-red-300/60 bg-slate-950/80 px-2 py-0.5 text-sm whitespace-nowrap text-red-200"
							role="status"
						>
							{gameState.monsterEnrageStacks > 0
								? `😡 Enraged +${Math.round(gameState.monsterEnrageStacks * ENRAGE_PER_STACK * 100)}% damage`
								: 'Enrages when wounded'}
						</span>
					{/if}
					<img
						src={gameState.monster.imageUrl}
						alt={gameState.monster.name}
						class="block max-h-full max-w-full object-contain"
					/>
					{#if gameState.combatMessages.monster.text}
						{#key gameState.combatMessages.monster.id}
							<span
								class="combat-message-overlay"
								role="status"
								aria-live="polite"
								aria-atomic="true"
							>
								{gameState.combatMessages.monster.text}
							</span>
						{/key}
					{/if}
				</div>
			{:else}
				<span class="text-2xl text-orange-200">No monster found</span>
			{/if}
		</div>
	{/if}
</div>
