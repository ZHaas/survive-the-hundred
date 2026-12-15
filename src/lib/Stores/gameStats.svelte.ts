import type { Monster } from '$lib/Models/MonsterModel.js';
import { playSoundEffect } from '$lib/soundEffects.js';

const COMBAT_MESSAGE_DURATION_MS = 800;
const PHYSICAL_SHIELD_AMOUNT = 100;
const MAGIC_SHIELD_AMOUNT = 100;
const STATUS_SHIELD_CHARGES = 3;
const POTION_HEAL_AMOUNT = 100;
const STAT_PRICE_ESCALATION = 0.5;
const DEFENSE_THRESHOLD = 7;
const DEFENSE_REDUCTION_PER_STEP = 0.05;
const PHYSICAL_HALF_DAMAGE_CHANCE_PER_DEFENSE = 0.02;
const MONSTER_CRIT_MULTIPLIER = 2;
// Chance the monster strikes first when an encounter begins.
const AMBUSH_CHANCE = 0.4;
export const ENRAGE_PER_STACK = 0.2;
const ELITE_GOLD_MULTIPLIER = 1.5;

export type PlayerStatusEffect =
	| { type: 'burn'; damage: number; turnsRemaining: number }
	| { type: 'poison' | 'slice'; damage: number; turnsRemaining: number }
	| { type: 'stun' | 'freeze'; turnsRemaining: number }
	| { type: 'halveNextAttack' }
	| { type: 'speedNextAttack' };

export type UpgradeablePlayerStat =
	| 'attack'
	| 'defense'
	| 'magicPower'
	| 'magicDefense'
	| 'healthRegen';
export type TierUpgrade = 'health' | 'gold' | 'potions' | 'magic';
export type FinalBlessing = 'physicalShield' | 'magicShield' | 'statusShield' | 'revivePotion';
type DamageSource = 'physical' | 'magic' | 'status' | 'other';

type MonsterStatusEffect =
	| { type: 'smashNextAttack'; monsterName: string }
	| { type: 'restNextTurn'; monsterName: string };

export const gameState = $state({
	player: {
		health: 100,
		maxHealth: 100,
		attack: 2,
		defense: 2,
		magicPower: 1,
		magicDefense: 1,
		magicHitBonus: 0,
		healthRegen: 0,
		statusEffects: [] as PlayerStatusEffect[]
	},
	monster: null as Monster | null,
	monsterMaxHealth: null as number | null,
	monsterOrder: [] as Monster[],
	monsterIndex: 0,
	monsterStatusEffects: [] as MonsterStatusEffect[],
	monsterEnrageStacks: 0,
	tierUpgradePending: false,
	goldBonus: 0,
	lastMonsterMove: '',
	lastPlayerMove: '',
	fastMode: false,
	lastGoldReward: 0,
	combatMessages: {
		player: { text: '', id: 0 },
		monster: { text: '', id: 0 }
	},
	damageEvents: { player: 0, monster: 0 },
	damageTaken: { physical: 0, magic: 0, status: 0, other: 0 },
	turnInProgress: false,
	inventory: {
		gold: 100,
		healthPotions: 1,
		maxPotions: 3
	},
	monsterDefeated: false,
	shopOpen: false,
	runWon: false,
	runLost: false,
	bossBlessingPending: false,
	finalBlessing: null as FinalBlessing | null,
	physicalShieldRemaining: 0,
	magicShieldRemaining: 0,
	statusShieldRemaining: 0,
	revivePotionAvailable: false,
	statUpgradePurchases: {
		attack: 0,
		defense: 0,
		magicPower: 0,
		magicDefense: 0,
		healthRegen: 0
	},
	numberOfMonstersDefeated: 0
});

export function rollD10() {
	return Math.floor(Math.random() * 11);
}

export function rollD5() {
	return Math.floor(Math.random() * 5) + 1;
}

