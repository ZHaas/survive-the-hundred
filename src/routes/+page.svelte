<script lang="ts">
	import { fly } from 'svelte/transition';
	import StatsLayout from '../components/StatsLayout.svelte';
	import InventoryLayout from '../components/InventoryLayout.svelte';
	import MonsterLayout from '../components/MonsterLayout.svelte';
	import PlayerLayout from '../components/PlayerLayout.svelte';
	import MusicPlayer from '../components/MusicPlayer.svelte';
	import { heroes } from '../lib/data/heroes.js';
	import {
		advanceToNextMonster,
		buyPotion,
		buyStatUpgrade,
		chooseFinalBlessing,
		chooseTierUpgrade,
		gameState,
		getPotionPrice,
		getStatUpgradePrice,
		openShop
	} from '$lib/Stores/gameStats.svelte.js';
	import type { TierUpgrade, UpgradeablePlayerStat } from '$lib/Stores/gameStats.svelte.js';
	import { buildShareText, describeKiller, getElementStyle } from '$lib/share.js';
	import ShareRun from '../components/ShareRun.svelte';

	const pageDescription =
		'Choose a hero, build your stats, and see how many of 100 monsters you can defeat in this browser survival game.';
	const structuredData = {
		'@context': 'https://schema.org',
		'@type': 'VideoGame',
		name: 'Survive The Hundred',
		url: 'https://survivethehundred.com/',
		description: pageDescription,
		gamePlatform: 'Web browser'
	};
	const structuredDataJson = JSON.stringify(structuredData).replace(/</g, '\\u003c');
	const structuredDataScript =
		'<scr' + 'ipt type="application/ld+json">' + structuredDataJson + '</scr' + 'ipt>';

	//let purchasedCombatValue: number | undefined = undefined;
	let characterImage = $state<string | undefined>(undefined);
	let playerName = $state('');
	let tierStatPoint = $state<UpgradeablePlayerStat | null>(null);
	let killerStyle = $derived(getElementStyle(gameState.monster?.element));
	let shareUrl = $derived(typeof window === 'undefined' ? '' : window.location.origin);
	let shareText = $derived(
		buildShareText({
			defeated: gameState.numberOfMonstersDefeated,
			total: gameState.monsterOrder.length,
			won: gameState.runWon,
			killerElement: gameState.monster?.element,
			blessing: gameState.finalBlessing,
			url: shareUrl
		})
	);
	const shopStats: { key: UpgradeablePlayerStat; label: string }[] = [
		{ key: 'attack', label: 'Attack' },
		{ key: 'defense', label: 'Defense' },
		{ key: 'healthRegen', label: 'Health Regeneration' },
		{ key: 'magicPower', label: 'Magic' },
		{ key: 'magicDefense', label: 'Magic Defense' }
	];

	let fastModeSkip = $derived(
		gameState.fastMode &&
			gameState.monsterDefeated &&
			!gameState.shopOpen &&
			!gameState.runWon &&
			!gameState.runLost &&
			!gameState.tierUpgradePending &&
			!gameState.bossBlessingPending
	);
	let showDefeatedMonsterModal = $derived(
		!fastModeSkip &&
			(gameState.runLost ||
				gameState.bossBlessingPending ||
				gameState.monsterDefeated ||
				gameState.shopOpen ||
				gameState.tierUpgradePending)
	);

	$effect(() => {
		if (!fastModeSkip) return;
		// Short pause so the killing blow can be read before the next monster appears.
		const timer = setTimeout(advanceToNextMonster, 900);
		return () => clearTimeout(timer);
	});

	function selectTierUpgrade(upgrade: TierUpgrade) {
		if (!tierStatPoint) return;
		if (chooseTierUpgrade(upgrade, tierStatPoint)) tierStatPoint = null;
	}
</script>

<svelte:head>
	<title>Survive The Hundred | Browser Survival Game</title>
	<meta name="description" content={pageDescription} />
	<link rel="canonical" href="https://survivethehundred.com/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Survive The Hundred" />
	<meta property="og:title" content="Survive The Hundred | Browser Survival Game" />
	<meta property="og:description" content={pageDescription} />
	<meta property="og:url" content="https://survivethehundred.com/" />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="Survive The Hundred | Browser Survival Game" />
	<meta name="twitter:description" content={pageDescription} />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD is static and `<` is escaped above. -->
	{@html structuredDataScript}
</svelte:head>

