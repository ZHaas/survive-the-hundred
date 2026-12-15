<script lang="ts">
	import BookOpen from 'lucide-svelte/icons/book-open';
	import Flame from 'lucide-svelte/icons/flame';
	import FlaskConical from 'lucide-svelte/icons/flask-conical';
	import Gauge from 'lucide-svelte/icons/gauge';
	import Gem from 'lucide-svelte/icons/gem';
	import HeartPulse from 'lucide-svelte/icons/heart-pulse';
	import Scissors from 'lucide-svelte/icons/scissors';
	import ShieldMinus from 'lucide-svelte/icons/shield-minus';
	import ShieldPlus from 'lucide-svelte/icons/shield-plus';
	import Skull from 'lucide-svelte/icons/skull';
	import Snowflake from 'lucide-svelte/icons/snowflake';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Swords from 'lucide-svelte/icons/swords';
	import X from 'lucide-svelte/icons/x';
	import ZapOff from 'lucide-svelte/icons/zap-off';
	import Button from './Button.svelte';
	import MagicDefenseIcon from './MagicDefenseIcon.svelte';

	let guideDialog: HTMLDialogElement;

	function navigateToSection(event: MouseEvent, sectionId: string) {
		event.preventDefault();
		guideDialog.querySelector(`#${sectionId}`)?.scrollIntoView();
	}

	const stats = [
		{
			icon: Swords,
			name: 'Attack',
			description:
				'Increases physical damage. Monster defense reduces it, sometimes to zero. Starting at 17 attack, every 2 additional attack ignores 1 monster defense.'
		},
		{
			icon: ShieldPlus,
			name: 'Defense',
			description:
				'Reduces physical damage taken from monsters. Every 7 defense reduces the remaining physical damage by another 5%. Each defense point adds a 2% chance to halve an incoming physical hit after defense, up to 100%.'
		},
		{
			icon: Sparkles,
			name: 'Magic',
			description:
				'Adds twice your magic power as damage when a magic hit triggers. The base chance is 20%; each magic power above 1 adds 1 percentage point, up to 100%. Arcane Attunement also raises the chance. Monsters do not have a Magic Defense!'
		},
		{
			icon: MagicDefenseIcon,
			name: 'Magic Defense',
			description:
				'Reduces incoming magic damage. Every 7 points reduces the remaining magic damage by another 5%; each point adds a 2% chance to dodge a magical attack and its ability, up to 100%.'
		},
		{
			icon: HeartPulse,
			name: 'Health Regeneration',
			description:
				'After defeating a monster, restore 0.5% of maximum health per regeneration point, rounded to the nearest health point. You must survive the fight to benefit.'
		},
		{ icon: Gem, name: 'Gold', description: 'Earned by defeating monsters and spent in the shop.' },
		{
			icon: FlaskConical,
			name: 'Health potions',
			description:
				'The inventory shows potions carried / capacity. A potion restores up to 100 health without using a turn.'
		}
	];

	const effects = [
		{
			icon: Flame,
			name: 'Burn',
			description:
				"Takes damage equal to half the monster's magic, rounded, after each action for 3 actions."
		},
		{
			icon: Skull,
			name: 'Poison',
			description: 'Takes 3% of your maximum health as damage after each action for 3 actions.'
		},
		{
			icon: Scissors,
			name: 'Slice',
			description: 'Takes 10% of your maximum health as damage after each action for 5 actions.'
		},
		{
			icon: ZapOff,
			name: 'Stun',
			description: 'Your next attack is skipped, giving the monster a turn.'
		},
		{
			icon: Snowflake,
			name: 'Freeze',
			description: 'Adds immediate damage and skips your next attack.'
		},
		{
			icon: ShieldMinus,
			name: 'Blast / Half damage',
			description: 'Your next attack deals half damage.'
		},
		{
			icon: Gauge,
			name: 'Speed / May miss',
			description: 'Your next attack has an additional 50% chance to miss.'
		}
	];
</script>

<section class="ml-4 px-4" aria-label="Game guide">
	<button
		type="button"
		onclick={() => guideDialog.showModal()}
		class="flex h-8 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-orange-200 px-3 text-xs font-bold text-orange-200 hover:bg-orange-200/10 sm:h-12 sm:text-2xl"
	>
		<BookOpen size={18} aria-hidden="true" />
		How to Play
	</button>
</section>