export function damagePlayer(amount: number, source: DamageSource = 'other'): boolean {
	if (amount > 0 && gameState.player.health > 0) {
		gameState.damageEvents.player += 1;
		gameState.damageTaken[source] += Math.min(amount, gameState.player.health);
	}
	const remainingHealth = gameState.player.health - amount;
	if (
		remainingHealth <= 0 &&
		gameState.revivePotionAvailable &&
		gameState.inventory.healthPotions > 0
	) {
		gameState.revivePotionAvailable = false;
		gameState.inventory.healthPotions -= 1;
		gameState.player.health = Math.min(gameState.player.maxHealth, POTION_HEAL_AMOUNT);
		gameState.runLost = false;
		gameState.turnInProgress = false;
		playSoundEffect('potion');
		return true;
	}

	gameState.player.health = Math.max(0, remainingHealth);
	if (gameState.player.health === 0) {
		gameState.runLost = true;
		gameState.shopOpen = false;
		gameState.tierUpgradePending = false;
		gameState.turnInProgress = false;
	}
	return false;
}

export function setCurrentMonster(monster: Monster | null) {
	gameState.monsterEnrageStacks = 0;
	gameState.monster = monster;
	gameState.monsterMaxHealth = monster?.health ?? null;
}

export function initializeMonsterOrder(order: Monster[]) {
	gameState.monsterOrder = order;
	gameState.monsterIndex = 0;
	gameState.numberOfMonstersDefeated = 0;
	gameState.monsterDefeated = false;
	gameState.tierUpgradePending = false;
	gameState.goldBonus = 0;
	gameState.shopOpen = false;
	gameState.runWon = false;
	gameState.runLost = false;
	gameState.bossBlessingPending = false;
	gameState.finalBlessing = null;
	gameState.physicalShieldRemaining = 0;
	gameState.magicShieldRemaining = 0;
	gameState.statusShieldRemaining = 0;
	gameState.revivePotionAvailable = false;
	gameState.statUpgradePurchases = {
		attack: 0,
		defense: 0,
		magicPower: 0,
		magicDefense: 0,
		healthRegen: 0
	};
	gameState.monsterStatusEffects = [];
	gameState.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
	gameState.lastMonsterMove = '';
	gameState.lastPlayerMove = '';
	gameState.lastGoldReward = 0;
	setCurrentMonster(order[0] ?? null);
}

export function openShop() {
	if (
		gameState.monsterDefeated &&
		!gameState.runWon &&
		!gameState.runLost &&
		gameState.player.health > 0 &&
		!gameState.tierUpgradePending
	) {
		gameState.shopOpen = true;
	}
}

export function openInitialShop() {
	if (
		gameState.numberOfMonstersDefeated === 0 &&
		!gameState.monsterDefeated &&
		!gameState.runLost &&
		gameState.player.health > 0
	) {
		gameState.shopOpen = true;
	}
}

export function advanceToNextMonster() {
	if (gameState.runLost || gameState.player.health <= 0) return;
	if (gameState.tierUpgradePending || gameState.bossBlessingPending) return;
	if (!gameState.monsterDefeated && !gameState.shopOpen) return;
	if (gameState.numberOfMonstersDefeated >= gameState.monsterOrder.length) {
		gameState.runWon = true;
		gameState.shopOpen = false;
		return;
	}

	gameState.monsterIndex = gameState.numberOfMonstersDefeated;
	gameState.monsterDefeated = false;
	gameState.shopOpen = false;
	gameState.monsterStatusEffects = [];
	gameState.lastMonsterMove = '';
	gameState.lastPlayerMove = '';
	gameState.lastGoldReward = 0;
	gameState.combatMessages.player.text = '';
	gameState.combatMessages.monster.text = '';
	setCurrentMonster(gameState.monsterOrder[gameState.monsterIndex] ?? null);
	const ambushChance =
		gameState.monsterIndex === gameState.monsterOrder.length - 1
			? 0
			: Math.min(
					0.5,
					AMBUSH_CHANCE + Math.max(0, Math.floor(gameState.monsterIndex / 10) - 2) * 0.05
				);
	if (gameState.monster && ambushChance > 0 && Math.random() < ambushChance) {
		const message = `Ambush! ${calculateAmbushDamage(gameState.monster)}`;
		gameState.lastMonsterMove = message;
		showCombatMessage('monster', message);
	}
}

export function getPotionPrice() {
	return 50;
}