{#if showDefeatedMonsterModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
		<dialog
			open
			class="metal-mania static m-0 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border-2 border-orange-200 bg-cyan-950 p-6 text-orange-100 shadow-2xl"
			aria-labelledby="run-dialog-title"
		>
			{#if gameState.runLost}
				<h2 id="run-dialog-title" class="text-center text-4xl text-red-300">Run Lost</h2>
				<img
					src={killerStyle.grave}
					alt="{killerStyle.label} gravestone"
					class="mx-auto mt-4 h-40 w-auto object-contain"
				/>
				<p class="mt-4 text-center text-lg">
					{playerName || 'Your hero'} fell to {describeKiller(gameState.monster?.element)} after defeating
					{gameState.numberOfMonstersDefeated} monsters.
				</p>
				<ShareRun text={shareText} url={shareUrl} label="Share Your Run" />
				<button
					type="button"
					class="mt-3 w-full rounded-lg border-2 border-orange-200 px-5 py-3 text-xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950"
					onclick={() => window.location.reload()}
				>
					Start New Run
				</button>
			{:else if gameState.bossBlessingPending}
				<h2 id="run-dialog-title" class="text-center text-3xl text-orange-200">Final Blessing</h2>
				<p class="mt-2 text-center text-orange-100/80">Choose one blessing for the boss fight.</p>
				<div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10"
						onclick={() => chooseFinalBlessing('physicalShield')}
					>
						<span class="block text-lg text-orange-200">Physical Shield</span>
						<span class="mt-1 block text-sm text-orange-100/75"
							>Block the first 100 physical damage.</span
						>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10"
						onclick={() => chooseFinalBlessing('magicShield')}
					>
						<span class="block text-lg text-orange-200">Magic Shield</span>
						<span class="mt-1 block text-sm text-orange-100/75"
							>Block the first 100 magic damage.</span
						>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10"
						onclick={() => chooseFinalBlessing('statusShield')}
					>
						<span class="block text-lg text-orange-200">Ability Shield</span>
						<span class="mt-1 block text-sm text-orange-100/75"
							>Cancel the effects of the next 3 monster abilities.</span
						>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10"
						onclick={() => chooseFinalBlessing('revivePotion')}
					>
						<span class="block text-lg text-orange-200">Auto Potion</span>
						<span class="mt-1 block text-sm text-orange-100/75">The first time you would die, a carried potion is used automatically.</span>
					</button>
				</div>
			{:else if gameState.runWon}
				<h2 id="run-dialog-title" class="text-center text-4xl text-orange-200">Victory!</h2>
				<p class="mt-4 text-center text-lg">
					{playerName} defeated all {gameState.monsterOrder.length} monsters.
				</p>
				<ShareRun text={shareText} url={shareUrl} label="Share Your Victory" />
			{:else if gameState.tierUpgradePending}
				<h2 id="run-dialog-title" class="text-center text-3xl text-orange-200">
					Tier {Math.floor(gameState.numberOfMonstersDefeated / 10) + 1} Reached
				</h2>
				<p class="mt-2 text-center text-orange-100/80">
					Level up! But... the monsters are getting stronger... Here's a free stat point, and a
					permanent boon to help!
				</p>
				<div
					class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5"
					role="radiogroup"
					aria-label="Stat point"
				>
					{#each shopStats as stat (stat.key)}
						<button
							type="button"
							role="radio"
							aria-checked={tierStatPoint === stat.key}
							class="border p-2 text-center text-sm transition {tierStatPoint === stat.key
								? 'border-orange-200 bg-orange-200 text-cyan-950'
								: 'border-orange-200/40 text-orange-100 hover:bg-orange-200/10'}"
							onclick={() => (tierStatPoint = stat.key)}
						>
							+1 {stat.label}
							<span class="block text-xs opacity-75">Now {gameState.player[stat.key]}</span>
						</button>
					{/each}
				</div>
				<div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('health')}
					>
						<span class="block text-lg text-orange-200">Vitality</span>
						<span class="mt-1 block text-sm text-orange-100/75">Increase max health by 50.</span>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('gold')}
					>
						<span class="block text-lg text-orange-200">Midas Touch</span>
						<span class="mt-1 block text-sm text-orange-100/75">
							Gain +10% gold from future rewards. Current bonus: {Math.round(
								gameState.goldBonus * 100
							)}%.
						</span>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('potions')}
					>
						<span class="block text-lg text-orange-200">Potion Satchel</span>
						<span class="mt-1 block text-sm text-orange-100/75">
							Raise capacity to {gameState.inventory.maxPotions + 1} and refill all potions.
						</span>
					</button>
					<button
						type="button"
						class="border border-orange-200/40 p-4 text-left transition hover:bg-orange-200/10 disabled:cursor-not-allowed disabled:opacity-50"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('magic')}
					>
						<span class="block text-lg text-orange-200">Arcane Attunement</span>
						<span class="mt-1 block text-sm text-orange-100/75">
							+5% magic hit chance and +1 magic power. Current chance:
							{20 + Math.round(gameState.player.magicHitBonus * 100)}%.
						</span>
					</button>
				</div>
			{:else if gameState.shopOpen}
				<h2 id="run-dialog-title" class="text-center text-3xl text-orange-200">Shop</h2>
				<p class="mt-2 text-center text-lg">Gold: {gameState.inventory.gold}</p>
				<div class="mt-5 border-b border-orange-200/40 py-4">
					<div class="flex items-center justify-between gap-4">
						<div>
							<h3 class="text-xl text-orange-100">Health Potion</h3>
							<p class="text-sm text-orange-100/70">
								Carried: {gameState.inventory.healthPotions}/{gameState.inventory.maxPotions}
							</p>
						</div>
						<button
							type="button"
							class="rounded border border-orange-200 px-4 py-2 text-orange-100 transition hover:bg-orange-200 hover:text-cyan-950 disabled:cursor-not-allowed disabled:opacity-50"
							disabled={gameState.inventory.healthPotions >= gameState.inventory.maxPotions ||
								gameState.inventory.gold < getPotionPrice()}
							onclick={buyPotion}
						>
							{gameState.inventory.healthPotions >= gameState.inventory.maxPotions
								? 'Sold Out'
								: `Buy · ${getPotionPrice()} gold`}
						</button>
					</div>
				</div>
				<div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each shopStats as stat (stat.key)}
						<div class="flex items-center justify-between gap-3 border border-orange-200/25 p-3">
							<div>
								<h3 class="text-lg text-orange-100">
									{stat.label} +1
								</h3>
								<p class="text-sm text-orange-100/70">
									Current: {gameState.player[stat.key]}{stat.key === 'healthRegen' ? '%' : ''}
								</p>
							</div>
							<button
								type="button"
								class="shrink-0 rounded border border-orange-200 px-3 py-2 text-sm text-orange-100 transition hover:bg-orange-200 hover:text-cyan-950 disabled:cursor-not-allowed disabled:opacity-50"
								disabled={gameState.inventory.gold < getStatUpgradePrice(stat.key)}
								onclick={() => buyStatUpgrade(stat.key)}
							>
								{getStatUpgradePrice(stat.key)} gold
							</button>
						</div>
					{/each}
				</div>
				<button
					type="button"
					class="mt-6 w-full rounded-lg border-2 border-orange-200 px-5 py-3 text-xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950"
					onclick={advanceToNextMonster}
				>
					Fight Next Monster
				</button>
			{:else}
				<h2 id="run-dialog-title" class="text-center text-3xl text-orange-200">
					Monster Defeated!
				</h2>
				<p class="mt-3 text-center text-orange-100">
					{gameState.monster?.name} defeated · +{gameState.lastGoldReward} gold
				</p>
				<p class="mt-1 text-center text-sm text-orange-100/70">
					{gameState.numberOfMonstersDefeated} / {gameState.monsterOrder.length} monsters
				</p>
				<div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
					<button
						type="button"
						class="rounded-lg border-2 border-orange-200 px-5 py-3 text-xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950"
						onclick={openShop}
					>
						Open Shop
					</button>
					<button
						type="button"
						class="rounded-lg border-2 border-orange-200 px-5 py-3 text-xl font-bold text-orange-200 transition hover:bg-orange-200 hover:text-cyan-950"
						onclick={advanceToNextMonster}
					>
						Fight Next Monster
					</button>
				</div>
			{/if}
		</dialog>
	</div>
{/if}

