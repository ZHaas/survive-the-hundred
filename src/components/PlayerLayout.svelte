<script lang="ts">
	import Dices from 'lucide-svelte/icons/Dices';
	import FlaskCanonical from 'lucide-svelte/icons/flask-conical';
	import { fly } from 'svelte/transition';
	import { onMount } from 'svelte';
	import {
		calculateAttackMonsterDamage,
		calculateFiveFastAttacks,
		gameState,
		openInitialShop,
		useHealthPotion
	} from '$lib/Stores/gameStats.svelte.js';
	import type { PlayerStatusEffect } from '$lib/Stores/gameStats.svelte.js';

	type Props = {
		characterImage?: string;
		playerName?: string;
	};

	let { characterImage, playerName = $bindable('') }: Props = $props();
	let show = $state(false);
	let nameConfirmed = $state(false);
	let nameInput = $state<HTMLInputElement>();

	const fantasyFirstNames = [
		'Aelric',
		'Brynja',
		'Caelan',
		'Dain',
		'Eira',
		'Fenric',
		'Gwyne',
		'Kael',
		'Lyra',
		'Mira',
		'Nyx',
		'Orin',
		'Runa',
		'Soren',
		'Thorne',
		'Vaelis'
	];
	const fantasyEpithets = [
		'Ashbane',
		'Brightshield',
		'Dawnstrider',
		'Emberfall',
		'Fellhammer',
		'Grimward',
		'Ironheart',
		'Moonblade',
		'Nightwarden',
		'Oathkeeper',
		'Stormborn',
		'Thornweaver',
		'Valeguard',
		'Wildforge',
		'Wyrmcleaver',
		'Starfall'
	];

	function generateFantasyName() {
		const firstName = fantasyFirstNames[Math.floor(Math.random() * fantasyFirstNames.length)];
		const epithet = fantasyEpithets[Math.floor(Math.random() * fantasyEpithets.length)];
		playerName = `${firstName} ${epithet}`;
	}

	function confirmPlayerName(event: SubmitEvent) {
		event.preventDefault();
		if (!playerName.trim()) return;
		playerName = playerName.trim();
		nameConfirmed = true;
		openInitialShop();
	}

	function describeStatus(effect: PlayerStatusEffect): string {
		switch (effect.type) {
			case 'burn':
			case 'poison':
			case 'slice':
				return `${effect.type} (${effect.turnsRemaining} turns)`;
			case 'stun':
			case 'freeze':
				return `${effect.type} (next attack)`;
			case 'halveNextAttack':
				return 'Blast (next attack half damage)';
			case 'speedNextAttack':
				return 'Speed (next attack may miss)';
		}
	}

	onMount(() => {
		if (!playerName.trim()) generateFantasyName();
		gameState.fastMode = localStorage.getItem('fastMode') === 'true';
		nameInput?.focus();
		show = true;
	});

	function toggleFastMode() {
		gameState.fastMode = !gameState.fastMode;
		localStorage.setItem('fastMode', String(gameState.fastMode));
	}
</script>

<div
	class="metal-mania flex min-h-[600px] w-[400px] flex-col items-center justify-start rounded-lg border-2 border-orange-200 p-6"