export function buyPotion() {
	const { inventory } = gameState;
	const price = getPotionPrice();
	if (
		!gameState.shopOpen ||
		inventory.healthPotions >= inventory.maxPotions ||
		inventory.gold < price
	)
		return false;

	inventory.gold -= price;
	inventory.healthPotions += 1;
	playSoundEffect('purchase');
	return true;
}

export function chooseFinalBlessing(blessing: FinalBlessing) {
	if (!gameState.bossBlessingPending) return false;

	gameState.finalBlessing = blessing;
	gameState.player.health = gameState.player.maxHealth;
	gameState.player.statusEffects = [];
	gameState.physicalShieldRemaining = blessing === 'physicalShield' ? PHYSICAL_SHIELD_AMOUNT : 0;
	gameState.magicShieldRemaining = blessing === 'magicShield' ? MAGIC_SHIELD_AMOUNT : 0;
	gameState.statusShieldRemaining = blessing === 'statusShield' ? STATUS_SHIELD_CHARGES : 0;
	gameState.revivePotionAvailable = blessing === 'revivePotion';

	gameState.bossBlessingPending = false;
	playSoundEffect('upgrade');
	return true;
}

export function chooseTierUpgrade(upgrade: TierUpgrade, statPoint: UpgradeablePlayerStat) {
	if (!gameState.tierUpgradePending) return false;

	switch (upgrade) {
		case 'health':
			gameState.player.maxHealth += 50;
			gameState.player.health = gameState.player.maxHealth;
			break;
		case 'gold':
			gameState.goldBonus += 0.1;
			break;
		case 'potions':
			gameState.inventory.maxPotions += 1;
			break;
		case 'magic':
			increaseMagicPowerAndHitChance();
			break;
	}

	gameState.player[statPoint] += 1;
	gameState.tierUpgradePending = false;
	playSoundEffect('upgrade');
	return true;
}

function increaseMagicPowerAndHitChance() {
	gameState.player.magicPower += 1;
	gameState.player.magicHitBonus += 0.05;
}

export function getStatUpgradePrice(stat: UpgradeablePlayerStat) {
	if ((stat === 'attack' || stat === 'defense') && gameState.player[stat] === 2) return 25;
	if (stat === 'healthRegen' && gameState.player.healthRegen === 0) return 25;
	if ((stat === 'magicPower' || stat === 'magicDefense') && gameState.player[stat] === 1) return 10;

	const stageIndex = Math.min(Math.floor(gameState.numberOfMonstersDefeated / 10), 8);
	const stageRewards = gameState.monsterOrder
		.slice(stageIndex * 10, stageIndex * 10 + 10)
		.map((monster) => monster.rewardGold);
	const averageReward = stageRewards.length
		? stageRewards.reduce((total, reward) => total + reward, 0) / stageRewards.length
		: 17;
	const basePrice = Math.max(25, Math.round(averageReward * 0.75));
	const purchasedLevels = gameState.statUpgradePurchases[stat];
	return Math.round(basePrice * (1 + purchasedLevels * STAT_PRICE_ESCALATION));
}

export function buyStatUpgrade(stat: UpgradeablePlayerStat) {
	const price = getStatUpgradePrice(stat);
	if (!gameState.shopOpen) return false;

	if (gameState.inventory.gold < price) return false;

	gameState.inventory.gold -= price;
	gameState.statUpgradePurchases[stat] += 1;
	gameState.player[stat] += 1;
	playSoundEffect('purchase');
	return true;
}

function calculateAttackDamage(attack: number, defense: number, roll: number) {
	return Math.round(attack * (1 + roll / 20) - defense);
}

export function getDefenseProgress(defenseStat: number) {
	const steps = Math.max(0, Math.floor(defenseStat / DEFENSE_THRESHOLD));
	const reductionPercent = Math.min(100, Math.round(steps * DEFENSE_REDUCTION_PER_STEP * 100));
	const nextThreshold = reductionPercent >= 100 ? null : (steps + 1) * DEFENSE_THRESHOLD;
	return {
		reductionPercent,
		nextThreshold,
		thresholdSize: DEFENSE_THRESHOLD,
		pointsIntoThreshold: defenseStat % DEFENSE_THRESHOLD
	};
}

export function getMagicDodgeChance(magicDefense: number) {
	return Math.min(1, Math.max(0, magicDefense * 0.02));
}

