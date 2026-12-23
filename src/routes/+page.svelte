<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import FlaskCanonical from 'lucide-svelte/icons/flask-conical';
	import Gem from 'lucide-svelte/icons/gem';
	import HeartPulse from 'lucide-svelte/icons/heart-pulse';
	import Shield from 'lucide-svelte/icons/shield';
	import ShieldPlus from 'lucide-svelte/icons/shield-plus';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Swords from 'lucide-svelte/icons/swords';
	import Mail from 'lucide-svelte/icons/mail';
	import X from 'lucide-svelte/icons/x';
	import StatsLayout from '../components/StatsLayout.svelte';
	import InventoryLayout from '../components/InventoryLayout.svelte';
	import MonsterLayout from '../components/MonsterLayout.svelte';
	import PlayerLayout from '../components/PlayerLayout.svelte';
	import MusicPlayer from '../components/MusicPlayer.svelte';
	import HowToPlay from '../components/HowToPlay.svelte';
	import { heroes } from '../lib/data/heroes.js';
	import {
		advanceToNextMonster,
		buyPotion,
		buyStatUpgrade,
		chooseFinalBlessing,
		chooseTierUpgrade,
		gameState,
		getPlayerMagicHitChance,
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
	import DefenseProgress from '../components/DefenseProgress.svelte';
	import ShareRun from '../components/ShareRun.svelte';
	import { supabase } from '$lib/supabaseClient.js';
	const auth = getContext<AuthContext>(authContextKey);

	let accountDialog: HTMLDialogElement;
	let aboutDialog: HTMLDialogElement;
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
		accountDialog?.close();
	}

	function openSignInModal() {
		accountDialog?.showModal();
	}

	function openAboutModal() {
		aboutDialog?.showModal();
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

	onMount(async () => {
		// Wait for the SDK to exist
		if (!window.pgAds) {
			console.error('Playgama SDK not loaded');
			return;
		}

		// Initialize the SDK
		await window.pgAds.init();

		// Request a banner ad inside the footer container
		await window.pgAds.requestPageAd({
			el: 'footer-ad',
			sizes: [[320, 50]],
			type: 'banner_1'
		});
	});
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
				<ShareRun
					text={shareText}
					url={shareUrl}
					label="Share Your Run"
					elite={gameState.monster?.elite ?? false}
				/>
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
				<div class="mt-3 grid grid-cols-2 gap-3 rounded border border-orange-200/20 p-3">
					<DefenseProgress value={gameState.player.defense} />
					<DefenseProgress value={gameState.player.magicDefense} magic />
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
								class="mt-1 block text-sm text-orange-100/75"
								>Increase max health by 50 and fully heal.</span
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
								>Raise potion capacity to {gameState.inventory.maxPotions + 1}.</span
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
								>+1 magic power and +5% additional magic hit chance. Current chance: {Math.round(
									getPlayerMagicHitChance() * 100
								)}%.</span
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
								{#if stat.key === 'defense' || stat.key === 'magicDefense'}
									<div class="mt-2">
										<DefenseProgress
											value={gameState.player[stat.key]}
											magic={stat.key === 'magicDefense'}
										/>
									</div>
								{/if}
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
	<div class="metal-mania mt-4 flex w-full flex-col items-center justify-between sm:flex-row">
		<section class="ml-4 px-4" aria-label="Account">
			<button
				type="button"
				onclick={openSignInModal}
				class=" flex h-8 cursor-pointer items-center justify-center rounded-lg border-2 border-orange-200 px-3 text-xs font-bold text-orange-200 hover:bg-orange-200/10 sm:h-12 sm:text-2xl"
			>
				{auth.user ? 'Account' : 'Sign in'}
			</button>
		</section>
		<section class="ml-4 px-4" aria-label="About">
			<button
				type="button"
				onclick={openAboutModal}
				class=" flex h-8 cursor-pointer items-center justify-center rounded-lg border-2 border-orange-200 px-3 text-xs font-bold text-orange-200 hover:bg-orange-200/10 sm:h-12 sm:text-2xl"
			>
				About
			</button>
		</section>
		<HowToPlay />

		<dialog
			bind:this={accountDialog}
			id="account-login"
			class="account-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-orange-200 bg-cyan-950 p-5 text-orange-100 shadow-2xl sm:p-7"
			aria-labelledby="account-dialog-title"
		>
			<div class="flex items-start justify-between gap-4">
				<div>
					<h2 id="account-dialog-title" class="text-2xl text-orange-200">
						{auth.user ? 'Your account' : 'Sign in'}
					</h2>
					{#if auth.user}
						<p class="mt-1 text-sm break-all text-orange-100/75">{auth.user.email}</p>
					{:else}
						<p class="mt-1 text-sm text-orange-100/75">Choose a sign-in method.</p>
					{/if}
				</div>
				<Button
					variant="icon"
					size="small"
					class="size-9 shrink-0 rounded"
					aria-label="Close sign-in dialog"
					title="Close"
					onclick={() => accountDialog.close()}
				>
					<X size={18} aria-hidden="true" />
				</Button>
			</div>
			{#if auth.user}
				<Button variant="outline" class="mt-5 w-full" onclick={logout}>Sign out</Button>
			{:else}
				<form class="mt-5 flex gap-2" onsubmit={loginWithEmail}>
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
						variant="primary"
						type="submit"
						class="size-12 shrink-0 px-0"
						disabled={emailLoginPending}
						aria-label={emailLoginPending ? 'Sending sign-in link' : 'Send sign-in link'}
						title={emailLoginPending ? 'Sending sign-in link' : 'Send sign-in link'}
					>
						<Mail size={20} aria-hidden="true" />
					</Button>
				</form>
				{#if emailLoginMessage}
					<p class="mt-2 text-sm text-orange-100" role="status" aria-live="polite">
						{emailLoginMessage}
					</p>
				{/if}
				<div class="mt-4 flex justify-center gap-3 border-t border-orange-200/20 pt-4">
					<Button
						variant="icon"
						class="size-12 bg-white text-slate-800 hover:bg-slate-100"
						type="button"
						aria-label="Continue with Google"
						title="Continue with Google"
						onclick={loginWithGoogle}
					>
						<svg viewBox="0 0 48 48" class="size-6" aria-hidden="true">
							<path
								fill="#EA4335"
								d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
							/>
							<path
								fill="#4285F4"
								d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.96 46.98 31.86 46.98 24.55Z"
							/>
							<path
								fill="#FBBC05"
								d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"
							/>
							<path
								fill="#34A853"
								d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
							/>
						</svg>
					</Button>
					<Button
						variant="icon"
						class="size-12 border-[#1877F2] bg-[#1877F2] text-white hover:bg-[#166fe5] hover:text-white"
						type="button"
						aria-label="Continue with Facebook"
						title="Continue with Facebook"
						onclick={loginWithFacebook}
					>
						<svg viewBox="0 0 24 24" class="size-6 fill-current" aria-hidden="true">
							<path
								d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14C16.5 3.05 15.48 3 14.29 3c-2.49 0-4.19 1.52-4.19 4.31V9.6H7.3v3.2h2.8V21h3.4Z"
							/>
						</svg>
					</Button>
				</div>
			{/if}
		</dialog>
		<dialog
			bind:this={aboutDialog}
			id="about-dialog"
			class="account-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border-2 border-orange-200 bg-cyan-950 p-5 text-orange-100 shadow-2xl sm:p-7"
			aria-labelledby="about-dialog-title"
		>
			<div class="flex items-start justify-between gap-4">
				<div>
					<h2 id="about-dialog-title" class="text-2xl text-orange-200">
						{auth.user ? 'Your account' : 'Sign in'}
					</h2>
					{#if auth.user}
						<p class="mt-1 text-sm break-all text-orange-100/75">{auth.user.email}</p>
					{:else}
						<p class="mt-1 text-sm text-orange-100/75">Choose a sign-in method.</p>
					{/if}
				</div>
				<Button
					variant="icon"
					size="small"
					class="size-9 shrink-0 rounded"
					aria-label="Close about dialog"
					onclick={() => aboutDialog.close()}
				>
					<X size={18} aria-hidden="true" />
				</Button>
			</div>
			This is where were will eventually have About Information for the game.
		</dialog>
	</div>
	<div class="flex min-h-screen w-full flex-col items-center">
		<div class="mt-8 w-full px-3 text-center sm:mt-10" class:hidden={characterImage !== undefined}>
			<h1 class="metal-mania text-5xl leading-tight text-orange-200 sm:text-8xl xl:text-9xl">
				<span class="title-fly-left" style="position: relative; z-index: 2;">Survive</span>
				<span class="title-fly-right" style="display: block; position: relative; z-index: 1;"
					>The Hundred</span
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
				{#each heroes as hero, index (hero.id)}
					<div class="hero-deal" style:--deal-index={index}>
						<Button
							variant="unstyled"
							type="button"
							class="animated-border hero-select aspect-square w-full sm:aspect-[3/4]"
							aria-label={`Select ${hero.name}`}
							onclick={() => (characterImage = hero.image)}
						>
							<img src={hero.image} alt="" class="h-full w-full object-contain" />
						</Button>
					</div>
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
	<footer
		class="mt-12 w-full border-t border-orange-200/20 px-4 pt-6 pb-24 text-center text-sm text-orange-100/70 md:py-6"
	>
		<p>
			Survive The Hundred is a browser survival game. Play without an account; optional sign-in
			supports stat saving.
		</p>
		<a class="mt-2 inline-block text-orange-200 underline underline-offset-4" href="/privacy"
			>Privacy policy</a
		>
		<div id="footer-ad"></div>
	</footer>
	<div
		class="pointer-events-none fixed right-3 bottom-0 z-20 flex w-[min(24rem,calc(100%-1.5rem))] justify-end text-orange-100/80"
	>
		<MusicPlayer />
	</div>
</div>

<style>
	.title-fly-left,
	.title-fly-right {
		animation: title-fly-in 700ms cubic-bezier(0.33, 1, 0.68, 1) both;
	}

	.title-fly-left {
		--title-fly-offset: -300px;
		display: inline-block;
	}

	.title-fly-right {
		--title-fly-offset: 300px;
		animation-delay: 200ms;
	}

	@keyframes title-fly-in {
		from {
			opacity: 0;
			transform: translateX(var(--title-fly-offset));
		}
	}

	.hero-deal {
		animation: deal-hero 550ms cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: calc(300ms + var(--deal-index) * 120ms);
	}

	@keyframes deal-hero {
		from {
			opacity: 0;
			transform: translate(-60px, -70px) rotate(-8deg) scale(0.94);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.title-fly-left,
		.title-fly-right,
		.hero-deal {
			animation: none;
		}
	}

	:global(.account-dialog::backdrop) {
		background: rgb(0 0 0 / 75%);
	}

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
