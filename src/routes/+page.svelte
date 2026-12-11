<script lang="ts">
	import { getContext } from 'svelte';
	import { fly } from 'svelte/transition';
	import FlaskCanonical from 'lucide-svelte/icons/flask-conical';
	import Gem from 'lucide-svelte/icons/gem';
	import HeartPulse from 'lucide-svelte/icons/heart-pulse';
	import Shield from 'lucide-svelte/icons/shield';
	import ShieldPlus from 'lucide-svelte/icons/shield-plus';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Swords from 'lucide-svelte/icons/swords';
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
	import { authContextKey, type AuthContext } from '$lib/auth-context.js';
	import Button from '../components/Button.svelte';
	import CombatControls from '../components/CombatControls.svelte';
	import MagicDefenseIcon from '../components/MagicDefenseIcon.svelte';
	import ShareRun from '../components/ShareRun.svelte';
	import { supabase } from '$lib/supabaseClient.js';
	const auth = getContext<AuthContext>(authContextKey);

	let loginEmail = $state('');
	let emailLoginMessage = $state('');
	let emailLoginPending = $state(false);
	const authCallbackUrl = () => new URL('/auth/callback', window.location.origin).toString();

	async function loginWithGoogle() {
		await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: {
				redirectTo: authCallbackUrl()
			}
		});
	}

	async function loginWithFacebook() {
		await supabase.auth.signInWithOAuth({
			provider: 'facebook',
			options: {
				redirectTo: authCallbackUrl()
			}
		});
	}

	async function loginWithEmail(event: SubmitEvent) {
		event.preventDefault();
		emailLoginPending = true;
		emailLoginMessage = '';

		try {
			const { error } = await supabase.auth.signInWithOtp({
				email: loginEmail.trim(),
				options: { emailRedirectTo: authCallbackUrl() }
			});
			if (error) throw error;
			emailLoginMessage = 'Check your email for a sign-in link.';
		} catch (error) {
			emailLoginMessage = error instanceof Error ? error.message : 'Could not send a sign-in link.';
		} finally {
			emailLoginPending = false;
		}
	}

	async function logout() {
		await supabase.auth.signOut();
	}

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
	const shopStats: {
		key: UpgradeablePlayerStat;
		label: string;
		icon: 'swords' | 'shield' | 'heart' | 'sparkles' | 'magicShield';
	}[] = [
		{ key: 'attack', label: 'Attack', icon: 'swords' },
		{ key: 'defense', label: 'Defense', icon: 'shield' },
		{ key: 'healthRegen', label: 'Health Regeneration', icon: 'heart' },
		{ key: 'magicPower', label: 'Magic', icon: 'sparkles' },
		{ key: 'magicDefense', label: 'Magic Defense', icon: 'magicShield' }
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

{#if auth.user}
	<p>Logged in as {auth.user.email}</p>
{/if}

{#if showDefeatedMonsterModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
		<dialog
			open
			class="metal-mania static m-0 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border-2 border-orange-200 bg-cyan-950 p-3 text-orange-100 shadow-2xl sm:p-6 xl:max-w-4xl xl:p-8 2xl:max-w-5xl"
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
				<Button
					variant="outline"
					type="button"
					class="mt-3 w-full text-xl"
					onclick={() => window.location.reload()}
				>
					Start New Run
				</Button>
			{:else if gameState.bossBlessingPending}
				<h2 id="run-dialog-title" class="text-center text-3xl text-orange-200">Final Blessing</h2>
				<p class="mt-2 text-center text-orange-100/80">Choose one blessing for the boss fight.</p>
				<div class="mt-5 grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-2">
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						onclick={() => chooseFinalBlessing('physicalShield')}
					>
						<ShieldPlus size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0">
							<span class="block text-lg text-orange-200">Physical Shield</span>
							<span class="mt-1 block text-sm text-orange-100/75"
								>Block the first 100 physical damage.</span
							>
						</span>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						onclick={() => chooseFinalBlessing('magicShield')}
					>
						<Sparkles size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Magic Shield</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>Block the first 100 magic damage.</span
							></span
						>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						onclick={() => chooseFinalBlessing('statusShield')}
					>
						<Shield size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Ability Shield</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>Cancel the effects of the next 3 monster abilities.</span
							></span
						>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						onclick={() => chooseFinalBlessing('revivePotion')}
					>
						<FlaskCanonical size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Auto Potion</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>The first time you would die, a carried potion is used automatically.</span
							></span
						>
					</Button>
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
						<Button
							variant="card"
							type="button"
							role="radio"
							aria-checked={tierStatPoint === stat.key}
							selected={tierStatPoint === stat.key}
							class="text-center text-sm"
							onclick={() => (tierStatPoint = stat.key)}
						>
							+1 {stat.label}
							<span class="block text-xs opacity-75">Now {gameState.player[stat.key]}</span>
						</Button>
					{/each}
				</div>
				<div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('health')}
					>
						<HeartPulse size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Vitality</span><span
								class="mt-1 block text-sm text-orange-100/75">Increase max health by 50.</span
							></span
						>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('gold')}
					>
						<Gem size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Midas Touch</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>Gain +10% gold from future rewards. Current bonus: {Math.round(
									gameState.goldBonus * 100
								)}%.</span
							></span
						>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('potions')}
					>
						<FlaskCanonical size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Potion Satchel</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>Raise capacity to {gameState.inventory.maxPotions + 1} and refill all potions.</span
							></span
						>
					</Button>
					<Button
						variant="card"
						type="button"
						class="w-full justify-start gap-4 text-left xl:min-h-28"
						disabled={!tierStatPoint}
						onclick={() => selectTierUpgrade('magic')}
					>
						<Sparkles size={24} class="shrink-0 text-orange-200" aria-hidden="true" />
						<span class="min-w-0"
							><span class="block text-lg text-orange-200">Arcane Attunement</span><span
								class="mt-1 block text-sm text-orange-100/75"
								>+5% magic hit chance and +1 magic power. Current chance: {20 +
									Math.round(gameState.player.magicHitBonus * 100)}%.</span
							></span
						>
					</Button>
				</div>
			{:else if gameState.shopOpen}
				<div class="flex items-center justify-between gap-3">
					<h2 id="run-dialog-title" class="text-2xl text-orange-200 sm:text-3xl xl:text-4xl">
						Shop
					</h2>
					<p
						class="flex items-center gap-2 font-sans text-base font-semibold text-orange-100 sm:text-lg xl:text-2xl"
					>
						<Gem size={20} class="text-orange-200 xl:size-7" aria-hidden="true" />
						{gameState.inventory.gold} gold
					</p>
				</div>
				<div class="mt-3 grid grid-cols-1 gap-2 sm:mt-4 sm:gap-3 xl:grid-cols-2 xl:gap-4">
					<div
						class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border border-orange-200/25 p-2 sm:gap-3 sm:p-3 xl:col-start-2 xl:row-start-2 xl:gap-4 xl:p-5"
					>
						<span
							class="flex size-8 items-center justify-center rounded border border-orange-200/30 text-orange-200 sm:size-10 xl:size-14"
						>
							<FlaskCanonical size={20} class="sm:size-[22px] xl:size-8" aria-hidden="true" />
						</span>
						<div class="min-w-0">
							<h3 class="text-base tracking-wider text-orange-100 sm:text-lg xl:text-xl">
								Health Potion
							</h3>
							<p
								class="text-xs leading-relaxed tracking-widest text-orange-100/80 sm:text-sm xl:text-base"
							>
								Carried: {gameState.inventory.healthPotions}/{gameState.inventory.maxPotions}
							</p>
						</div>
						<Button
							type="button"
							size="small"
							variant="primary"
							class="px-2 font-sans text-sm sm:text-base"
							disabled={gameState.inventory.healthPotions >= gameState.inventory.maxPotions ||
								gameState.inventory.gold < getPotionPrice()}
							onclick={buyPotion}
						>
							{gameState.inventory.healthPotions >= gameState.inventory.maxPotions
								? 'Sold Out'
								: `${getPotionPrice()} gold`}
						</Button>
					</div>
					{#each shopStats as stat (stat.key)}
						<div
							class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border border-orange-200/25 p-2 sm:gap-3 sm:p-3 xl:gap-4 xl:p-5"
						>
							<span
								class="flex size-8 items-center justify-center rounded border border-orange-200/30 text-orange-200 sm:size-10 xl:size-14"
							>
								{#if stat.icon === 'swords'}
									<Swords size={20} class="sm:size-[22px] xl:size-8" aria-hidden="true" />
								{:else if stat.icon === 'shield'}
									<ShieldPlus size={20} class="sm:size-[22px] xl:size-8" aria-hidden="true" />
								{:else if stat.icon === 'heart'}
									<HeartPulse size={20} class="sm:size-[22px] xl:size-8" aria-hidden="true" />
								{:else if stat.icon === 'sparkles'}
									<Sparkles size={20} class="sm:size-[22px] xl:size-8" aria-hidden="true" />
								{:else}
									<MagicDefenseIcon size={20} class="text-orange-200 sm:size-[22px] xl:size-8" />
								{/if}
							</span>
							<div class="min-w-0">
								<h3 class="text-base text-orange-100 sm:text-lg xl:text-xl">
									{stat.label} +1
								</h3>
								<p
									class="text-xs leading-relaxed tracking-widest text-orange-100/80 sm:text-sm xl:text-base"
								>
									Current: {gameState.player[stat.key]}{stat.key === 'healthRegen' ? '%' : ''}
								</p>
							</div>
							<Button
								type="button"
								size="small"
								class="px-2 font-sans text-sm sm:text-base"
								disabled={gameState.inventory.gold < getStatUpgradePrice(stat.key)}
								onclick={() => buyStatUpgrade(stat.key)}
							>
								{getStatUpgradePrice(stat.key)} gold
							</Button>
						</div>
					{/each}
				</div>
				<Button
					type="button"
					size="compact"
					variant="outline"
					class="metal-mania mt-3 w-full text-base font-semibold tracking-wide sm:mt-6 sm:text-xl xl:text-2xl"
					onclick={advanceToNextMonster}
				>
					Fight Next Monster
				</Button>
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
					<Button type="button" variant="outline" class="text-xl" onclick={openShop}>
						Open Shop
					</Button>
					<Button type="button" variant="outline" class="text-xl" onclick={advanceToNextMonster}>
						Fight Next Monster
					</Button>
				</div>
			{/if}
		</dialog>
	</div>
{/if}

<div class="min-h-screen w-full overflow-x-hidden overflow-y-auto bg-cyan-950">
	<section class="mx-auto w-full max-w-md px-4 sm:mt-5" aria-label="Account">
		<details>
			<summary
				class="flex h-8 cursor-pointer items-center justify-center rounded border border-orange-200/50 px-3 text-xs font-bold text-orange-200 hover:bg-orange-200/10 sm:h-12 sm:text-sm"
			>
				{auth.user ? 'Account' : 'Sign in'}
			</summary>
			<div class="mt-3 flex flex-col gap-3">
				<form class="flex gap-2" onsubmit={loginWithEmail}>
					<label class="sr-only" for="login-email">Email address</label>
					<input
						id="login-email"
						class="h-12 min-w-0 flex-1 rounded border border-orange-200/60 bg-cyan-900 px-3 text-orange-50 placeholder:text-orange-100/50 focus-visible:outline-2 focus-visible:outline-orange-200"
						type="email"
						bind:value={loginEmail}
						autocomplete="email"
						placeholder="Email address"
						required
					/>
					<Button
						class="shrink-0 px-2 text-xs sm:px-4 sm:text-sm"
						type="submit"
						disabled={emailLoginPending}
					>
						{emailLoginPending ? 'Sending…' : 'Login with Email'}
					</Button>
				</form>
				{#if emailLoginMessage}
					<p class="text-sm text-orange-100" role="status" aria-live="polite">
						{emailLoginMessage}
					</p>
				{/if}
				<div class="grid grid-cols-2 gap-2">
					<Button
						variant="subtle"
						class="min-w-0 px-2 text-xs"
						type="button"
						onclick={loginWithGoogle}>Login with Google</Button
					>
					<Button
						variant="subtle"
						class="min-w-0 px-2 text-xs"
						type="button"
						onclick={loginWithFacebook}>Login with Facebook</Button
					>
				</div>
				{#if auth.user}
					<Button variant="subtle" onclick={logout}>Logout</Button>
				{/if}
			</div>
		</details>
	</section>
	<MusicPlayer />
	<div class="flex min-h-screen w-full flex-col items-center">
		<div class="mt-8 w-full px-3 text-center sm:mt-10" class:hidden={characterImage !== undefined}>
			<h1 class="metal-mania text-5xl leading-tight text-orange-200 sm:text-8xl xl:text-9xl">
				<span in:fly={{ x: -300, duration: 700 }} style="position: relative; z-index: 2;"
					>Survive</span
				>
				<span
					in:fly={{ x: 300, duration: 700, delay: 200 }}
					style="display: block; position: relative; z-index: 1;">The Hundred</span
				>
			</h1>
		</div>
		<p
			class="mt-3 max-w-2xl px-4 text-center text-orange-100/80 xl:max-w-4xl xl:text-lg"
			class:hidden={characterImage !== undefined}
		>
			{pageDescription}
		</p>
		{#if characterImage === undefined}
			<!-- Character image not set -->
			<div
				class="mt-5 grid w-full max-w-5xl grid-cols-2 gap-3 px-3 sm:grid-cols-4 sm:gap-4 xl:mt-8 xl:gap-6"
			>
				{#each heroes as hero (hero.id)}
					<Button
						variant="unstyled"
						type="button"
						class="animated-border hero-select aspect-square w-full sm:aspect-[3/4]"
						aria-label={`Select ${hero.name}`}
						onclick={() => (characterImage = hero.image)}
					>
						<img src={hero.image} alt="" class="h-full w-full object-contain" />
					</Button>
				{/each}
			</div>
			<h3 class="metal-mania mt-8 text-4xl text-orange-200">Select your Hero</h3>
		{/if}

		{#if characterImage !== undefined}
			<!-- add combat layout component here -->
			<div
				class="mt-6 hidden w-full max-w-[840px] min-w-0 flex-col gap-3 px-3 sm:mt-10 sm:flex sm:flex-row sm:gap-4 xl:max-w-[1120px] xl:gap-6"
			>
				<StatsLayout />
				<InventoryLayout />
			</div>
			<details class="mx-3 mt-2 w-full max-w-[840px] px-1 sm:hidden">
				<summary
					class="flex h-8 cursor-pointer items-center justify-center rounded border border-orange-200/40 px-3 text-xs text-orange-100/80"
				>
					Stats &amp; inventory
				</summary>
				<div class="mt-2 flex flex-col gap-2">
					<StatsLayout />
					<InventoryLayout />
				</div>
			</details>

			<div
				class="mt-5 grid w-full grid-cols-2 items-stretch gap-2 bg-cyan-950 px-2 sm:mt-10 sm:flex sm:flex-wrap sm:items-stretch sm:justify-center sm:gap-12 sm:px-4"
			>
				<PlayerLayout {characterImage} bind:playerName />
				<MonsterLayout />
			</div>
			<CombatControls />
		{/if}
	</div>
</div>

<style>
	:global(.hero-select) {
		overflow: hidden;
		border-radius: 1rem;
		padding: 3px;
	}

	:global(.hero-select img) {
		position: relative;
		z-index: 1;
		display: block;
		border-radius: calc(1rem - 3px);
	}
</style>