export function getPhysicalHalfDamageChance(defense: number) {
	return Math.min(1, Math.max(0, defense * PHYSICAL_HALF_DAMAGE_CHANCE_PER_DEFENSE));
}

function applyDefenseThreshold(damage: number, defenseStat: number) {
	const reductionSteps = Math.floor(defenseStat / DEFENSE_THRESHOLD);
	return Math.max(0, Math.round(damage * (1 - reductionSteps * DEFENSE_REDUCTION_PER_STEP)));
}

function getBoostedPlayerStats() {
	return {
		attack: gameState.player.attack,
		defense: gameState.player.defense,
		magicPower: gameState.player.magicPower,
		magicDefense: gameState.player.magicDefense,
		healthRegen: gameState.player.healthRegen
	};
}

function absorbPhysicalShield(damage: number) {
	if (gameState.physicalShieldRemaining <= 0) return damage;
	const absorbed = Math.min(gameState.physicalShieldRemaining, damage);
	gameState.physicalShieldRemaining -= absorbed;
	return damage - absorbed;
}

function mitigatePhysicalHit(damage: number, defense: number) {
	const halved = damage > 0 && Math.random() < getPhysicalHalfDamageChance(defense);
	return {
		damage: absorbPhysicalShield(halved ? Math.round(damage / 2) : damage),
		halved
	};
}

function calculateAmbushDamage(monster: Monster) {
	const defense = getBoostedPlayerStats().defense;
	const damage = applyDefenseThreshold(
		Math.max(0, Math.round(monster.attack * 1.5 - defense)),
		defense
	);
	const hit = mitigatePhysicalHit(damage, defense);
	if (hit.damage <= 0) {
		playSoundEffect('blocked');
		return 'Physical attack blocked!';
	}

	damagePlayer(hit.damage, 'physical');
	playSoundEffect('monsterAttack');
	const message = `Monster hits you for ${hit.damage} damage!`;
	return hit.halved ? `${message} Physical damage halved!` : message;
}

function absorbMagicShield(damage: number) {
	if (gameState.magicShieldRemaining <= 0) return damage;
	const absorbed = Math.min(gameState.magicShieldRemaining, damage);
	gameState.magicShieldRemaining -= absorbed;
	return damage - absorbed;
}

export function getPlayerMagicHitChance() {
	return Math.min(
		1,
		0.2 + gameState.player.magicHitBonus + Math.max(0, gameState.player.magicPower - 1) * 0.01
	);
}

function rollPlayerMagicHit() {
	if (rollD5() === 5) return true;
	return Math.random() < (getPlayerMagicHitChance() - 0.2) / 0.8;
}

function applyPlayerStatusEffect(effect: PlayerStatusEffect): boolean {
	const activeEffect = gameState.player.statusEffects.find((active) => active.type === effect.type);
	if (activeEffect) {
		if ('turnsRemaining' in activeEffect && 'turnsRemaining' in effect) {
			activeEffect.turnsRemaining = effect.turnsRemaining;
		}
		if ('damage' in activeEffect && 'damage' in effect) {
			activeEffect.damage = effect.damage;
		}
		return false;
	}

	gameState.player.statusEffects.push(effect);
	playSoundEffect(effect.type);
	return true;
}

function consumeSmashMultiplier(monster: Monster): number {
	let stacks = 0;
	for (let index = gameState.monsterStatusEffects.length - 1; index >= 0; index--) {
		const effect = gameState.monsterStatusEffects[index];
		if (effect.type === 'smashNextAttack' && effect.monsterName === monster.name) {
			gameState.monsterStatusEffects.splice(index, 1);
			stacks += 1;
		}
	}
	return Math.pow(1.5, stacks);
}

