import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultSeed = 91000000;
const defaultStartDate = '2020-01-01';
const bossSeedOffset = 77000000 - defaultSeed;
const policies = ['attack', 'balanced', 'adaptive', 'defense', 'magic'];
const stats = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense'];
const blessings = ['none', 'physicalShield', 'magicShield', 'statusShield', 'revivePotion'];
const playerStats = [...stats, 'maxHealth'];
const maxCombatTurns = 1000;
const tierBoonProbabilities = { health: 0.35, gold: 0.2, potions: 0.2, magic: 0.25 };

function parseArgs(args) {
	const options = { runs: 500, seed: defaultSeed, format: 'text', skipBoss: false, date: null };
	for (let index = 0; index < args.length; index++) {
		const arg = args[index];
		if (arg === '--help' || arg === '-h') {
			console.log(
				'Usage: pnpm run simulate:balance -- [--runs N] [--seed N] [--date YYYY-MM-DD] [--format text|json] [--skip-boss]'
			);
			process.exit(0);
		}
		if (arg === '--skip-boss') {
			options.skipBoss = true;
			continue;
		}
		if (!['--runs', '--seed', '--format', '--date'].includes(arg)) {
			throw new Error(`Unknown option: ${arg}`);
		}
		const value = args[++index];
		if (!value) throw new Error(`Missing value for ${arg}`);
		if (arg === '--format') {
			if (!['text', 'json'].includes(value)) throw new Error('--format must be text or json');
			options.format = value;
			continue;
		}
		if (arg === '--date') {
			const date = new Date(`${value}T00:00:00.000Z`);
			if (
				!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
				Number.isNaN(date.getTime()) ||
				date.toISOString().slice(0, 10) !== value
			) {
				throw new Error('--date must be a valid UTC date in YYYY-MM-DD format');
			}
			options.date = value;
			continue;
		}
		const number = Number(value);
		if (!Number.isSafeInteger(number) || number < (arg === '--runs' ? 1 : 0)) {
			throw new Error(`${arg} must be a ${arg === '--runs' ? 'positive' : 'non-negative'} integer`);
		}
		options[arg === '--runs' ? 'runs' : 'seed'] = number;
	}
	return options;
}

