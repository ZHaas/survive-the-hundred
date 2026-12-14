<script lang="ts">
	import Dices from 'lucide-svelte/icons/dices';
	import { fly } from 'svelte/transition';
	import { onMount } from 'svelte';
	import Button from './Button.svelte';
	import HealthMeter from './HealthMeter.svelte';
	import { gameState, openInitialShop } from '$lib/Stores/gameStats.svelte.js';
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

	function getStatusBorderColor(effect: PlayerStatusEffect): string {
		switch (effect.type) {
			case 'burn':
				return '#ef4444';
			case 'poison':
				return '#22c55e';
			case 'slice':
				return '#f97316';
			case 'stun':
			case 'speedNextAttack':
				return '#facc15';
			case 'freeze':
				return '#38bdf8';
			case 'halveNextAttack':
				return '#a855f7';
		}
	}

	let statusBorderColor = $derived(
		gameState.player.statusEffects[0]
			? getStatusBorderColor(gameState.player.statusEffects[0])
			: null
	);

	onMount(() => {
		if (!playerName.trim()) generateFantasyName();
		nameInput?.focus();
		show = true;
	});
</script>

<div
	class="metal-mania flex h-full min-h-0 w-full max-w-[400px] min-w-0 flex-col items-center justify-start rounded-lg border-2 border-orange-200 p-2 sm:min-h-[600px] sm:p-6 xl:min-h-[640px] xl:max-w-[520px] xl:p-8"
	style:border-color={statusBorderColor ?? '#fed7aa'}
	style:box-shadow={statusBorderColor ? `0 0 18px -8px ${statusBorderColor}` : null}
>
	{#if show}
		<div in:fly={{ y: -60, duration: 400, delay: 20 }} class="flex w-full flex-col items-center">
			<h2
				class="mb-1 flex min-h-8 w-full items-center justify-center text-center text-sm leading-tight text-orange-100 sm:mb-2 sm:h-14 sm:text-2xl xl:text-3xl"
			>
				{playerName}
			</h2>
			<HealthMeter
				current={gameState.player.health}
				maximum={gameState.player.maxHealth}
				color={statusBorderColor ?? '#fdba74'}
			/>
			{#if characterImage}
				<div
					class="relative mt-2 aspect-[2/3] w-full max-w-[352px] items-center justify-center overflow-hidden rounded-lg sm:mt-4 sm:aspect-auto sm:h-72 xl:h-80 xl:max-w-[440px]"
				>
					{#key gameState.damageEvents.player}
						<img
							src={characterImage}
							alt="Selected hero"
							class="block h-full w-full object-contain"
							class:damage-shake={gameState.damageEvents.player > 0}
						/>
					{/key}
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
			<p
				class="mt-2 h-10 w-full overflow-hidden text-center text-[10px] leading-tight text-orange-100 sm:h-12 sm:text-sm"
				role="status"
				aria-live="polite"
			>
				{gameState.lastPlayerMove || ' '}
			</p>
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
						class="h-12 min-w-0 flex-1 border-b border-orange-200/70 bg-transparent px-2 text-center text-xl tracking-wider outline-none placeholder:text-orange-100/60 focus:border-orange-100"
						maxlength="32"
						spellcheck="false"
						autocomplete="off"
						placeholder="Enter player name"
					/>
					<Button
						variant="icon"
						type="button"
						class="shrink-0"
						aria-label="Generate fantasy name"
						title="Generate fantasy name"
						onclick={generateFantasyName}
					>
						<Dices size={20} />
					</Button>
				</div>
				<Button type="submit" class="w-full text-xl" disabled={!playerName.trim()}>
					Begin Run
				</Button>
			</form>
		</dialog>
	</div>
{/if}