export function calculateAttackPlayerDamage(): string {
	const { player, monster } = gameState;
	if (!monster) return '';

	const restIndex = gameState.monsterStatusEffects.findIndex(
		(effect) => effect.type === 'restNextTurn' && effect.monsterName === monster.name
	);
	if (restIndex !== -1) {
		gameState.monsterStatusEffects.splice(restIndex, 1);
		playSoundEffect('miss');
		return 'Monster rests and misses its turn!';
	}

	const rollD10Result = rollD10();
	if (rollD10Result === 0) {
		playSoundEffect('miss');
		return 'Monster missed!';
	}
	const critMultiplier = rollD10Result === 10 ? MONSTER_CRIT_MULTIPLIER : 1;
	const enrageMultiplier = 1 + gameState.monsterEnrageStacks * ENRAGE_PER_STACK;
	const smashMultiplier = consumeSmashMultiplier(monster) * critMultiplier * enrageMultiplier;

	const boostedStats = getBoostedPlayerStats();
	if (rollD5() !== 5) {
		const damage = applyDefenseThreshold(
			Math.max(
				0,
				Math.round(
					calculateAttackDamage(monster.attack, boostedStats.defense, rollD10Result) *
						smashMultiplier
				)
			),
			boostedStats.defense
		);
		const hit = mitigatePhysicalHit(damage, boostedStats.defense);
		if (hit.damage <= 0) {
			playSoundEffect('blocked');
			return 'Physical attack blocked!';
		}

		damagePlayer(hit.damage, 'physical');
		playSoundEffect('monsterAttack');
		const message =
			critMultiplier > 1
				? `Critical hit! Monster hits you for ${hit.damage} damage!`
				: `Monster hits you for ${hit.damage} damage!`;
		return hit.halved ? `${message} Physical damage halved!` : message;
	}

	const magicDodgeChance = getMagicDodgeChance(boostedStats.magicDefense);
	if (Math.random() < magicDodgeChance) {
		playSoundEffect('blocked');
		return 'You dodge the magical attack!';
	}

	const abilityBlocked = gameState.statusShieldRemaining > 0;
	if (abilityBlocked) gameState.statusShieldRemaining -= 1;

	if (monster.ability === 'Double-Strike') {
		const strikeDamage = applyDefenseThreshold(
			Math.max(
				0,
				Math.round(
					calculateAttackDamage(monster.attack, boostedStats.defense, rollD10Result) *
						smashMultiplier
				)
			),
			boostedStats.defense
		);
		const firstHit = mitigatePhysicalHit(strikeDamage, boostedStats.defense);
		const revived = firstHit.damage > 0 && damagePlayer(firstHit.damage, 'physical');
		if (revived) {
			playSoundEffect('monsterAttack');
			return 'Monster double-strikes, but a potion is used automatically to save you!';
		}
		if (gameState.player.health <= 0) {
			playSoundEffect('monsterAttack');
			return 'Monster double-strikes for lethal damage!';
		}
		if (abilityBlocked) {
			playSoundEffect(firstHit.damage > 0 ? 'monsterAttack' : 'blocked');
			return `Your ability shield stops the second strike. Monster hits you for ${firstHit.damage} damage!${firstHit.halved ? ' Physical damage halved!' : ''}`;
		}
		const secondHit = mitigatePhysicalHit(strikeDamage, boostedStats.defense);
		if (secondHit.damage > 0) damagePlayer(secondHit.damage, 'physical');
		playSoundEffect(firstHit.damage > 0 || secondHit.damage > 0 ? 'monsterAttack' : 'blocked');
		return `Monster double-strikes for ${firstHit.damage} and ${secondHit.damage} damage!${firstHit.halved || secondHit.halved ? ' Physical damage halved!' : ''}`;
	}

	const magicDamage = absorbMagicShield(
		applyDefenseThreshold(
			Math.max(0, calculateAttackDamage(monster.magic, boostedStats.magicDefense, rollD10Result)),
			boostedStats.magicDefense
		)
	);
	let bonusDamage = 0;
	let abilityMessage = '';
	let absorb = false;
	let devour = false;

	switch (abilityBlocked ? null : monster.ability) {
		case 'Burn':
			abilityMessage = applyPlayerStatusEffect({
				type: 'burn',
				damage: Math.round(monster.magic / 2),
				turnsRemaining: 3
			})
				? 'Burn applied for 3 turns.'
				: 'Burn duration and damage refreshed.';
			break;
		case 'Stun':
			abilityMessage = applyPlayerStatusEffect({ type: 'stun', turnsRemaining: 1 })
				? 'Stun will skip your next attack.'
				: 'Stun duration refreshed.';
			break;
		case 'Shock':
			bonusDamage = Math.max(0, calculateAttackDamage(monster.attack, 0, rollD10Result));
			abilityMessage = `Shock adds ${bonusDamage} attack damage ignoring defense.`;
			break;
		case 'Poison':
			abilityMessage = applyPlayerStatusEffect({
				type: 'poison',
				damage: Math.max(1, Math.round(player.maxHealth * 0.03)),
				turnsRemaining: 3
			})
				? 'Poison applied for 3 turns.'
				: 'Poison duration and damage refreshed.';
			break;
		case 'Freeze': {
			const freezeApplied = applyPlayerStatusEffect({ type: 'freeze', turnsRemaining: 1 });
			bonusDamage = Math.round(monster.defense / 2);
			abilityMessage = freezeApplied
				? `Freeze adds ${bonusDamage} direct damage and skips your next attack.`
				: `Freeze adds ${bonusDamage} direct damage; freeze duration refreshed.`;
			break;
		}
		case 'Blast':
			abilityMessage = applyPlayerStatusEffect({ type: 'halveNextAttack' })
				? 'Your next attack will deal half damage.'
				: 'Blast is already active; its effect is unchanged.';
			break;
		case 'Speed':
			abilityMessage = applyPlayerStatusEffect({ type: 'speedNextAttack' })
				? 'Your next attack has a 50% chance to miss.'
				: 'Speed is already active; its effect is unchanged.';
			break;
		case 'Absorb':
			absorb = true;
			break;
		case 'Rest':
			monster.health = gameState.monsterMaxHealth ?? monster.health;
			gameState.monsterStatusEffects.push({ type: 'restNextTurn', monsterName: monster.name });
			abilityMessage = 'Monster restores its health and will miss its next turn.';
			break;
		case 'Smash':
			gameState.monsterStatusEffects.push({ type: 'smashNextAttack', monsterName: monster.name });
			abilityMessage = 'Monster prepares a 1.5x attack.';
			break;
		case 'Slice':
			abilityMessage = applyPlayerStatusEffect({
				type: 'slice',
				damage: Math.max(1, Math.round(player.maxHealth * 0.1)),
				turnsRemaining: 5
			})
				? 'Slice applied for 5 turns.'
				: 'Slice duration and damage refreshed.';
			break;
		case 'Devour':
			devour = true;
			break;
	}

	const totalDamage = Math.max(0, Math.round((magicDamage + bonusDamage) * smashMultiplier));
	const healthBeforeDamage = player.health;
	if (totalDamage > 0) {
		damagePlayer(totalDamage, 'magic');
		playSoundEffect('monsterAttack');
	} else {
		playSoundEffect('blocked');
	}

	if (absorb) {
		const actualMagicDamage = Math.min(
			healthBeforeDamage,
			Math.round(magicDamage * smashMultiplier)
		);
		const healing = Math.floor(actualMagicDamage / 2);
		const maxHealth = gameState.monsterMaxHealth ?? monster.health;
		monster.health = Math.min(maxHealth, monster.health + healing);
		abilityMessage = `Monster absorbs ${healing} health.`;
	}
	if (devour) {
		damagePlayer(Math.ceil(player.health / 2), 'magic');
		abilityMessage = 'Devour halves your remaining health.';
	}
	if (abilityBlocked) abilityMessage = `Your ability shield blocks ${monster.ability}.`;

	const damageMessage =
		totalDamage > 0
			? `Monster uses ${monster.ability} for ${totalDamage} damage.`
			: `Monster uses ${monster.ability}, but your magic defense blocks the magic damage.`;
	return [damageMessage, abilityMessage].filter(Boolean).join(' ');
}