<dialog
	bind:this={guideDialog}
	class="guide-dialog m-auto max-h-[min(90dvh,52rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-lg border-2 border-orange-200 bg-cyan-950 p-0 text-orange-100 shadow-2xl"
	aria-labelledby="guide-title"
	onkeydown={(event) => {
		if (event.key === 'Escape') guideDialog.close();
	}}
>
	<header
		class="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-orange-200/25 bg-cyan-950 px-4 py-3 sm:px-6"
	>
		<div>
			<p class="font-sans text-xs font-semibold text-orange-200/65 uppercase">
				Survive the Hundred
			</p>
			<h2 id="guide-title" class="metal-mania text-2xl text-orange-200 sm:text-3xl">How to Play</h2>
		</div>
		<Button
			variant="icon"
			class="size-10 shrink-0 rounded"
			aria-label="Close how to play"
			title="Close"
			onclick={() => guideDialog.close()}><X size={20} aria-hidden="true" /></Button
		>
	</header>
	<div
		class="guide-content space-y-7 px-4 py-5 font-sans text-sm leading-relaxed sm:px-6 sm:text-base"
	>
		<nav
			aria-label="Guide sections"
			class="flex flex-wrap gap-x-4 gap-y-2 border-b border-orange-200/20 pb-4 text-sm font-semibold text-orange-200"
		>
			<a href="#guide-start" onclick={(event) => navigateToSection(event, 'guide-start')}
				>Getting started</a
			><a href="#guide-stats" onclick={(event) => navigateToSection(event, 'guide-stats')}
				>Stats &amp; icons</a
			><a href="#guide-shop" onclick={(event) => navigateToSection(event, 'guide-shop')}
				>Shop &amp; tiers</a
			><a href="#guide-effects" onclick={(event) => navigateToSection(event, 'guide-effects')}
				>Status effects</a
			><a href="#guide-monsters" onclick={(event) => navigateToSection(event, 'guide-monsters')}
				>Monsters</a
			>
		</nav>

		<section id="guide-start" class="scroll-mt-24">
			<h3 class="guide-heading">Getting started</h3>
			<ol class="mt-3 list-decimal space-y-2 pl-5 text-orange-100/85">
				<li>
					Choose a hero and enter a name. Heroes share the same starting stats. Spend your starting
					gold in the shop, then select <strong>Fight Next Monster</strong>.
				</li>
				<li>
					Use <strong>Attack</strong> to strike. If the monster survives, it gets a turn. Attacks can
					miss, and monsters can ambush you at the start of an encounter. Ambushes always land a physical
					attack at 1.5 times the monster's attack, but defense can reduce or block the damage.
				</li>
				<li>
					Watch both health bars and combat messages. Use a potion before your health reaches zero.
					Defeat all 100 monsters to win.
				</li>
			</ol>
			<figure class="mt-4">
				<img
					src="/guide/combat.jpg"
					alt="Combat controls showing Attack, x5, Fast Mode, and the potion button"
					width="946"
					height="130"
					loading="lazy"
					class="w-full rounded border border-orange-200/20"
				/>
				<figcaption class="mt-1 text-xs text-orange-100/60">Combat controls</figcaption>
			</figure>
			<div class="mt-4 border-l-2 border-orange-200/50 pl-4 text-orange-100/85">
				<p>
					<strong>x5</strong> plays up to five attack-and-response rounds, stopping early if the fight
					ends. It is not five free attacks.
				</p>
				<p class="mt-2">
					<strong>Fast Mode</strong> automatically skips the between-monster shop prompt. Tier
					rewards and the final blessing still appear. On mobile, open
					<strong>Stats &amp; inventory</strong> to see your stats and supplies.
				</p>
			</div>
		</section>

		<section id="guide-stats" class="scroll-mt-24">
			<h3 class="guide-heading">Stats &amp; icons</h3>
			<p class="mt-2 text-orange-100/70">
				The icons in your stats, inventory, and shop use the same symbols shown here.
			</p>
			<dl class="mt-3 divide-y divide-orange-200/15">
				{#each stats as stat (stat.name)}
					<div class="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 py-3">
						<stat.icon size={21} class="mt-0.5 text-orange-200" aria-hidden="true" />
						<div>
							<dt class="font-bold text-orange-100">{stat.name}</dt>
							<dd class="mt-0.5 text-orange-100/75">{stat.description}</dd>
						</div>
					</div>
				{/each}
			</dl>
		</section>

		<section id="guide-shop" class="scroll-mt-24">
			<h3 class="guide-heading">Shop &amp; tiers</h3>
			<p class="mt-3 text-orange-100/85">
				The shop opens before your first fight and can be opened after a victory. Buy stat upgrades
				or potions with gold, then continue to the next monster. Potions cost 50 gold and cannot be
				bought above your capacity. Stat prices rise as you buy upgrades; each purchase adds one
				point to that stat.
			</p>
			<figure class="mt-4 w-full">
				<img
					src="/guide/startingShop.png"
					alt="Shop showing gold, potions, stat upgrades, and the fight next monster button"
					width="full"
					height="auto"
					loading="lazy"
					class="h-auto w-full rounded border border-orange-200/20"
				/>
				<figcaption class="mt-1 text-xs text-orange-100/60">The starting shop</figcaption>
			</figure>
			<p class="mt-3 text-orange-100/85">
				After every 10 victories through the 90th, choose one free stat point and one permanent
				boon. Monsters get tougher in later tiers. Reaching a tier clears status effects, but <strong
					>does not restore health</strong
				> unless you choose Vitality.
			</p>
			<dl class="mt-3 space-y-2 text-orange-100/85">
				<div>
					<dt class="inline font-bold text-orange-200">Vitality:</dt>
					<dd class="inline">Add 50 maximum health and restore health to the new maximum.</dd>
				</div>
				<div>
					<dt class="inline font-bold text-orange-200">Midas Touch:</dt>
					<dd class="inline">Gain 10% more gold from future monster rewards.</dd>
				</div>
				<div>
					<dt class="inline font-bold text-orange-200">Potion Satchel:</dt>
					<dd class="inline">Increase potion capacity by one.</dd>
				</div>
				<div>
					<dt class="inline font-bold text-orange-200">Arcane Attunement:</dt>
					<dd class="inline">
						Gain one magic power and 5 additional percentage points of magic hit chance.
					</dd>
				</div>
			</dl>
		</section>

		<section id="guide-effects" class="scroll-mt-24">
			<h3 class="guide-heading">Status effects</h3>
			<p class="mt-2 text-orange-100/70">
				Effects appear on the attack button. Damage-over-time effects trigger after an attack
				action, even if it misses or is skipped. Using a potion does not consume an action. An
				already-active effect does not stack; timed effects refresh their duration and update their
				damage.
			</p>
			<dl class="mt-3 divide-y divide-orange-200/15">
				{#each effects as effect (effect.name)}
					<div class="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 py-3">
						<effect.icon size={20} class="mt-0.5 text-orange-200" aria-hidden="true" />
						<div>
							<dt class="font-bold text-orange-100">{effect.name}</dt>
							<dd class="mt-0.5 text-orange-100/75">{effect.description}</dd>
						</div>
					</div>
				{/each}
			</dl>
		</section>

		<section id="guide-monsters" class="scroll-mt-24">
			<h3 class="guide-heading">Monsters &amp; the final fight</h3>
			<p class="mt-3 text-orange-100/85">
				A monster's element appears on its portrait. Watch the combat messages for its ability: <strong
					>Shock</strong
				>
				adds damage that ignores defense; <strong>Double-Strike</strong> hits twice;
				<strong>Absorb</strong>
				heals the monster; <strong>Rest</strong> restores its health but makes it miss its next
				turn; <strong>Smash</strong> prepares a stronger attack; and <strong>Devour</strong> halves your
				remaining health. Other abilities apply the status effects above.
			</p>
			<p class="mt-3 text-orange-100/85">
				<strong>Elite</strong> monsters have a highlighted frame and award 50% more gold. Each damaging
				hit that doesn't defeat one adds 20% to its damage. After the 99th victory, choose a final blessing:
				a 100-point physical or magic shield, a shield against three monster abilities, or an automatic
				potion when you would die (requires a carried potion). Choosing a blessing also fully heals you
				and clears status effects before the last fight.
			</p>
		</section>
	</div>
</dialog>

<style>
	.guide-dialog::backdrop {
		background: rgb(0 0 0 / 75%);
	}

	.guide-content a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.guide-content a:focus-visible {
		outline: 2px solid #ffedd5;
		outline-offset: 3px;
	}

	.guide-heading {
		color: #fed7aa;
		font-size: 1.125rem;
		font-weight: 700;
	}
</style>