<div class="min-h-screen w-full overflow-x-hidden overflow-y-auto bg-cyan-950">
	<MusicPlayer />
	<div class="flex min-h-screen w-full flex-col items-center">
		<div class="mt-10">
			<h1 class="metal-mania text-8xl text-orange-200">
				<span in:fly={{ x: -300, duration: 700 }} style="position: relative; z-index: 2;">Survive</span>
				<span
					in:fly={{ x: 300, duration: 700, delay: 200 }}
					style="display: block; margin-left: 4rem; position: relative; left: 1.5rem; z-index: 1;"
					>The Hundred</span
				>
			</h1>
		</div>
		<p class="mt-3 max-w-2xl px-4 text-center text-orange-100/80">
			{pageDescription}
		</p>
		{#if characterImage === undefined}
			<!-- Character image not set -->
			<div class="flex flex-wrap gap-4">
				{#each heroes as hero (hero.id)}
					<button
						type="button"
						class="animated-border hero-select mt-5 cursor-pointer"
						aria-label={`Select ${hero.name}`}
						onclick={() => (characterImage = hero.image)}
					>
						<img src={hero.image} alt="" class="max-h-96" />
					</button>
				{/each}
			</div>
			<h3 class="metal-mania mt-8 text-4xl text-orange-200">Select your Hero</h3>
		{/if}

		{#if characterImage !== undefined}
			<!-- add combat layout component here -->
			<div class="mt-10 flex gap-10">
				<StatsLayout />
				<InventoryLayout />
			</div>

			<div
				class="mt-10 flex w-full flex-row flex-wrap items-start justify-center gap-12 bg-cyan-950 px-4 pb-10"
			>
				<PlayerLayout {characterImage} bind:playerName />
				<MonsterLayout />
			</div>
		{/if}
	</div>
</div>

<style>
	.hero-select {
		overflow: hidden;
		border-radius: 1rem;
		padding: 3px;
	}

	.hero-select img {
		position: relative;
		z-index: 1;
		display: block;
		border-radius: calc(1rem - 3px);
	}
</style>