>
	{#if show}
		<div in:fly={{ y: -60, duration: 400, delay: 20 }} class="flex w-full flex-col items-center">
			<h2
				class="mb-2 flex h-14 w-full items-center justify-center text-center text-2xl text-orange-100"
			>
				{playerName}
			</h2>
			<div class="flex h-24 w-full items-center justify-center gap-6">
				<button
					class="animated-border rounded-lg border-2 border-orange-200 bg-transparent px-6 py-1 text-2xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950 disabled:cursor-not-allowed disabled:opacity-60"
					onclick={calculateAttackMonsterDamage}
					disabled={gameState.turnInProgress}
				>
					Attack!
				</button>
				<button
					class="h-[40px] min-w-[72px] rounded-lg border-2 border-orange-200 px-3 text-2xl font-bold transition
					{gameState.turnInProgress
						? 'cursor-not-allowed bg-gray-400 text-gray-600 opacity-60'
						: 'bg-transparent text-orange-200 hover:bg-orange-200 hover:text-cyan-950'}"
					onclick={calculateFiveFastAttacks}
					disabled={gameState.turnInProgress}
				>
					x5
				</button>
				<button
					class="relative flex h-[40px] w-[40px] items-center justify-center rounded-lg border-2 border-orange-200 transition
					{gameState.turnInProgress ||
					gameState.player.health >= gameState.player.maxHealth ||
					gameState.inventory.healthPotions <= 0
						? 'cursor-not-allowed bg-gray-400 text-gray-600 opacity-60'
						: 'bg-transparent text-orange-200 hover:bg-orange-200 hover:text-cyan-950'}"
					onclick={useHealthPotion}
					disabled={gameState.turnInProgress ||
						gameState.player.health >= gameState.player.maxHealth ||
						gameState.inventory.healthPotions <= 0}
					aria-label="Use health potion"
					title="Use health potion"
				>
					<FlaskCanonical size={24} />
					<span
						class="absolute -right-2 -top-2 min-w-5 rounded-full border border-orange-200 bg-cyan-950 px-1 text-xs font-bold leading-5 text-orange-100"
					>
						{gameState.inventory.healthPotions}
					</span>
				</button>
			</div>
			<div
				class="order-2 mt-4 flex h-20 w-full max-w-[352px] shrink-0 flex-col items-center justify-center overflow-y-auto border-y border-orange-200/50 bg-slate-950/40 px-3 py-2 text-center"
				role="status"
				aria-live="polite"
				aria-label="Your last move and active effects"
			>
				{#if gameState.lastPlayerMove}
					<span class="text-xs font-bold text-orange-200 uppercase">Your last move</span>
					<p class="mt-1 text-sm leading-snug text-orange-50">{gameState.lastPlayerMove}</p>
				{/if}
				{#if gameState.player.statusEffects.length > 0}
					<div class="flex flex-wrap justify-center gap-2 py-1">
						{#each gameState.player.statusEffects as effect, index (`${effect.type}-${index}`)}
							<span
								class="rounded border border-rose-300/70 bg-rose-950/70 px-2 py-1 text-center text-sm text-orange-100"
							>
								{describeStatus(effect)}
							</span>
						{/each}
					</div>
				{/if}
			</div>
			{#if characterImage}
				<button
					type="button"
					class="order-1 mt-4 rounded-full border px-4 py-1 text-sm font-bold transition
					{gameState.fastMode
						? 'border-orange-200 bg-orange-200 text-cyan-950'
						: 'border-orange-200/60 text-orange-200 hover:bg-orange-200/10'}"
					aria-pressed={gameState.fastMode}
					title="Skip the shop between monsters (tier rewards and blessings still appear)"
					onclick={toggleFastMode}
				>
					Fast Mode: {gameState.fastMode ? 'On' : 'Off'}
				</button>
				<div
					class="relative order-1 mt-2 flex h-72 w-full max-w-[352px] items-center justify-center overflow-hidden rounded-lg"
				>
					<img
						src={characterImage}
						alt="Selected hero"
						class="block max-h-full max-w-full object-contain"
					/>
					{#if gameState.combatMessages.player.text}
						{#key gameState.combatMessages.player.id}
							<span
								class="combat-message-overlay"
								role="status"
								aria-live="polite"
								aria-atomic="true"
							>
								{gameState.combatMessages.player.text}
							</span>
						{/key}
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>

{#if characterImage && !nameConfirmed}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
		role="presentation"
	>
		<dialog
			open
			class="metal-mania static m-0 w-full max-w-md rounded-lg border-2 border-orange-200 bg-cyan-950 p-6 text-orange-100 shadow-2xl"
			aria-labelledby="player-name-title"
		>
			<h2 id="player-name-title" class="mb-2 text-center text-3xl text-orange-200">
				Name Your Hero
			</h2>
			<p class="mb-5 text-center">Choose a name for this run.</p>
			<form class="flex flex-col gap-5" onsubmit={confirmPlayerName}>
				<div class="flex items-center gap-2">
					<label class="sr-only" for="player-name">Player name</label>
					<input
						id="player-name"
						bind:this={nameInput}
						bind:value={playerName}
						maxlength="32"
						spellcheck="false"
						autocomplete="off"
						placeholder="Enter player name"
						class="min-w-0 flex-1 border-b border-orange-200/70 bg-transparent px-2 py-2 text-center text-xl outline-none placeholder:text-orange-100/60 focus:border-orange-100"
					/>
					<button
						type="button"
						class="flex size-11 shrink-0 items-center justify-center rounded border border-orange-200/60 transition hover:bg-orange-200 hover:text-cyan-950 focus-visible:outline-2 focus-visible:outline-orange-100"
						aria-label="Generate fantasy name"
						title="Generate fantasy name"
						onclick={generateFantasyName}
					>
						<Dices size={20} />
					</button>
				</div>
				<button
					type="submit"
					class="rounded-lg border-2 border-orange-200 px-6 py-2 text-xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950 disabled:cursor-not-allowed disabled:opacity-50"
					disabled={!playerName.trim()}
				>
					Begin Run
				</button>
			</form>
		</dialog>
	</div>
{/if}
