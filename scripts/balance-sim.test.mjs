import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import {
	buyShopUpgrades,
	chooseTierUpgrade,
	confidenceInterval95,
	createRng,
	fight,
	loadGame,
	newPolicyReport,
	outcomeEstimate,
	playRegularMonsters,
	runBossFight,
	startRun
} from './balance-sim.mjs';

test('confidence intervals distinguish no data from observed zero wins', () => {
	assert.equal(confidenceInterval95(0, 0), null);
	assert.deepEqual(confidenceInterval95(0, 10), { low: 0, high: 27.8 });
	assert.deepEqual(confidenceInterval95(10, 10), { low: 72.2, high: 100 });
});

test('unresolved fights produce bounds instead of false loss rates', () => {
	assert.deepEqual(outcomeEstimate(2, 10, 3), {
		percent: 20,
		unresolved: 3,
		maxPossiblePercent: 50,
		confidenceInterval95: null
	});
	assert.deepEqual(outcomeEstimate(0, 0), {
		percent: null,
		unresolved: 0,
		maxPossiblePercent: null,
		confidenceInterval95: null
	});
});

test('simulated runs reset to the game-defined starting player and inventory', () => {
	const env = loadGame();
	const expectedPlayer = structuredClone(env.state.player);
	const expectedInventory = structuredClone(env.state.inventory);
	const previousRandom = Math.random;
	try {
		env.api.getStatUpgradePrice = () => Infinity;
		env.api.buyPotion = () => false;
		env.api.advanceToNextMonster = () => {};
		for (let run = 0; run < 2; run++) {
			env.state.player.health = 9999;
			env.state.player.attack = 9999;
			env.state.player.statusEffects.push({ type: 'stun', turnsRemaining: 1 });
			env.state.inventory.gold = 9999;
			env.state.inventory.healthPotions = 9999;
			startRun(env, 'attack', run, 12345 + run);
			assert.deepEqual(env.state.player, expectedPlayer);
			assert.deepEqual(env.state.inventory, expectedInventory);
		}
	} finally {
		Math.random = previousRandom;
	}
});

test('every stat purchase adds one point while its price increases', () => {
	const { api, state } = loadGame();
	state.shopOpen = true;
	state.inventory.gold = 100000;
	for (const stat of ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense']) {
		const initialStat = state.player[stat];
		const initialPrice = api.getStatUpgradePrice(stat);
		for (let purchase = 1; purchase <= 10; purchase++) {
			assert.equal(api.buyStatUpgrade(stat), true);
			assert.equal(state.player[stat], initialStat + purchase);
			assert.equal(state.statUpgradePurchases[stat], purchase);
		}
		assert.ok(api.getStatUpgradePrice(stat) > initialPrice);
	}
});

