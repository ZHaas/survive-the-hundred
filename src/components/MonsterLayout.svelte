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
	import HealthMeter from './HealthMeter.svelte';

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
	class="metal-mania flex h-full min-h-0 w-full max-w-[400px] min-w-0 flex-col items-center justify-start rounded-lg border-2 border-orange-200 p-2 sm:min-h-[600px] sm:p-6 xl:min-h-[640px] xl:max-w-[520px] xl:p-8"
	style:border-color={elementStyle.color}
>
	{#if show}
		<div in:fly={{ y: -60, duration: 400, delay: 20 }} class="flex w-full flex-col items-center">
			{#if gameState.monster}
				<h2
					class="mb-1 flex min-h-8 w-full items-center justify-center gap-1 text-center text-sm leading-tight text-orange-200 sm:mb-2 sm:h-14 sm:text-2xl xl:text-3xl"
				>
					{gameState.monster.name}
					<span class="shrink-0 text-[0.75em] text-orange-100/70">
						&nbsp;#{gameState.monsterIndex + 1}
					</span>
				</h2>
				<HealthMeter
					current={gameState.monster.health}
					maximum={gameState.monsterMaxHealth ?? gameState.monster.health}
					color={elementStyle.color}
				/>
				<div
					class="monster-frame relative mt-2 aspect-[2/3] w-full max-w-[352px] items-center justify-center overflow-hidden rounded-lg sm:mt-4 sm:aspect-auto sm:h-72 xl:h-80 xl:max-w-[440px]"
					class:elite-frame={gameState.monster.elite}
					class:enraged={gameState.monsterEnrageStacks > 0}
					style:--enrage-stacks={gameState.monsterEnrageStacks}
				>
					<span
						class="absolute top-1 left-1 z-3 rounded border border-orange-100/40 bg-slate-950/70 px-1 py-0.5 text-[9px] text-orange-50 sm:top-2 sm:left-2 sm:px-2 sm:text-sm"
						title="{elementStyle.label} element"
					>
						{elementStyle.emoji}
						{elementStyle.label}
					</span>
					{#if gameState.monster.elite}
						<span
							class="absolute top-1 right-1 z-3 rounded border border-red-300 bg-red-950/80 px-1 py-0.5 text-[9px] font-bold tracking-wide text-red-200 uppercase sm:top-2 sm:right-2 sm:px-2 sm:text-sm"
						>
							Elite
						</span>
						<span
							class="absolute bottom-1 left-1/2 z-3 max-w-[calc(100%-0.5rem)] -translate-x-1/2 rounded border border-red-300/60 bg-slate-950/80 px-1 py-0.5 text-[9px] text-red-200 sm:bottom-2 sm:max-w-none sm:px-2 sm:text-sm sm:whitespace-nowrap"
							role="status"
						>
							{gameState.monsterEnrageStacks > 0
								? `😡 Enraged +${Math.round(gameState.monsterEnrageStacks * ENRAGE_PER_STACK * 100)}% damage`
								: 'Enrages when wounded'}
						</span>
					{/if}
					{#key gameState.damageEvents.monster}
						<img
							src={gameState.monster.imageUrl}
							alt={gameState.monster.name}
							class="block h-full w-full object-contain"
							class:damage-shake={gameState.damageEvents.monster > 0}
						/>
					{/key}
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
				<p
					class="mt-2 h-10 w-full overflow-hidden text-center text-[10px] leading-tight text-orange-100 sm:h-12 sm:text-sm"
					role="status"
					aria-live="polite"
				>
					{gameState.lastMonsterMove || ' '}
				</p>
			{:else}
				<span class="text-2xl text-orange-200">No monster found</span>
			{/if}
		</div>
	{/if}
</div>