export function attackMonster(amount: number): boolean {
	const monster = gameState.monster;
	if (!monster) return false;

	if (amount > 0 && monster.health > 0) gameState.damageEvents.monster += 1;
	monster.health = Math.max(0, monster.health - amount);
	if (monster.health === 0) {
		showCombatMessage('monster', 'Monster defeated!');
		showCombatMessage('player', 'You defeated the monster!');
		gameState.monsterDefeated = true;
		gameState.numberOfMonstersDefeated += 1;
		gameState.runWon = gameState.numberOfMonstersDefeated >= gameState.monsterOrder.length;
		gameState.lastGoldReward = Math.round(
			monster.rewardGold * (1 + gameState.goldBonus) * (monster.elite ? ELITE_GOLD_MULTIPLIER : 1)
		);
		gameState.inventory.gold += gameState.lastGoldReward;
		if (gameState.runWon) {
			gameState.shopOpen = false;
		} else if (gameState.numberOfMonstersDefeated === 99) {
			gameState.bossBlessingPending = true;
			gameState.shopOpen = false;
		} else if (gameState.numberOfMonstersDefeated % 10 === 0) {
			gameState.tierUpgradePending = true;
			gameState.shopOpen = false;
		}
		return true;
	}
	if (monster.elite && amount > 0) gameState.monsterEnrageStacks += 1;
	return false;
}

