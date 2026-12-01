import ts from 'typescript';
import fs from 'node:fs';

const transpile = (text) =>
	ts.transpileModule(text, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;

export function rng(seed) {
	let value = seed | 0;
	return () => {
		value += 0x6d2b79f5;
		let t = value;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function patchConsts(source, consts = {}) {
	for (const [name, value] of Object.entries(consts)) {
		const re = new RegExp(`const ${name} = [\\d.]+`);
		if (!re.test(source)) throw new Error(`Missing const ${name}`);
		source = source.replace(re, `const ${name} = ${value}`);
	}
	return source;
}

export function load({ consts = {}, stagePressure, monsterSource } = {}) {
	const monsterData = {};
	new Function(
		'exports',
		'require',
		transpile(monsterSource ?? fs.readFileSync('src/lib/Monsters/monsterList.ts', 'utf8'))
	)(monsterData, () => {});
	let genSource = fs.readFileSync('src/lib/Monsters/MonsterGenerator.ts', 'utf8');
	if (stagePressure) {
		const re = /const stagePressure: Record<[^=]*= \{[\s\S]*?\};/;
		if (!re.test(genSource)) throw new Error('stagePressure not found');
		genSource = genSource.replace(re, `const stagePressure = ${JSON.stringify(stagePressure)};`);
	}
	const generator = {};
	new Function('exports', 'require', transpile(genSource))(generator, () => monsterData);
	const api = {};
	let storeSource = patchConsts(
		fs.readFileSync('src/lib/Stores/gameStats.svelte.ts', 'utf8'),
		consts
	);
	if (process.env.ARMOR_K) {
		const before = storeSource;
		storeSource = storeSource.replace(
			'calculateAttackDamage(boostedStats.attack, monster.defense, rollD10Result)',
			`Math.round(boostedStats.attack * (1 + rollD10Result / 20) * ${process.env.ARMOR_K} / (${process.env.ARMOR_K} + monster.defense))`
		);
		if (before === storeSource) throw new Error('armor patch failed');
	}
	new Function('exports', 'require', '$state', transpile(storeSource))(
		api,
		() => {},
		(v) => v
	);
	return {
		api,
		s: api.gameState,
		generator,
		bosses: monsterData.monsterTiers.find((tier) => tier.tier === 10).monsters
	};
}

console.log = (() => {
	const log = console.log;
	globalThis.out = log;
	return () => {};
})();
globalThis.setTimeout = (callback) => {
	callback();
	return 0;
};

export const STATS = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense'];
export const POLICIES = ['attack', 'balanced', 'adaptive'];

export function newMemo() {
	return { turns: 0, phys: 0, magic: 0 };
}

export function fight(api, memo) {
	const s = api.gameState;
	let turns = 0;
	let phys = 0;
	let magic = 0;
	let damagingHits = 0;
	while (s.monster.health > 0 && s.player.health > 0) {
		if (
			s.player.health <= s.player.maxHealth * 0.5 &&
			s.inventory.healthPotions > (s.revivePotionAvailable ? 1 : 0)
		)
			api.useHealthPotion();
		s.turnInProgress = false;
		const before = s.monster.health;
		const hpBefore = s.player.health;
		api.calculateAttackMonsterDamage();
		turns++;
		if (s.monster.health < before) damagingHits++;
		magic += Math.max(0, hpBefore - s.player.health);
		if (!s.monsterDefeated && s.player.health > 0 && s.monster.health > 0) {
			s.turnInProgress = false;
			const hp = s.player.health;
			const message = api.calculateAttackPlayerDamage();
			const lost = Math.max(0, hp - s.player.health);
			if (message.startsWith('Monster uses')) magic += lost;
			else phys += lost;
		}
		if (s.runLost || s.player.health <= 0) break;
	}
	if (memo) {
		memo.turns = memo.turns * 0.5 + turns * 0.5;
		memo.phys = memo.phys * 0.5 + phys * 0.5;
		memo.magic = memo.magic * 0.5 + magic * 0.5;
	}
	return { won: s.monsterDefeated && !s.runLost && s.player.health > 0, damagingHits };
}

function adaptiveNeeds(s, memo) {
	const needs = [];
	if (memo.turns > 3) needs.push('attack');
	if (memo.phys + memo.magic > s.player.maxHealth * 0.25) {
		needs.push(memo.phys >= memo.magic ? 'defense' : 'magicDefense');
		needs.push('healthRegen');
	}
	if (!needs.length) needs.push('attack');
	return needs;
}

export function shop(api, policy, memo) {
	const s = api.gameState;
	const keepForPotion =
		s.inventory.healthPotions < s.inventory.maxPotions &&
		s.inventory.gold >= api.getPotionPrice() + 50;
	if (keepForPotion) api.buyPotion();
	if (policy === 'attack') {
		while (api.getStatUpgradePrice('attack') <= s.inventory.gold) {
			if (!api.buyStatUpgrade('attack')) break;
		}
		return;
	}
	const pool = policy === 'adaptive' ? adaptiveNeeds(s, memo) : STATS;
	for (let n = 0; n < 50; n++) {
		const choices = pool
			.map((key) => ({ key, cost: api.getStatUpgradePrice(key), value: s.player[key] }))
			.filter((choice) => choice.cost <= s.inventory.gold)
			.sort((a, b) => a.cost - b.cost || a.value - b.value);
		if (!choices.length) break;
		if (!api.buyStatUpgrade(choices[0].key)) break;
	}
}

export function chooseTier(api, policy, memo) {
	const s = api.gameState;
	const stat =
		policy === 'attack'
			? 'attack'
			: policy === 'adaptive'
				? adaptiveNeeds(s, memo)[0]
				: [...STATS].sort((a, b) => s.player[a] - s.player[b])[0];
	const roll = Math.random();
	const boon = roll < 0.35 ? 'health' : roll < 0.55 ? 'gold' : roll < 0.75 ? 'potions' : 'magic';
	api.chooseTierUpgrade(boon, stat);
}

export function startRun(env, policy, day, seed) {
	const { api, s, generator } = env;
	Math.random = rng(seed);
	const order = generator.MonsterGenerator(new Date(Date.UTC(2020, 0, 1 + day)));
	Object.assign(s.player, {
		health: 100,
		maxHealth: 100,
		attack: 2,
		defense: 2,
		magicPower: 1,
		magicDefense: 1,
		magicHitBonus: 0,
		healthRegen: 0,
		statusEffects: []
	});
	Object.assign(s.inventory, { gold: 100, healthPotions: 1, maxPotions: 3 });
	s.turnInProgress = false;
	api.initializeMonsterOrder(order);
	api.openInitialShop();
	const memo = newMemo();
	shop(api, policy, memo);
	api.advanceToNextMonster();
	return memo;
}

// Plays encounters [from, to). Returns { died, killer, oneHits, kills } and leaves state after the last win (shop done, next monster loaded unless to === 99).
export function playRange(env, policy, memo, from, to, stats) {
	const { api, s } = env;
	for (let encounter = from; encounter < to; encounter++) {
		const { won, damagingHits } = fight(api, memo);
		const stage = Math.floor(encounter / 10);
		if (!won) {
			if (stats) {
				stats.deaths[stage]++;
				if (s.monster.elite) stats.eliteDeaths = (stats.eliteDeaths ?? 0) + 1;
				stats.killers[s.monster.name] = (stats.killers[s.monster.name] ?? 0) + 1;
			}
			return false;
		}
		if (stats) {
			stats.kills[stage]++;
			if (damagingHits === 1) stats.oneHits[stage]++;
		}
		if (encounter === 98) return true;
		if (s.tierUpgradePending) chooseTier(api, policy, memo);
		api.openShop();
		shop(api, policy, memo);
		api.advanceToNextMonster();
	}
	return true;
}

export function snapshot(s) {
	return structuredClone(s);
}

export function restore(s, snap) {
	const copy = structuredClone(snap);
	for (const key of Object.keys(copy)) s[key] = copy[key];
}

export function applyStage(s, stage, pressure) {
	const start = (stage - 1) * 10;
	for (let i = start; i < Math.min(start + 10, 99); i++) {
		const monster = s.monsterOrder[i];
		for (const [stat, multiplier] of Object.entries(pressure)) {
			monster[stat] = Math.max(stat === 'health' ? 1 : 0, Math.round(monster[stat] * multiplier));
		}
	}
	if (s.monster === s.monsterOrder[start]) s.monsterMaxHealth = s.monster.health;
}

export function bossFight(env, snap, memo, boss, blessing, seed, policy) {
	const { api, s } = env;
	restore(s, snap);
	s.monsterOrder[99] = structuredClone(boss);
	Math.random = rng(seed);
	if (blessing === 'none') {
		s.player.health = s.player.maxHealth;
		s.player.statusEffects = [];
		s.bossBlessingPending = false;
	} else api.chooseFinalBlessing(blessing);
	api.openShop();
	shop(api, policy, { ...memo });
	api.advanceToNextMonster();
	const result = fight(api);
	return result.won && s.runWon;
}
