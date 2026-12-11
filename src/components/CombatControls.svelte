<script lang="ts">
	import { onMount } from 'svelte';
	import FlaskCanonical from 'lucide-svelte/icons/flask-conical';
	import Flame from 'lucide-svelte/icons/flame';
	import Gauge from 'lucide-svelte/icons/gauge';
	import Scissors from 'lucide-svelte/icons/scissors';
	import ShieldMinus from 'lucide-svelte/icons/shield-minus';
	import Skull from 'lucide-svelte/icons/skull';
	import Snowflake from 'lucide-svelte/icons/snowflake';
	import Swords from 'lucide-svelte/icons/swords';
	import ZapOff from 'lucide-svelte/icons/zap-off';
	import Button from './Button.svelte';
	import {
		calculateAttackMonsterDamage,
		calculateFiveFastAttacks,
		gameState,
		useHealthPotion
	} from '$lib/Stores/gameStats.svelte.js';
	import type { PlayerStatusEffect } from '$lib/Stores/gameStats.svelte.js';

	type DamageOverTimeEffect = Extract<PlayerStatusEffect, { type: 'burn' | 'poison' | 'slice' }>;

	function isDamageOverTimeEffect(effect: PlayerStatusEffect): effect is DamageOverTimeEffect {
		return effect.type === 'burn' || effect.type === 'poison' || effect.type === 'slice';
	}

	let attackBlockEffect = $derived(
		gameState.player.statusEffects.find(
			(effect) => effect.type === 'stun' || effect.type === 'freeze'
		)
	);
	let attackModifiers = $derived(
		gameState.player.statusEffects.filter(
			(effect) => effect.type === 'halveNextAttack' || effect.type === 'speedNextAttack'
		)
	);
	let damageOverTimeEffects = $derived(
		gameState.player.statusEffects.filter(isDamageOverTimeEffect)
	);
	let attackDescription = $derived.by(() => {
		if (attackBlockEffect?.type === 'freeze') return 'Frozen. Your next attack will be skipped.';
		if (attackBlockEffect?.type === 'stun') return 'Stunned. Your next attack will be skipped.';

		const effects = [
			...attackModifiers.map((effect) =>
				effect.type === 'halveNextAttack' ? 'half damage' : 'may miss'
			),
			...damageOverTimeEffects.map(
				(effect) => `${effect.type} deals ${effect.damage} damage after you act`
			)
		];
		return effects.length ? `Attack. Active effects: ${effects.join(', ')}.` : 'Attack';
	});

	onMount(() => {
		gameState.fastMode = localStorage.getItem('fastMode') === 'true';
	});

	function toggleFastMode() {
		gameState.fastMode = !gameState.fastMode;
		localStorage.setItem('fastMode', String(gameState.fastMode));
	}
</script>

<div
	class="mx-auto mt-2 grid w-full max-w-[840px] grid-cols-[3fr_1fr] gap-1 px-2 sm:mt-4 sm:gap-2 xl:mt-6 xl:max-w-[1120px] xl:gap-4"
	role="group"
	aria-label="Combat actions"
>
	<Button
		type="button"
		size={attackModifiers.length + damageOverTimeEffects.length > 0 ? 'status' : 'default'}
		aria-label={attackDescription}
		onclick={calculateAttackMonsterDamage}
		disabled={gameState.turnInProgress}
	>
		{#if attackBlockEffect?.type === 'freeze'}
			<Snowflake size={18} class="xl:size-6" aria-hidden="true" />
			<span>Frozen</span>
		{:else if attackBlockEffect?.type === 'stun'}
			<ZapOff size={18} class="xl:size-6" aria-hidden="true" />
			<span>Stunned</span>
		{:else}
			<span class="flex flex-col items-center justify-center leading-tight">
				<span class="flex items-center gap-1 text-base xl:text-xl"
					><Swords size={16} class="xl:size-6" aria-hidden="true" />Attack!</span
				>
				{#if attackModifiers.length > 0 || damageOverTimeEffects.length > 0}
					<span
						class="flex flex-wrap items-center justify-center gap-x-2 text-[9px] font-medium xl:text-xs"
					>
						{#each attackModifiers as effect (`modifier-${effect.type}`)}
							<span class="inline-flex items-center gap-0.5">
								{#if effect.type === 'halveNextAttack'}
									<ShieldMinus size={11} class="xl:size-4" aria-hidden="true" />
									Half damage
								{:else}
									<Gauge size={11} class="xl:size-4" aria-hidden="true" />
									May miss
								{/if}
							</span>
						{/each}
						{#each damageOverTimeEffects as effect, index (`dot-${effect.type}-${index}`)}
							<span
								class="inline-flex items-center gap-0.5"
								title={`${effect.type} deals ${effect.damage} damage after you act`}
							>
								{#if effect.type === 'burn'}
									<Flame size={11} class="xl:size-4" aria-hidden="true" />
								{:else if effect.type === 'poison'}
									<Skull size={11} class="xl:size-4" aria-hidden="true" />
								{:else}
									<Scissors size={11} class="xl:size-4" aria-hidden="true" />
								{/if}
								{effect.type}
								{effect.damage} after
							</span>
						{/each}
					</span>
				{/if}
			</span>
		{/if}
	</Button>
	<Button
		variant="outline"
		type="button"
		class="xl:text-xl"
		onclick={calculateFiveFastAttacks}
		disabled={gameState.turnInProgress}
	>
		x5
	</Button>
	<Button
		variant={gameState.fastMode ? 'primary' : 'subtle'}
		type="button"
		class="xl:text-xl"
		aria-pressed={gameState.fastMode}
		title="Skip the shop between monsters (tier rewards and blessings still appear)"
		onclick={toggleFastMode}
	>
		Fast Mode: {gameState.fastMode ? 'On' : 'Off'}
	</Button>
	<Button
		variant="outline"
		type="button"
		class="w-full min-w-0 p-0"
		onclick={useHealthPotion}
		disabled={gameState.turnInProgress ||
			gameState.player.health >= gameState.player.maxHealth ||
			gameState.inventory.healthPotions <= 0}
		aria-label="Use health potion"
		title="Use health potion"
	>
		<FlaskCanonical size={22} class="xl:size-7" />
		<span class="text-xs">{gameState.inventory.healthPotions}</span>
	</Button>
</div>