function scheduleMonsterAttack(monster: Monster) {
	gameState.turnInProgress = true;
	setTimeout(() => {
		if (gameState.monster !== monster || monster.health === 0) {
			gameState.turnInProgress = false;
			return;
		}

		const message = calculateAttackPlayerDamage();
		if (message) {
			gameState.lastMonsterMove = message;
			showCombatMessage('monster', message);
		}
		setTimeout(() => {
			gameState.turnInProgress = false;
		}, COMBAT_MESSAGE_DURATION_MS);
	}, COMBAT_MESSAGE_DURATION_MS);
}

function showCombatMessage(target: 'player' | 'monster', text: string) {
	const message = gameState.combatMessages[target];
	message.text = text;
	message.id += 1;
}

function tickPlayerDamageEffects(): string[] {
	const messages: string[] = [];
	const remaining: PlayerStatusEffect[] = [];
	for (const effect of gameState.player.statusEffects) {
		if (effect.type === 'burn' || effect.type === 'poison' || effect.type === 'slice') {
			damagePlayer(effect.damage, 'status');
			effect.turnsRemaining -= 1;
			messages.push(`${effect.type} deals ${effect.damage} damage.`);
			if (effect.turnsRemaining > 0) remaining.push(effect);
		} else {
			remaining.push(effect);
		}
	}
	gameState.player.statusEffects = remaining;
	return messages;
}

function finishPlayerAction(
	monster: Monster,
	message: string,
	monsterDefeated = false,
	scheduleMonsterResponse = true
) {
	const damageEffectMessages = tickPlayerDamageEffects();
	if (damageEffectMessages.length > 0) playSoundEffect('statusTick');
	const messages = [message, ...damageEffectMessages].filter(Boolean);
	if (monsterDefeated && gameState.player.health > 0 && gameState.player.healthRegen > 0) {
		const regeneration = Math.max(
			1,
			Math.round((gameState.player.maxHealth * gameState.player.healthRegen * 0.5) / 100)
		);
		gameState.player.health = Math.min(
			gameState.player.maxHealth,
			gameState.player.health + regeneration
		);
	}
	if (monsterDefeated && gameState.tierUpgradePending) {
		gameState.player.statusEffects = [];
		messages.push('Tier reached! Your status effects are cleared.');
	}
	if (gameState.player.health === 0) messages.push('You have been defeated.');
	if (messages.length > 0) {
		gameState.lastPlayerMove = messages.join(' ');
		showCombatMessage('player', gameState.lastPlayerMove);
	}

	if (
		scheduleMonsterResponse &&
		!monsterDefeated &&
		gameState.player.health > 0 &&
		gameState.monster === monster &&
		monster.health > 0
	) {
		scheduleMonsterAttack(monster);
	}
}

function consumePlayerAttackModifiers() {
	let halfCount = 0;
	let speedCount = 0;
	const remaining: PlayerStatusEffect[] = [];
	for (const effect of gameState.player.statusEffects) {
		if (effect.type === 'halveNextAttack') halfCount += 1;
		else if (effect.type === 'speedNextAttack') speedCount += 1;
		else remaining.push(effect);
	}
	gameState.player.statusEffects = remaining;
	return { halfCount, speedCount };
}

