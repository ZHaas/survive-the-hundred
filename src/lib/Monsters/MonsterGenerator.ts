import type { Monster } from '$lib/Models/MonsterModel.js';
import { monsterTiers } from './monsterList.js';

const FIRST_ELITE_TIER = 4;

export function scaleTierHealth(health: number, tier: number): number {
	return Math.max(1, Math.round(health * (1 + tier * 0.05)));
}

// Simple seeded random generator
function mulberry32(seed: number) {
	let t = (seed += 0x6d2b79f5);
	return function () {
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function MonsterGenerator(date: Date): Monster[] {
	const seed = date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
	const rand = mulberry32(seed);

	function shuffle<T>(arr: T[]): T[] {
		const a = [...arr];
		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}

	const regularTiers = monsterTiers
		.filter((tier) => tier.tier >= 1 && tier.tier <= 9)
		.sort((a, b) => a.tier - b.tier);
	type ScalableStat = 'attack' | 'defense' | 'health' | 'magic' | 'rewardGold';
	type TierAverages = Record<ScalableStat, number>;
	const statFields: ScalableStat[] = ['attack', 'defense', 'health', 'magic', 'rewardGold'];

	function averageStats(monsters: Monster[]): TierAverages {
		const totals: TierAverages = { attack: 0, defense: 0, health: 0, magic: 0, rewardGold: 0 };
		for (const monster of monsters) {
			for (const stat of statFields) totals[stat] += monster[stat];
		}
		return Object.fromEntries(
			statFields.map((stat) => [stat, totals[stat] / monsters.length])
		) as TierAverages;
	}

	const tierAverages = new Map<number, TierAverages>();
	for (const tier of regularTiers) tierAverages.set(tier.tier, averageStats(tier.monsters));
	const firstTier = regularTiers[0]?.tier ?? 1;
	const highestTier = regularTiers.at(-1)?.tier ?? firstTier;
	const maxTierGap = Math.max(1, highestTier - firstTier);
	// Stat multipliers per stage of 10 monsters (stage 10 is monsters 91-99), shaping where runs end.
	type PressureStat = 'health' | 'attack' | 'defense' | 'magic';
	const stagePressure: Record<number, Partial<Record<PressureStat, number>>> = {
		4: { health: 3, attack: 1.23, magic: 1.07 },
		5: { health: 2.4, magic: 0.91 },
		6: { health: 2.2, attack: 1.5, magic: 1.15 },
		7: { health: 1.6, attack: 1.23, magic: 1.05, defense: 1.2 },
		8: { health: 1.1, magic: 1.07, defense: 1.5 },
		9: { health: 0.8, attack: 1, magic: 0.97, defense: 1.9 },
		10: { health: 1, attack: 1.07, defense: 1.8 }
	};
	const selectedNames = new Set<string>();
	const order: Monster[] = [];

	function scaleToTier(monster: Monster, sourceTier: number, currentTier: number): Monster {
		const sourceAverages = tierAverages.get(sourceTier);
		const targetAverages = tierAverages.get(currentTier);
		if (!sourceAverages || !targetAverages) {
			throw new Error(`Missing stat averages for tier ${sourceTier} or ${currentTier}.`);
		}

		// Preserve each monster's tier-relative profile while keeping old tiers slightly weaker.
		const easeFactor = 1 - 0.3 * ((currentTier - sourceTier) / maxTierGap);
		const lateTierEase = currentTier >= 5 && currentTier <= 8 ? 0.9 + (currentTier - 5) * 0.025 : 1;
		const scaleStat = (stat: ScalableStat) =>
			Math.round(
				(monster[stat] / sourceAverages[stat]) * targetAverages[stat] * easeFactor * lateTierEase
			);
		return {
			...monster,
			attack: scaleStat('attack'),
			defense: scaleStat('defense'),
			health: scaleStat('health'),
			magic: scaleStat('magic'),
			rewardGold: scaleStat('rewardGold')
		};
	}

	function addBatch(
		candidates: { monster: Monster; sourceTier: number }[],
		count: number,
		currentTier: number,
		minimumCurrentTierCount: number,
		maximumCurrentTierCount: number
	) {
		let added = 0;
		let currentTierAdded = 0;
		for (const candidate of shuffle(candidates.filter((item) => item.sourceTier === currentTier))) {
			if (selectedNames.has(candidate.monster.name)) continue;

			selectedNames.add(candidate.monster.name);
			order.push(scaleToTier(candidate.monster, candidate.sourceTier, currentTier));
			added += 1;
			currentTierAdded += 1;
			if (currentTierAdded === minimumCurrentTierCount) break;
		}
		if (currentTierAdded < minimumCurrentTierCount) {
			throw new Error(`Tier ${currentTier} cannot fill its current-tier minimum.`);
		}

		for (const candidate of shuffle(candidates)) {
			if (added === count) break;
			if (selectedNames.has(candidate.monster.name)) continue;
			if (candidate.sourceTier === currentTier && currentTierAdded >= maximumCurrentTierCount) {
				continue;
			}

			selectedNames.add(candidate.monster.name);
			order.push(scaleToTier(candidate.monster, candidate.sourceTier, currentTier));
			added += 1;
			if (candidate.sourceTier === currentTier) currentTierAdded += 1;
		}
		if (added !== count) throw new Error(`Tier ${currentTier} could not fill a batch of ${count}.`);
	}

	for (const currentTier of regularTiers) {
		if (order.length >= 99) break;

		const candidates = regularTiers
			.filter((tier) => tier.tier <= currentTier.tier)
			.flatMap((tier) => tier.monsters.map((monster) => ({ monster, sourceTier: tier.tier })))
			.filter((candidate) => !selectedNames.has(candidate.monster.name));
		const count = Math.min(10, 99 - order.length);
		const minimumCurrentTierCount = currentTier.tier === firstTier ? count : Math.ceil(count / 2);
		const remainingAfterBatch = 99 - (order.length + count);
		const reservedForFinalBatch =
			currentTier.tier === highestTier && remainingAfterBatch > 0
				? Math.ceil(remainingAfterBatch / 2)
				: 0;
		const availableCurrentTierCount = new Set(
			candidates
				.filter((candidate) => candidate.sourceTier === currentTier.tier)
				.map((candidate) => candidate.monster.name)
		).size;
		const maximumCurrentTierCount = Math.min(
			count,
			availableCurrentTierCount - reservedForFinalBatch
		);
		addBatch(candidates, count, currentTier.tier, minimumCurrentTierCount, maximumCurrentTierCount);
	}

	const highestRegularTier = regularTiers.at(-1);
	while (order.length < 99 && highestRegularTier) {
		const candidates = regularTiers
			.flatMap((tier) => tier.monsters.map((monster) => ({ monster, sourceTier: tier.tier })))
			.filter((candidate) => !selectedNames.has(candidate.monster.name));
		const count = Math.min(10, 99 - order.length);
		const minimumCurrentTierCount = Math.ceil(count / 2);
		addBatch(candidates, count, highestRegularTier.tier, minimumCurrentTierCount, count);
	}

	for (const [index, monster] of order.entries()) {
		const pressure =
			index >= 25 && index < 30
				? { health: 1.3, attack: 1.25, magic: 1.25 }
				: stagePressure[Math.floor(index / 10) + 1];
		if (pressure) {
			for (const [stat, multiplier] of Object.entries(pressure) as [PressureStat, number][]) {
				monster[stat] = Math.max(stat === 'health' ? 1 : 0, Math.round(monster[stat] * multiplier));
			}
		}
		if (index >= 25 && index < 30) monster.magic += 2;
		monster.health = scaleTierHealth(monster.health, Math.floor(index / 10) + 1);
	}
	for (let index = FIRST_ELITE_TIER * 10 - 1; index < order.length; index += 10) {
		order[index].elite = true;
	}
	order[order.length - 1].elite = true;

	const tierTen = (monsterTiers.find((tier) => tier.tier === 10)?.monsters ?? []).filter(
		(monster) => !selectedNames.has(monster.name)
	);
	if (order.length !== 99 || tierTen.length === 0) {
		throw new Error(
			'Monster data must provide 99 uniquely named regular monsters and one unique tier 10 monster.'
		);
	}

	const tierTenNames = new Set(tierTen.map((monster) => monster.name));
	if (order.some((monster) => tierTenNames.has(monster.name))) {
		throw new Error('Tier 10 monsters must only appear at position 100.');
	}

	const boss = shuffle(tierTen)[0];
	order.push({ ...boss, health: scaleTierHealth(boss.health, 10) });
	return order;
}