function readSource(relativePath) {
	return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function transpile(source) {
	return ts.transpileModule(source, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;
}

export function loadGame() {
	const monsterData = {};
	new Function('exports', 'require', transpile(readSource('src/lib/Monsters/monsterList.ts')))(
		monsterData,
		() => ({})
	);

	const generator = {};
	new Function('exports', 'require', transpile(readSource('src/lib/Monsters/MonsterGenerator.ts')))(
		generator,
		() => monsterData
	);

	const api = {};
	new Function(
		'exports',
		'require',
		'$state',
		transpile(readSource('src/lib/Stores/gameStats.svelte.ts'))
	)(
		api,
		() => ({ playSoundEffect: () => {} }),
		(value) => value
	);

	return {
		api,
		state: api.gameState,
		initialPlayer: structuredClone(api.gameState.player),
		initialInventory: structuredClone(api.gameState.inventory),
		generator,
		bosses: monsterData.monsterTiers
			.find((tier) => tier.tier === 10)
			.monsters.map((boss) => ({ ...boss, health: generator.scaleTierHealth(boss.health, 10) }))
	};
}

export function createRng(seed) {
	let value = seed | 0;
	return () => {
		value += 0x6d2b79f5;
		let result = value;
		result = Math.imul(result ^ (result >>> 15), result | 1);
		result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
		return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
	};
}

export function confidenceInterval95(count, total) {
	if (total === 0) return null;
	const z = 1.959963984540054;
	const proportion = count / total;
	const denominator = 1 + (z * z) / total;
	const center = (proportion + (z * z) / (2 * total)) / denominator;
	const margin =
		(z * Math.sqrt((proportion * (1 - proportion)) / total + (z * z) / (4 * total * total))) /
		denominator;
	return {
		low: Number((Math.max(0, center - margin) * 100).toFixed(1)),
		high: Number((Math.min(1, center + margin) * 100).toFixed(1))
	};
}

export function outcomeEstimate(count, total, unresolved = 0) {
	const percent = total > 0 ? Number(((count / total) * 100).toFixed(1)) : null;
	return {
		percent,
		unresolved,
		maxPossiblePercent:
			total > 0 ? Number((((count + unresolved) / total) * 100).toFixed(1)) : null,
		confidenceInterval95: unresolved > 0 ? null : confidenceInterval95(count, total)
	};
}

function newCombatMemo() {
	return {
		turns: 0,
		physicalDamage: 0,
		magicDamage: 0,
		statusDamage: 0,
		lastDamage: { physical: 0, magic: 0, status: 0, other: 0 }
	};
}

function adaptiveNeeds(state, memo) {
	const needs = [];
	if (memo.turns > 3) needs.push('attack');
	if (memo.physicalDamage + memo.magicDamage + memo.statusDamage > state.player.maxHealth * 0.25) {
		if (memo.physicalDamage + memo.magicDamage > 0) {
			needs.push(memo.physicalDamage >= memo.magicDamage ? 'defense' : 'magicDefense');
		}
		needs.push('healthRegen');
	}
	if (needs.length === 0) needs.push('attack');
	return needs;
}

export function fight(api, memo) {
	const state = api.gameState;
	let turns = 0;
	const damageBefore = { ...(memo?.lastDamage ?? state.damageTaken) };
	let damagingHits = 0;
	while (state.monster.health > 0 && state.player.health > 0 && turns < maxCombatTurns) {
		if (
			state.player.health <= state.player.maxHealth * 0.5 &&
			state.inventory.healthPotions > (state.revivePotionAvailable ? 1 : 0)
		)
			api.useHealthPotion();

		state.turnInProgress = false;
		const monsterHealthBefore = state.monster.health;
		const pendingResponses = [];
		const previousSetTimeout = globalThis.setTimeout;
		globalThis.setTimeout = (callback) => {
			pendingResponses.push(callback);
			return 0;
		};
		try {
			api.calculateAttackMonsterDamage();
		} finally {
			globalThis.setTimeout = previousSetTimeout;
		}
		turns++;
		if (state.monster.health < monsterHealthBefore) damagingHits++;

		for (const respond of pendingResponses) {
			respond();
		}
		if (state.runLost || state.player.health <= 0) break;
	}

	if (memo) {
		memo.turns = memo.turns * 0.5 + turns * 0.5;
		memo.physicalDamage =
			memo.physicalDamage * 0.5 + (state.damageTaken.physical - damageBefore.physical) * 0.5;
		memo.magicDamage =
			memo.magicDamage * 0.5 + (state.damageTaken.magic - damageBefore.magic) * 0.5;
		memo.statusDamage =
			(memo.statusDamage ?? 0) * 0.5 + (state.damageTaken.status - damageBefore.status) * 0.5;
		memo.lastDamage = { ...state.damageTaken };
	}
	return {
		won: state.monsterDefeated && !state.runLost && state.player.health > 0,
		damagingHits,
		stalled: turns >= maxCombatTurns && state.monster.health > 0 && state.player.health > 0
	};
}

export function buyShopUpgrades(api, policy, memo) {
	const state = api.gameState;
	const usablePotions = state.inventory.healthPotions - (state.revivePotionAvailable ? 1 : 0);
	const needsPotion =
		state.inventory.healthPotions < state.inventory.maxPotions &&
		(usablePotions <= 0 ||
			(usablePotions < 2 && state.player.health <= state.player.maxHealth * 0.5)) &&
		state.inventory.gold >= api.getPotionPrice();
	if (needsPotion) api.buyPotion();

	const focusedStat =
		policy === 'magic' ? 'magicPower' : policy === 'attack' || policy === 'defense' ? policy : null;
	if (focusedStat) {
		while (api.getStatUpgradePrice(focusedStat) <= state.inventory.gold) {
			if (!api.buyStatUpgrade(focusedStat)) break;
		}
		return;
	}

	const pool = policy === 'adaptive' ? adaptiveNeeds(state, memo) : stats;
	for (let purchase = 0; purchase < 50; purchase++) {
		const choices = pool
			.map((key) => ({ key, cost: api.getStatUpgradePrice(key), value: state.player[key] }))
			.filter((choice) => choice.cost <= state.inventory.gold)
			.sort((a, b) => a.cost - b.cost || a.value - b.value);
		if (choices.length === 0 || !api.buyStatUpgrade(choices[0].key)) break;
	}
}

export function chooseTierUpgrade(api, policy, memo) {
	const state = api.gameState;
	const stat =
		policy === 'magic'
			? 'magicPower'
			: policy === 'attack' || policy === 'defense'
				? policy
				: policy === 'adaptive'
					? adaptiveNeeds(state, memo)[0]
					: [...stats].sort((a, b) => state.player[a] - state.player[b])[0];
	const roll = Math.random();
	let cumulativeProbability = 0;
	let boon = 'magic';
	for (const [choice, probability] of Object.entries(tierBoonProbabilities)) {
		cumulativeProbability += probability;
		if (roll < cumulativeProbability) {
			boon = choice;
			break;
		}
	}
	api.chooseTierUpgrade(boon, stat);
}

export function startRun(env, policy, day, seed, startDate = defaultStartDate) {
	const { api, state, generator } = env;
	Math.random = createRng(seed);
	const order = generator.MonsterGenerator(
		new Date(Date.parse(`${startDate}T00:00:00.000Z`) + day * 86400000)
	);
	Object.assign(state.player, structuredClone(env.initialPlayer));
	Object.assign(state.inventory, structuredClone(env.initialInventory));
	state.turnInProgress = false;
	api.initializeMonsterOrder(order);
	api.openInitialShop();
	const memo = newCombatMemo();
	buyShopUpgrades(api, policy, memo);
	api.advanceToNextMonster();
	return memo;
}

export function playRegularMonsters(env, policy, memo, report) {
	const { api, state } = env;
	for (let encounter = 0; encounter < 99; encounter++) {
		const { won, damagingHits, stalled } = fight(api, memo);
		const stage = Math.floor(encounter / 10);
		if (!won) {
			if (stalled) {
				report.stalematesByStage[stage]++;
				return false;
			}
			report.deathsByStage[stage]++;
			report.deathsByMonster[state.monster.name] =
				(report.deathsByMonster[state.monster.name] ?? 0) + 1;
			if (state.monster.elite) report.eliteDeaths++;
			return false;
		}

		report.killsByStage[stage]++;
		if (damagingHits === 1) report.oneHitKillsByStage[stage]++;
		if (encounter === 98) return true;
		if (state.tierUpgradePending) chooseTierUpgrade(api, policy, memo);
		api.openShop();
		buyShopUpgrades(api, policy, memo);
		api.advanceToNextMonster();
	}
	return true;
}

function snapshot(state) {
	return structuredClone(state);
}

function restore(state, savedState) {
	const copy = structuredClone(savedState);
	for (const key of Object.keys(copy)) state[key] = copy[key];
}

export function runBossFight(env, savedState, memo, boss, blessing, seed, policy) {
	const { api, state } = env;
	restore(state, savedState);
	state.monsterOrder[99] = structuredClone(boss);
	Math.random = createRng(seed);
	if (blessing === 'none') {
		state.player.health = state.player.maxHealth;
		state.player.statusEffects = [];
		state.bossBlessingPending = false;
	} else {
		api.chooseFinalBlessing(blessing);
	}
	api.openShop();
	buyShopUpgrades(api, policy, { ...memo });
	api.advanceToNextMonster();
	const result = fight(api);
	return { won: result.won && state.runWon, stalled: result.stalled };
}

export function newPolicyReport() {
	return {
		deathsByStage: Array(10).fill(0),
		stalematesByStage: Array(10).fill(0),
		killsByStage: Array(10).fill(0),
		oneHitKillsByStage: Array(10).fill(0),
		deathsByMonster: {},
		eliteDeaths: 0,
		bossReached: 0,
		bossStalemates: 0,
		averagePlayerAtBoss: Object.fromEntries(playerStats.map((stat) => [stat, 0])),
		naturalBossCounts: {},
		bossWinsByBlessing: Object.fromEntries(blessings.map((blessing) => [blessing, 0])),
		naturalBossStalematesByBlessing: Object.fromEntries(blessings.map((blessing) => [blessing, 0])),
		bossWinMatrix: {}
	};
}

function calculateReport(env, options) {
	const report = {
		config: {
			runsPerPolicy: options.runs,
			baseSeed: options.seed,
			bossSeedOffset,
			maxCombatTurns,
			calibratedToRealPlayers: false,
			dateMode: options.date ? 'fixed' : 'consecutive',
			startDate: options.date ?? defaultStartDate,
			tierBoonProbabilities,
			policies,
			blessings,
			bossMatrixIncluded: !options.skipBoss
		},
		results: {}
	};
	for (const policy of policies) {
		const results = newPolicyReport();
		for (const boss of env.bosses) {
			results.bossWinMatrix[boss.name] = Object.fromEntries(
				blessings.map((blessing) => [blessing, { wins: 0, stalemates: 0 }])
			);
		}
		const arrivalStats = [];

		for (let day = 0; day < options.runs; day++) {
			const memo = startRun(
				env,
				policy,
				options.date ? 0 : day,
				options.seed + day * 37,
				options.date ?? defaultStartDate
			);
			if (!playRegularMonsters(env, policy, memo, results)) continue;

			results.bossReached++;
			const savedState = snapshot(env.state);
			const naturalBoss = env.state.monsterOrder[99];
			results.naturalBossCounts[naturalBoss.name] =
				(results.naturalBossCounts[naturalBoss.name] ?? 0) + 1;
			arrivalStats.push(env.state.player);
			if (options.skipBoss) continue;

			const bossSeed = options.seed + bossSeedOffset + day * 13;
			for (const boss of env.bosses) {
				for (const blessing of blessings) {
					const { won, stalled } = runBossFight(
						env,
						savedState,
						memo,
						boss,
						blessing,
						bossSeed,
						policy
					);
					if (stalled) {
						results.bossStalemates++;
						results.bossWinMatrix[boss.name][blessing].stalemates++;
						if (boss.name === naturalBoss.name) results.naturalBossStalematesByBlessing[blessing]++;
					}
					if (!won) continue;
					results.bossWinMatrix[boss.name][blessing].wins++;
					if (boss.name === naturalBoss.name) results.bossWinsByBlessing[blessing]++;
				}
			}
		}

		for (const player of arrivalStats) {
			for (const stat of playerStats) results.averagePlayerAtBoss[stat] += player[stat];
		}
		for (const stat of playerStats) {
			results.averagePlayerAtBoss[stat] = arrivalStats.length
				? Number((results.averagePlayerAtBoss[stat] / arrivalStats.length).toFixed(1))
				: null;
		}

		const rate = (count, denominator) =>
			denominator > 0 ? Number(((count / denominator) * 100).toFixed(1)) : null;
		const progressionStalemates = results.stalematesByStage.reduce(
			(total, count) => total + count,
			0
		);
		const fullRunWinsByBlessing = options.skipBoss
			? null
			: Object.fromEntries(
					blessings.map((blessing) => {
						const wins = results.bossWinsByBlessing[blessing];
						const bossStalemates = results.naturalBossStalematesByBlessing[blessing];
						const runEstimate = outcomeEstimate(
							wins,
							options.runs,
							progressionStalemates + bossStalemates
						);
						const bossEstimate = outcomeEstimate(wins, results.bossReached, bossStalemates);
						return [
							blessing,
							{
								count: wins,
								percentOfRuns: runEstimate.percent,
								percentOfBossFights: bossEstimate.percent,
								unresolvedRuns: runEstimate.unresolved,
								maxPossiblePercentOfRuns: runEstimate.maxPossiblePercent,
								confidenceInterval95OfRuns: runEstimate.confidenceInterval95,
								confidenceInterval95OfBossFights: bossEstimate.confidenceInterval95
							}
						];
					})
				);
		const bossWinMatrix = options.skipBoss
			? null
			: Object.fromEntries(
					Object.entries(results.bossWinMatrix).map(([boss, outcomes]) => [
						boss,
						Object.fromEntries(
							blessings.map((blessing) => {
								const { wins, stalemates } = outcomes[blessing];
								const estimate = outcomeEstimate(wins, results.bossReached, stalemates);
								return [
									blessing,
									{
										count: wins,
										percentOfBossFights: estimate.percent,
										unresolved: estimate.unresolved,
										maxPossiblePercentOfBossFights: estimate.maxPossiblePercent,
										confidenceInterval95: estimate.confidenceInterval95
									}
								];
							})
						)
					])
				);
		report.results[policy] = {
			runs: options.runs,
			bossReached: {
				count: results.bossReached,
				...outcomeEstimate(results.bossReached, options.runs, progressionStalemates)
			},
			bossStalemates: options.skipBoss ? null : results.bossStalemates,
			fullRunWinsByBlessing,
			deathsByStage: results.deathsByStage.map((deaths, index) => ({
				stage: index + 1,
				deaths,
				percentOfRuns: rate(deaths, options.runs),
				stalemates: results.stalematesByStage[index],
				kills: results.killsByStage[index],
				oneHitKills: results.oneHitKillsByStage[index],
				oneHitPercent: rate(results.oneHitKillsByStage[index], results.killsByStage[index])
			})),
			eliteDeaths: {
				count: results.eliteDeaths,
				percentOfRuns: rate(results.eliteDeaths, options.runs)
			},
			deathsByMonster: Object.fromEntries(
				Object.entries(results.deathsByMonster).sort((a, b) => b[1] - a[1])
			),
			averagePlayerAtBoss: results.averagePlayerAtBoss,
			naturalBossCounts: results.naturalBossCounts,
			bossWinMatrix
		};
	}
	return report;
}

function formatText(report) {
	const lines = [
		`Balance simulation: ${report.config.runsPerPolicy} runs per policy; base seed ${report.config.baseSeed}`,
		`Policies: ${report.config.policies.join(', ')}`,
		`Monster dates: ${report.config.dateMode === 'fixed' ? `fixed ${report.config.startDate} UTC` : `consecutive days from ${report.config.startDate} UTC`}`,
		'Scripted strategies, not calibrated real-player win rates. Intervals are approximate and exclude model uncertainty.',
		'Tier boons are randomly selected; the no-blessing boss scenario is hypothetical.',
		'When fights are unresolved, displayed win percentages are lower bounds and affected intervals are unavailable.'
	];
	for (const [policy, result] of Object.entries(report.results)) {
		lines.push('', `## ${policy}`);
		lines.push(
			`Boss reached: ${result.bossReached.count}/${result.runs} (${result.bossReached.unresolved > 0 ? `${result.bossReached.percent}-${result.bossReached.maxPossiblePercent}% possible; ${result.bossReached.unresolved} unresolved` : `${result.bossReached.percent}%; 95% interval ${result.bossReached.confidenceInterval95.low}-${result.bossReached.confidenceInterval95.high}%`})`
		);
		lines.push(
			result.fullRunWinsByBlessing === null
				? 'Full-run wins: not simulated'
				: `Full-run wins: ${Object.entries(result.fullRunWinsByBlessing)
						.map(
							([blessing, win]) =>
								`${blessing} ${win.count} (${win.unresolvedRuns > 0 ? `${win.percentOfRuns}-${win.maxPossiblePercentOfRuns}% possible` : `${win.percentOfRuns}%; 95% interval ${win.confidenceInterval95OfRuns.low}-${win.confidenceInterval95OfRuns.high}%`})`
						)
						.join(' | ')}`
		);
		lines.push(
			`Deaths by stage: ${result.deathsByStage
				.map((stage) => `T${stage.stage} ${stage.deaths} (${stage.percentOfRuns}%)`)
				.join(' | ')}`
		);
		lines.push(
			`Stalemates by stage: ${result.deathsByStage
				.map((stage) => `T${stage.stage} ${stage.stalemates}`)
				.join(' | ')}`
		);
		lines.push(
			`One-hit kills by stage: ${result.deathsByStage
				.map(
					(stage) =>
						`T${stage.stage} ${stage.oneHitPercent === null ? 'n/a' : `${stage.oneHitPercent}%`}`
				)
				.join(' | ')}`
		);
		lines.push(`Elite deaths: ${result.eliteDeaths.count} (${result.eliteDeaths.percentOfRuns}%)`);
		lines.push(
			`Deaths by monster: ${
				Object.entries(result.deathsByMonster)
					.map(([monster, count]) => `${monster} ${count}`)
					.join(', ') || 'none'
			}`
		);
		lines.push(
			`Average stats at boss: ${Object.entries(result.averagePlayerAtBoss)
				.map(([stat, value]) => `${stat} ${value ?? 'n/a'}`)
				.join(', ')}`
		);
		lines.push(
			`Natural boss distribution: ${
				Object.entries(result.naturalBossCounts)
					.map(([boss, count]) => `${boss} ${count}`)
					.join(', ') || 'none reached'
			}`
		);
		if (result.bossWinMatrix) {
			lines.push(`Boss matchup stalemates: ${result.bossStalemates}`);
			lines.push(
				`Boss win matrix (% of boss-reaching runs; n=${result.bossReached.count}; intervals in JSON):`
			);
			for (const [boss, wins] of Object.entries(result.bossWinMatrix)) {
				lines.push(
					`  ${boss}: ${Object.entries(wins)
						.map(
							([blessing, result]) =>
								`${blessing} ${result.percentOfBossFights === null ? 'n/a' : `${result.percentOfBossFights}${result.unresolved > 0 ? `-${result.maxPossiblePercentOfBossFights}` : ''}%`}`
						)
						.join(' | ')}`
				);
			}
		}
	}
	return lines.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const options = parseArgs(process.argv.slice(2));
	const originalLog = console.log;
	const originalRandom = Math.random;
	const originalSetTimeout = globalThis.setTimeout;

	try {
		console.log = () => {};
		globalThis.setTimeout = (callback) => {
			callback();
			return 0;
		};
		const report = calculateReport(loadGame(), options);
		console.log = originalLog;
		console.log(options.format === 'json' ? JSON.stringify(report, null, 2) : formatText(report));
	} catch (error) {
		console.log = originalLog;
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	} finally {
		Math.random = originalRandom;
		globalThis.setTimeout = originalSetTimeout;
	}
}