function calculateAttackMonsterDamageInternal(scheduleMonsterResponse = true) {
	const { player, monster } = gameState;
	if (!monster) return;
	if (scheduleMonsterResponse && gameState.turnInProgress) return;

	const stunIndex = player.statusEffects.findIndex(
		(effect) => effect.type === 'stun' || effect.type === 'freeze'
	);
	if (stunIndex !== -1) {
		const [effect] = player.statusEffects.splice(stunIndex, 1);
		playSoundEffect('blocked');
		finishPlayerAction(
			monster,
			effect.type === 'freeze'
				? 'You are frozen and lose your attack!'
				: 'You are stunned and lose your attack!',
			false,
			scheduleMonsterResponse
		);
		return;
	}

	const { halfCount, speedCount } = consumePlayerAttackModifiers();
	const rollD10Result = rollD10();

	if (rollD10Result === 0) {
		playSoundEffect('miss');
		finishPlayerAction(monster, 'Miss!', false, scheduleMonsterResponse);
		return;
	}
	for (let index = 0; index < speedCount; index++) {
		if (Math.random() < 0.5) {
			playSoundEffect('miss');
			finishPlayerAction(
				monster,
				'Speed causes your attack to miss!',
				false,
				scheduleMonsterResponse
			);
			return;
		}
	}

	const boostedStats = getBoostedPlayerStats();
	const armorPenetration = Math.floor(Math.max(0, boostedStats.attack - 15) / 2);
	const physicalDamage = Math.max(
		0,
		calculateAttackDamage(
			boostedStats.attack,
			Math.max(0, monster.defense - armorPenetration),
			rollD10Result
		)
	);
	const magicDamage = rollPlayerMagicHit() ? boostedStats.magicPower * 2 : 0;
	const damage = Math.round((physicalDamage + magicDamage) * Math.pow(0.5, halfCount));
	if (damage <= 0) {
		playSoundEffect('blocked');
		finishPlayerAction(monster, 'Blocked!', false, scheduleMonsterResponse);
		return;
	}

	playSoundEffect('playerAttack');
	const monsterDefeated = attackMonster(damage);
	const baseHitMessage =
		magicDamage > 0
			? `You hit for ${physicalDamage} physical + ${magicDamage} magic damage (${damage} total)!`
			: `You hit for ${damage} damage!`;
	const hitMessage =
		monster.elite && !monsterDefeated
			? `${baseHitMessage} The elite grows enraged! (+${Math.round(gameState.monsterEnrageStacks * ENRAGE_PER_STACK * 100)}% damage)`
			: baseHitMessage;
	finishPlayerAction(monster, hitMessage, monsterDefeated, scheduleMonsterResponse);
}

export function calculateAttackMonsterDamage() {
	calculateAttackMonsterDamageInternal(true);
}

export function calculateFiveFastAttacks() {
	const { monster, player } = gameState;
	if (
		!monster ||
		monster.health <= 0 ||
		gameState.turnInProgress ||
		gameState.runLost ||
		gameState.runWon ||
		gameState.monsterDefeated ||
		player.health <= 0
	)
		return false;

	gameState.turnInProgress = true;

	for (let attack = 0; attack < 5; attack++) {
		if (
			gameState.runLost ||
			gameState.runWon ||
			gameState.monsterDefeated ||
			gameState.player.health <= 0 ||
			!gameState.monster ||
			gameState.monster.health <= 0
		)
			break;

		calculateAttackMonsterDamageInternal(false);

		if (
			gameState.runLost ||
			gameState.runWon ||
			gameState.monsterDefeated ||
			gameState.player.health <= 0 ||
			!gameState.monster ||
			gameState.monster.health <= 0
		)
			break;

		const monsterMessage = calculateAttackPlayerDamage();
		if (monsterMessage) {
			gameState.lastMonsterMove = monsterMessage;
			showCombatMessage('monster', monsterMessage);
		}
	}

	gameState.turnInProgress = false;
	return true;
}

export function useHealthPotion() {
	const { player, inventory } = gameState;

	if (gameState.turnInProgress || player.health >= player.maxHealth || inventory.healthPotions <= 0)
		return;

	player.health = Math.min(player.maxHealth, player.health + POTION_HEAL_AMOUNT);
	inventory.healthPotions -= 1;
	playSoundEffect('potion');
}