test('tier health scaling applies to regular monsters and simulated bosses', () => {
	const { generator, bosses } = loadGame();
	for (let tier = 1; tier <= 10; tier++) {
		assert.equal(generator.scaleTierHealth(100, tier), 100 + tier * 5);
	}
	const monsterData = {};
	const source = fs.readFileSync(
		new URL('../src/lib/Monsters/monsterList.ts', import.meta.url),
		'utf8'
	);
	const compiled = ts.transpileModule(source, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;
	new Function('exports', 'require', compiled)(monsterData, () => ({}));
	const order = generator.MonsterGenerator(new Date('2020-01-01T00:00:00.000Z'));
	const firstTier = monsterData.monsterTiers.find((tier) => tier.tier === 1).monsters;
	for (const monster of order.slice(0, 10)) {
		const original = firstTier.find((candidate) => candidate.name === monster.name);
		assert.equal(monster.health, generator.scaleTierHealth(original.health, 1));
	}
	const originalBosses = monsterData.monsterTiers.find((tier) => tier.tier === 10).monsters;
	for (const boss of bosses) {
		const original = originalBosses.find((candidate) => candidate.name === boss.name);
		assert.equal(boss.health, generator.scaleTierHealth(original.health, 10));
	}
	assert.equal(order[99].health, bosses.find((boss) => boss.name === order[99].name).health);
});

test('raptor and octopus entries have valid image assets and tier 8 stats', () => {
	const monsterData = {};
	const source = fs.readFileSync(
		new URL('../src/lib/Monsters/monsterList.ts', import.meta.url),
		'utf8'
	);
	const compiled = ts.transpileModule(source, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;
	new Function('exports', 'require', compiled)(monsterData, () => ({}));

	const entries = monsterData.monsterTiers.flatMap((tier) =>
		tier.monsters
			.filter((monster) => /Raptor|Octopus/.test(monster.name))
			.map((monster) => ({ ...monster, tier: tier.tier }))
	);
	assert.equal(entries.length, 12);
	for (const monster of entries) {
		const imagePath = monster.imageUrl.replace(/^\/MonsterImages\//, '../static/MonsterImages/');
		assert.equal(fs.existsSync(new URL(imagePath, import.meta.url)), true, monster.name);
	}
	const criticalRaptor = entries.find((monster) => monster.name === 'Critical Raptor');
	assert.equal(criticalRaptor.tier, 8);
	assert.equal(criticalRaptor.health, 74);
	assert.equal(criticalRaptor.rewardGold, 79);

	const { generator } = loadGame();
	const generatedNames = new Set();
	for (let day = 0; day < 100; day++) {
		for (const monster of generator.MonsterGenerator(new Date(Date.UTC(2020, 0, day + 1)))) {
			generatedNames.add(monster.name);
		}
	}
	for (const monster of entries) assert.ok(generatedNames.has(monster.name), monster.name);
});

test('magic power and tier bonuses increase magic hit chance up to 100%', () => {
	const { api, state } = loadGame();
	state.player.magicPower = 1;
	state.player.magicHitBonus = 0;
	assert.equal(api.getPlayerMagicHitChance(), 0.2);
	state.player.magicPower = 11;
	state.player.magicHitBonus = 0.05;
	assert.ok(Math.abs(api.getPlayerMagicHitChance() - 0.35) < 1e-10);
	state.player.magicPower = 100;
	assert.equal(api.getPlayerMagicHitChance(), 1);
});

test('magic hits respect the scaled chance on the non-base-hit roll', () => {
	const { api, state } = loadGame();
	const previousRandom = Math.random;
	const previousTimeout = globalThis.setTimeout;
	try {
		for (const [roll, expectedDamage] of [
			[0.1874, 22],
			[0.1876, 0]
		]) {
			state.player.attack = 0;
			state.player.magicPower = 11;
			state.player.magicHitBonus = 0.05;
			state.monster = { name: 'Test', defense: 0, health: 100 };
			state.turnInProgress = false;
			const rolls = [0.5, 0, roll];
			Math.random = () => {
				assert.ok(rolls.length, 'unexpected random roll');
				return rolls.shift();
			};
			globalThis.setTimeout = () => 0;
			api.calculateAttackMonsterDamage();
			assert.equal(state.monster.health, 100 - expectedDamage);
			assert.equal(rolls.length, 0);
		}
	} finally {
		Math.random = previousRandom;
		globalThis.setTimeout = previousTimeout;
	}
});

test('attack above 15 ignores one monster defense for every two points', () => {
	const { api, state } = loadGame();
	const previousRandom = Math.random;
	const previousTimeout = globalThis.setTimeout;
	try {
		for (const [attack, defense, expected] of [
			[15, 10, 6],
			[16, 10, 7],
			[17, 10, 9],
			[19, 10, 12],
			[17, 0, 18],
			[17, 100, 0]
		]) {
			state.player.attack = attack;
			state.player.magicPower = 1;
			state.player.magicHitBonus = 0;
			state.monster = { name: 'Test', defense, health: 100 };
			state.turnInProgress = false;
			const rolls = [0.1, 0, 0.99];
			Math.random = () => {
				assert.ok(rolls.length, 'unexpected random roll');
				return rolls.shift();
			};
			globalThis.setTimeout = () => 0;
			api.calculateAttackMonsterDamage();
			assert.equal(state.monster.health, 100 - expected, `attack ${attack}`);
			assert.equal(rolls.length, 0);
		}
	} finally {
		Math.random = previousRandom;
		globalThis.setTimeout = previousTimeout;
	}
});

test('a magic hit deals twice the player magic power', () => {
	const { api, state } = loadGame();
	const previousRandom = Math.random;
	const previousTimeout = globalThis.setTimeout;
	try {
		state.player.attack = 0;
		state.player.magicPower = 5;
		state.monster = { name: 'Test', defense: 0, health: 100 };
		state.turnInProgress = false;
		const rolls = [0.5, 0.9];
		Math.random = () => {
			assert.ok(rolls.length, 'unexpected random roll');
			return rolls.shift();
		};
		globalThis.setTimeout = () => 0;
		api.calculateAttackMonsterDamage();
		assert.equal(state.monster.health, 90);
		assert.equal(rolls.length, 0);
	} finally {
		Math.random = previousRandom;
		globalThis.setTimeout = previousTimeout;
	}
});

test('regeneration restores 0.5% of maximum health per point after a kill', () => {
	const { api, state } = loadGame();
	const previousRandom = Math.random;
	try {
		state.player.attack = 100;
		state.player.healthRegen = 5;
		state.player.maxHealth = 1000;
		state.player.health = 500;
		state.monster = { name: 'Test', defense: 0, health: 10, rewardGold: 0 };
		state.turnInProgress = false;
		Math.random = () => 0.5;
		api.calculateAttackMonsterDamage();
		assert.equal(state.player.health, 525);
	} finally {
		Math.random = previousRandom;
	}
});

test('vitality adds 50 maximum health and fully heals', () => {
	const { api, state } = loadGame();
	for (const initialHealth of [20, 100]) {
		state.player.maxHealth = 100;
		state.player.health = initialHealth;
		state.tierUpgradePending = true;
		const initialAttack = state.player.attack;
		assert.equal(api.chooseTierUpgrade('health', 'attack'), true);
		assert.equal(state.player.maxHealth, 150);
		assert.equal(state.player.health, 150);
		assert.equal(state.player.attack, initialAttack + 1);
		assert.equal(state.tierUpgradePending, false);
	}
});

test('potion tier rewards increase capacity without refilling inventory', () => {
	const { api, state } = loadGame();
	for (const potionCount of [0, 2, 3]) {
		state.inventory.maxPotions = 3;
		state.inventory.healthPotions = potionCount;
		state.tierUpgradePending = true;
		const initialAttack = state.player.attack;
		assert.equal(api.chooseTierUpgrade('potions', 'attack'), true);
		assert.equal(state.inventory.maxPotions, 4);
		assert.equal(state.inventory.healthPotions, potionCount);
		assert.equal(state.player.attack, initialAttack + 1);
		assert.equal(state.tierUpgradePending, false);
	}
});

test('shop policies restock potions when needed and reserve a revival potion', () => {
	for (const { gold, health, potions, capacity, revive, expected } of [
		{ gold: 100, health: 100, potions: 1, capacity: 3, revive: false, expected: 0 },
		{ gold: 50, health: 100, potions: 0, capacity: 3, revive: false, expected: 1 },
		{ gold: 49, health: 100, potions: 0, capacity: 3, revive: false, expected: 0 },
		{ gold: 50, health: 50, potions: 1, capacity: 3, revive: false, expected: 1 },
		{ gold: 50, health: 50, potions: 2, capacity: 3, revive: false, expected: 0 },
		{ gold: 50, health: 100, potions: 1, capacity: 3, revive: true, expected: 1 },
		{ gold: 50, health: 50, potions: 1, capacity: 1, revive: true, expected: 0 }
	]) {
		const state = {
			inventory: { gold, healthPotions: potions, maxPotions: capacity },
			player: { health, maxHealth: 100, attack: 2 },
			revivePotionAvailable: revive
		};
		let bought = 0;
		const api = {
			gameState: state,
			getPotionPrice: () => 50,
			buyPotion() {
				bought++;
				state.inventory.gold -= 50;
				state.inventory.healthPotions++;
				return true;
			},
			getStatUpgradePrice: () => 1000
		};
		buyShopUpgrades(api, 'attack', {});
		assert.equal(bought, expected, JSON.stringify({ gold, health, potions, capacity, revive }));
	}
});

test('the defense policy invests its shop gold and tier point in defense', () => {
	const purchases = [];
	let tierStat;
	const state = {
		inventory: { gold: 30, healthPotions: 3, maxPotions: 3 },
		player: { defense: 2 }
	};
	const api = {
		gameState: state,
		getStatUpgradePrice: () => 10,
		buyStatUpgrade(stat) {
			purchases.push(stat);
			state.inventory.gold -= 10;
			return true;
		},
		chooseTierUpgrade(_boon, stat) {
			tierStat = stat;
		}
	};
	buyShopUpgrades(api, 'defense', {});
	chooseTierUpgrade(api, 'defense', {});
	assert.deepEqual(purchases, ['defense', 'defense', 'defense']);
	assert.equal(tierStat, 'defense');
});

test('the magic policy invests its shop gold and tier point in magic power', () => {
	const purchases = [];
	let tierStat;
	const state = {
		inventory: { gold: 30, healthPotions: 3, maxPotions: 3 },
		player: { magicPower: 1 }
	};
	const api = {
		gameState: state,
		getStatUpgradePrice: () => 10,
		buyStatUpgrade(stat) {
			purchases.push(stat);
			state.inventory.gold -= 10;
			return true;
		},
		chooseTierUpgrade(_boon, stat) {
			tierStat = stat;
		}
	};
	buyShopUpgrades(api, 'magic', {});
	chooseTierUpgrade(api, 'magic', {});
	assert.deepEqual(purchases, ['magicPower', 'magicPower', 'magicPower']);
	assert.equal(tierStat, 'magicPower');
});

test('the JSON report includes all policies and accounts for each run', () => {
	const output = execFileSync(
		process.execPath,
		[
			fileURLToPath(new URL('./balance-sim.mjs', import.meta.url)),
			'--runs',
			'3',
			'--skip-boss',
			'--format',
			'json'
		],
		{ encoding: 'utf8' }
	);
	const report = JSON.parse(output);
	assert.deepEqual(report.config.policies, ['attack', 'balanced', 'adaptive', 'defense', 'magic']);
	assert.equal(report.config.calibratedToRealPlayers, false);
	assert.equal(report.config.dateMode, 'consecutive');
	for (const result of Object.values(report.results)) {
		assert.equal(result.fullRunWinsByBlessing, null);
		assert.equal(result.bossWinMatrix, null);
		const finished = result.deathsByStage.reduce(
			(total, stage) => total + stage.deaths + stage.stalemates,
			result.bossReached.count
		);
		assert.equal(finished, result.runs);
	}
});

test('a fixed UTC date is reported and produces reproducible results', () => {
	const args = [
		fileURLToPath(new URL('./balance-sim.mjs', import.meta.url)),
		'--runs',
		'3',
		'--date',
		'2026-12-13',
		'--skip-boss',
		'--format',
		'json'
	];
	const first = execFileSync(process.execPath, args, { encoding: 'utf8' });
	const second = execFileSync(process.execPath, args, { encoding: 'utf8' });
	assert.equal(first, second);
	const report = JSON.parse(first);
	assert.equal(report.config.dateMode, 'fixed');
	assert.equal(report.config.startDate, '2026-12-13');
});

test('invalid fixed dates are rejected', () => {
	const result = spawnSync(
		process.execPath,
		[fileURLToPath(new URL('./balance-sim.mjs', import.meta.url)), '--date', '2026-02-30'],
		{ encoding: 'utf8' }
	);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /valid UTC date/);
});

test('skipped boss fights are not reported as zero wins', () => {
	const output = execFileSync(
		process.execPath,
		[fileURLToPath(new URL('./balance-sim.mjs', import.meta.url)), '--runs', '1', '--skip-boss'],
		{ encoding: 'utf8' }
	);
	assert.match(output, /Full-run wins: not simulated/);
});

test('boss matchups without any entrants have no conditional win rate', () => {
	const output = execFileSync(
		process.execPath,
		[
			fileURLToPath(new URL('./balance-sim.mjs', import.meta.url)),
			'--runs',
			'1',
			'--format',
			'json'
		],
		{ encoding: 'utf8' }
	);
	const result = JSON.parse(output).results.defense;
	assert.equal(result.bossReached.count, 0);
	assert.equal(result.fullRunWinsByBlessing.physicalShield.percentOfBossFights, null);
	assert.equal(result.fullRunWinsByBlessing.physicalShield.confidenceInterval95OfBossFights, null);
	const matchup = Object.values(result.bossWinMatrix)[0].physicalShield;
	assert.equal(matchup.percentOfBossFights, null);
	assert.equal(matchup.confidenceInterval95, null);
});

test('a surviving monster responds once per player attack', () => {
	let monsterAttacks = 0;
	const state = {
		monster: { health: 2 },
		player: { health: 100, maxHealth: 100 },
		inventory: { healthPotions: 0 },
		damageTaken: { physical: 0, magic: 0, status: 0, other: 0 },
		monsterDefeated: false,
		runLost: false,
		turnInProgress: false,
		lastMonsterMove: ''
	};
	const api = {
		gameState: state,
		calculateAttackMonsterDamage() {
			state.monster.health--;
			if (state.monster.health === 0) state.monsterDefeated = true;
			else
				setTimeout(() => {
					monsterAttacks++;
					state.player.health -= 10;
					state.damageTaken.physical += 10;
					state.lastMonsterMove = 'Monster hits you';
				}, 1);
		},
		calculateAttackPlayerDamage() {
			throw new Error('Monster responses must not be added manually');
		}
	};
	const memo = { turns: 0, physicalDamage: 0, magicDamage: 0 };
	const result = fight(api, memo);
	assert.equal(result.won, true);
	assert.equal(monsterAttacks, 1);
	assert.equal(state.player.health, 90);
	assert.equal(memo.physicalDamage, 5);
});

test('ambush chance increases by stage but the boss cannot ambush', () => {
	const { api, state } = loadGame();
	state.monsterOrder = Array.from({ length: 100 }, () => ({
		name: 'Test',
		attack: 1,
		defense: 1,
		magic: 1,
		health: 10,
		ability: 'Burn'
	}));
	const originalRandom = Math.random;
	try {
		for (const [index, chance] of [
			[0, 0.4],
			[29, 0.4],
			[30, 0.45],
			[40, 0.5],
			[80, 0.5],
			[90, 0.5],
			[98, 0.5]
		]) {
			for (const [roll, expected] of [
				[chance - 0.001, true],
				[chance + 0.001, false]
			]) {
				state.numberOfMonstersDefeated = index;
				state.shopOpen = true;
				state.player.health = 100;
				state.runLost = false;
				state.tierUpgradePending = false;
				state.bossBlessingPending = false;
				let firstRoll = true;
				Math.random = () => {
					if (!firstRoll) return 0;
					firstRoll = false;
					return roll;
				};
				api.advanceToNextMonster();
				assert.equal(
					state.lastMonsterMove.startsWith('Ambush!'),
					expected,
					`encounter ${index + 1}`
				);
			}
		}
		state.numberOfMonstersDefeated = 99;
		state.shopOpen = true;
		state.player.health = 100;
		state.runLost = false;
		state.tierUpgradePending = false;
		state.bossBlessingPending = false;
		Math.random = () => {
			throw new Error('The boss should not roll for an ambush');
		};
		api.advanceToNextMonster();
		assert.equal(state.lastMonsterMove, '');
	} finally {
		Math.random = originalRandom;
	}
});

test('ambushes deal 1.5x physical attack damage without missing or using abilities', () => {
	const { api, state } = loadGame();
	const originalRandom = Math.random;
	try {
		for (const { defense, shield, halfRoll, expected } of [
			{ defense: 7, shield: 0, halfRoll: 0.99, expected: 50 },
			{ defense: 7, shield: 0, halfRoll: 0, expected: 25 },
			{ defense: 7, shield: 10, halfRoll: 0.99, expected: 40 },
			{ defense: 60, shield: 0, halfRoll: null, expected: 0 }
		]) {
			state.monsterOrder = [
				{ name: 'Test', attack: 40, defense: 0, magic: 100, health: 100, ability: 'Burn' },
				{ name: 'Boss', attack: 40, defense: 0, magic: 100, health: 100, ability: 'Burn' }
			];
			state.numberOfMonstersDefeated = 0;
			state.player.health = 100;
			state.player.maxHealth = 100;
			state.player.defense = defense;
			state.player.statusEffects = [];
			state.physicalShieldRemaining = shield;
			state.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
			state.shopOpen = true;
			state.runLost = false;
			state.tierUpgradePending = false;
			state.bossBlessingPending = false;
			const rolls = halfRoll === null ? [0] : [0, halfRoll];
			Math.random = () => {
				assert.ok(rolls.length, 'unexpected random roll');
				return rolls.shift();
			};
			api.advanceToNextMonster();
			assert.equal(state.player.health, 100 - expected);
			assert.deepEqual(state.damageTaken, { physical: expected, magic: 0, status: 0, other: 0 });
			assert.deepEqual(state.player.statusEffects, []);
			assert.match(state.lastMonsterMove, /^Ambush!/);
			assert.equal(rolls.length, 0, 'unused random rolls');
		}
	} finally {
		Math.random = originalRandom;
	}
});

test('adaptive damage accounting separates status ticks and includes ambush damage', () => {
	const state = {
		monster: { health: 1 },
		player: { health: 80, maxHealth: 100 },
		inventory: { healthPotions: 0 },
		damageTaken: { physical: 20, magic: 0, status: 0, other: 0 },
		monsterDefeated: false,
		runLost: false
	};
	const api = {
		gameState: state,
		calculateAttackMonsterDamage() {
			state.monster.health = 0;
			state.monsterDefeated = true;
			state.player.health -= 8;
			state.damageTaken.status += 8;
		}
	};
	const memo = {
		turns: 0,
		physicalDamage: 0,
		magicDamage: 0,
		statusDamage: 0,
		lastDamage: { physical: 0, magic: 0, status: 0, other: 0 }
	};
	fight(api, memo);
	assert.equal(memo.physicalDamage, 10);
	assert.equal(memo.magicDamage, 0);
	assert.equal(memo.statusDamage, 4);
});

test('a status-only threat directs the adaptive policy to regeneration', () => {
	const state = {
		inventory: { gold: 10, healthPotions: 3, maxPotions: 3 },
		player: { maxHealth: 100, healthRegen: 0 }
	};
	const purchases = [];
	const api = {
		gameState: state,
		getStatUpgradePrice: () => 10,
		buyStatUpgrade(stat) {
			purchases.push(stat);
			state.inventory.gold = 0;
			return true;
		}
	};
	buyShopUpgrades(api, 'adaptive', {
		turns: 1,
		physicalDamage: 0,
		magicDamage: 0,
		statusDamage: 30
	});
	assert.deepEqual(purchases, ['healthRegen']);
});

test('unresolved fights are reported as stalemates', () => {
	const state = {
		monster: { health: 100 },
		player: { health: 100, maxHealth: 100 },
		inventory: { healthPotions: 0 },
		damageTaken: { physical: 0, magic: 0, status: 0, other: 0 },
		monsterDefeated: false,
		runLost: false
	};
	const result = fight({ gameState: state, calculateAttackMonsterDamage() {} });
	assert.equal(result.won, false);
	assert.equal(result.stalled, true);
});

test('simulated fights match real game turns across seeded monster abilities', () => {
	const source = fs.readFileSync(
		new URL('../src/lib/Stores/gameStats.svelte.ts', import.meta.url),
		'utf8'
	);
	const compiled = ts.transpileModule(source, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;
	function makeGame(ability) {
		const api = {};
		new Function('exports', 'require', '$state', compiled)(
			api,
			() => ({ playSoundEffect() {} }),
			(value) => value
		);
		const state = api.gameState;
		state.monster = {
			name: 'Test monster',
			health: 60,
			attack: 8,
			defense: 1,
			magic: 8,
			rewardGold: 10,
			ability
		};
		state.monsterMaxHealth = 60;
		state.monsterOrder = Array(100).fill(null);
		return api;
	}
	function seededRandom(seed) {
		let value = seed;
		return () => {
			value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
			return value / 4294967296;
		};
	}
	const previousRandom = Math.random;
	const previousTimeout = globalThis.setTimeout;
	try {
		globalThis.setTimeout = (callback) => {
			callback();
			return 0;
		};
		for (const ability of [
			'Burn',
			'Poison',
			'Freeze',
			'Stun',
			'Blast',
			'Speed',
			'Double-Strike',
			'Rest',
			'Absorb',
			'Slice',
			'Devour',
			'Shock',
			'Smash'
		]) {
			for (const seed of [123, 456, 789]) {
				const manual = makeGame(ability);
				const simulated = makeGame(ability);
				Math.random = seededRandom(seed);
				let turns = 0;
				while (
					manual.gameState.monster.health > 0 &&
					manual.gameState.player.health > 0 &&
					turns < 1000
				) {
					const state = manual.gameState;
					if (
						state.player.health <= state.player.maxHealth * 0.5 &&
						state.inventory.healthPotions > (state.revivePotionAvailable ? 1 : 0)
					)
						manual.useHealthPotion();
					manual.calculateAttackMonsterDamage();
					turns++;
				}
				Math.random = seededRandom(seed);
				fight(simulated);
				assert.deepEqual(simulated.gameState, manual.gameState, `${ability}, seed ${seed}`);
			}
		}
	} finally {
		Math.random = previousRandom;
		globalThis.setTimeout = previousTimeout;
	}
});

test('a complete high-health modeled run matches independently stepped game actions', () => {
	const simulated = loadGame();
	const manual = loadGame();
	const seed = 91000000;
	const bossSeed = 77000000;
	const previousRandom = Math.random;
	const previousTimeout = globalThis.setTimeout;
	try {
		globalThis.setTimeout = (callback) => {
			callback();
			return 0;
		};
		const memo = startRun(simulated, 'attack', 0, seed);
		simulated.state.player.maxHealth = 10000;
		simulated.state.player.health = 10000;
		const reachedBoss = playRegularMonsters(simulated, 'attack', memo, newPolicyReport());
		assert.equal(reachedBoss, true, 'the selected replay must exercise the boss');
		const savedState = structuredClone(simulated.state);
		const boss = structuredClone(simulated.state.monsterOrder[99]);

		Math.random = createRng(seed);
		manual.api.initializeMonsterOrder(
			manual.generator.MonsterGenerator(new Date(Date.UTC(2020, 0, 1)))
		);
		manual.api.openInitialShop();
		buyShopUpgrades(manual.api, 'attack', {});
		manual.api.advanceToNextMonster();
		manual.state.player.maxHealth = 10000;
		manual.state.player.health = 10000;
		while (!manual.state.runLost && manual.state.numberOfMonstersDefeated < 99) {
			const state = manual.state;
			let turns = 0;
			while (state.monster.health > 0 && state.player.health > 0 && turns < 1000) {
				if (
					state.player.health <= state.player.maxHealth * 0.5 &&
					state.inventory.healthPotions > 0
				)
					manual.api.useHealthPotion();
				manual.api.calculateAttackMonsterDamage();
				turns++;
			}
			assert.ok(turns < 1000, 'manual replay stalled');
			if (state.runLost || state.numberOfMonstersDefeated === 99) break;
			if (state.tierUpgradePending) chooseTierUpgrade(manual.api, 'attack', {});
			manual.api.openShop();
			buyShopUpgrades(manual.api, 'attack', {});
			manual.api.advanceToNextMonster();
		}
		assert.equal(manual.state.numberOfMonstersDefeated, 99);
		assert.deepEqual(simulated.state, manual.state, 'before the final blessing');
		const manualSavedState = structuredClone(manual.state);
		for (const blessing of [
			'none',
			'physicalShield',
			'magicShield',
			'statusShield',
			'revivePotion'
		]) {
			const result = runBossFight(simulated, savedState, memo, boss, blessing, bossSeed, 'attack');
			Object.assign(manual.state, structuredClone(manualSavedState));
			Math.random = createRng(bossSeed);
			if (blessing === 'none') {
				manual.state.player.health = manual.state.player.maxHealth;
				manual.state.player.statusEffects = [];
				manual.state.bossBlessingPending = false;
			} else {
				manual.api.chooseFinalBlessing(blessing);
			}
			manual.api.openShop();
			buyShopUpgrades(manual.api, 'attack', {});
			manual.api.advanceToNextMonster();
			let bossTurns = 0;
			while (
				manual.state.monster.health > 0 &&
				manual.state.player.health > 0 &&
				bossTurns < 1000
			) {
				if (
					manual.state.player.health <= manual.state.player.maxHealth * 0.5 &&
					manual.state.inventory.healthPotions > (manual.state.revivePotionAvailable ? 1 : 0)
				)
					manual.api.useHealthPotion();
				manual.api.calculateAttackMonsterDamage();
				bossTurns++;
			}
			assert.ok(bossTurns < 1000, 'manual boss replay stalled');
			assert.equal(result.won, manual.state.runWon && !manual.state.runLost, blessing);
			assert.deepEqual(simulated.state, manual.state, blessing);
		}
	} finally {
		Math.random = previousRandom;
		globalThis.setTimeout = previousTimeout;
	}
});
