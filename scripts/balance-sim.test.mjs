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

test('the JSON report includes the defense policy and accounts for each run', () => {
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
	assert.deepEqual(report.config.policies, ['attack', 'balanced', 'adaptive', 'defense']);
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

test('a complete modeled run matches independently stepped game actions', () => {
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
