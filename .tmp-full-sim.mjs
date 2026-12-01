import ts from 'typescript';
import fs from 'node:fs';

const transpile = (text) =>
	ts.transpileModule(text, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;

const monsterData = {};
new Function(
	'exports',
	'require',
	transpile(fs.readFileSync('src/lib/Monsters/monsterList.ts', 'utf8'))
)(monsterData, () => {});
const generator = {};
new Function(
	'exports',
	'require',
	transpile(fs.readFileSync('src/lib/Monsters/MonsterGenerator.ts', 'utf8'))
)(generator, () => monsterData);
let source = fs.readFileSync('src/lib/Stores/gameStats.svelte.ts', 'utf8');
if (process.env.NO_TIER_BONUS) {
	const patched = source.replace('if (currentTier % 2 === 0) {', 'if (false) {');
	if (patched === source) throw new Error('Tier bonus patch did not apply');
	source = patched;
}
if (process.env.TIER_BONUS_SET) {
	const patched = source.replace(
		'if (currentTier % 2 === 0) {',
		`if ([${process.env.TIER_BONUS_SET}].includes(currentTier)) {`
	);
	if (patched === source) throw new Error('Tier set patch did not apply');
	source = patched;
}
if (process.env.TIER_BONUS_NO_ATTACK) {
	const patched = source.replace(
		'gameState.player.attack += 1;\n\t\tgameState.player.defense += 1;',
		'gameState.player.defense += 1;'
	);
	if (patched === source) throw new Error('No-attack patch did not apply');
	source = patched;
}

const oldLog = console.log;
const oldRandom = Math.random;
const oldTimeout = globalThis.setTimeout;
console.log = () => {};
globalThis.setTimeout = (callback) => {
	callback();
	return 0;
};

function rng(seed) {
	let value = seed | 0;
	return () => {
		value += 0x6d2b79f5;
		let t = value;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const STATS = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense'];

function shop(api, policy) {
	const s = api.gameState;
	if (policy === 'attack') {
		while (api.getStatUpgradePrice('attack') <= s.inventory.gold) {
			if (!api.buyStatUpgrade('attack')) break;
		}
	} else {
		// Balanced: always buy the cheapest stat, ties broken by lowest current value.
		for (let n = 0; n < 50; n++) {
			const choices = STATS.map((key) => ({
				key,
				cost: api.getStatUpgradePrice(key),
				value: s.player[key]
			}))
				.filter((choice) => choice.cost <= s.inventory.gold)
				.sort((a, b) => a.cost - b.cost || a.value - b.value);
			if (!choices.length) break;
			if (!api.buyStatUpgrade(choices[0].key)) break;
		}
	}
	if (
		s.inventory.gold >= api.getPotionPrice() + 50 &&
		s.inventory.healthPotions < s.inventory.maxPotions
	) {
		api.buyPotion();
	}
}

function chooseTier(api) {
	const roll = Math.random();
	if (roll < 0.35) api.chooseTierUpgrade('health');
	else if (roll < 0.55) api.chooseTierUpgrade('gold');
	else if (roll < 0.75) api.chooseTierUpgrade('potions');
	else api.chooseTierUpgrade('magic');
}

// Fights the current monster. Returns { won, damagingHits }.
function fight(api) {
	const s = api.gameState;
	let damagingHits = 0;
	while (s.monster.health > 0 && s.player.health > 0) {
		if (s.player.health <= s.player.maxHealth * 0.5 && s.inventory.healthPotions > 0)
			api.useHealthPotion();
		s.turnInProgress = false;
		const before = s.monster.health;
		api.calculateAttackMonsterDamage();
		if (s.monster.health < before) damagingHits++;
		if (!s.monsterDefeated && s.player.health > 0 && s.monster.health > 0) {
			s.turnInProgress = false;
			api.calculateAttackPlayerDamage();
		}
		if (s.runLost || s.player.health <= 0) break;
	}
	return { won: s.monsterDefeated && !s.runLost && s.player.health > 0, damagingHits };
}

const runs = 500;
const policies = ['attack', 'balanced'];
const blessings = ['none', 'physicalShield', 'magicShield', 'statusShield', 'revivePotion'];
const report = {};

const api = {};
new Function('exports', 'require', '$state', transpile(source))(
	api,
	() => {},
	(value) => value
);
const s = api.gameState;
const freshPlayer = structuredClone(s.player);
const freshInventory = structuredClone(s.inventory);

for (const policy of policies) {
	const deathsByTier = Array(10).fill(0);
	const deathsByEncounter = Array(100).fill(0);
	const killers = {};
	const kills = Array(10).fill(0);
	const oneHits = Array(10).fill(0);
	let bossReached = 0;
	const bossWins = Object.fromEntries(blessings.map((b) => [b, 0]));
	const bossHpLeft = Object.fromEntries(blessings.map((b) => [b, []]));
	const bossStatsAtArrival = [];
	const bossNames = {};
	const perBoss = {};

	for (let day = 0; day < runs; day++) {
		Math.random = rng(91000000 + day * 37 + (policy === 'attack' ? 11 : 29));
		const order = generator.MonsterGenerator(new Date(Date.UTC(2020, 0, 1 + day)));
		Object.assign(s.player, structuredClone(freshPlayer));
		Object.assign(s.inventory, structuredClone(freshInventory));
		s.turnInProgress = false;
		api.initializeMonsterOrder(order);
		api.openInitialShop();
		shop(api, policy);
		api.advanceToNextMonster();

		let died = false;
		for (let encounter = 0; encounter < 99; encounter++) {
			const tier = Math.floor(encounter / 10);
			const { won, damagingHits } = fight(api);
			if (!won) {
				deathsByTier[tier]++;
				deathsByEncounter[encounter]++;
				killers[s.monster.name] = (killers[s.monster.name] ?? 0) + 1;
				died = true;
				break;
			}
			kills[tier]++;
			if (damagingHits === 1) oneHits[tier]++;
			if (encounter === 98) break;
			if (s.tierUpgradePending) chooseTier(api);
			api.openShop();
			shop(api, policy);
			api.advanceToNextMonster();
		}
		if (died) continue;

		bossReached++;
		bossStatsAtArrival.push({ ...s.player, statusEffects: undefined });
		const snapshot = structuredClone(s);
		const bossSeed = 77000000 + day * 13 + (policy === 'attack' ? 3 : 5);

		for (const blessing of blessings) {
			for (const key of Object.keys(snapshot)) s[key] = structuredClone(snapshot[key]);
			Math.random = rng(bossSeed);
			if (blessing === 'none') {
				s.player.health = s.player.maxHealth;
				s.player.statusEffects = [];
				s.bossBlessingPending = false;
			} else {
				api.chooseFinalBlessing(blessing);
			}
			api.openShop();
			shop(api, policy);
			api.advanceToNextMonster();
			bossNames[s.monster.name] = (bossNames[s.monster.name] ?? 0) + (blessing === 'none' ? 1 : 0);
			const { won, damagingHits } = fight(api);
			if (blessing === 'none') {
				kills[9] += won ? 1 : 0;
				if (won && damagingHits === 1) oneHits[9]++;
				if (!won) {
					killers[`BOSS ${s.monster.name}`] = (killers[`BOSS ${s.monster.name}`] ?? 0) + 1;
				}
			}
			const pb = (perBoss[s.monster.name] ??= { faced: 0 });
			if (blessing === 'none') pb.faced++;
			if (won && s.runWon) pb[blessing] = (pb[blessing] ?? 0) + 1;
			if (won && s.runWon) bossWins[blessing]++;
			else bossHpLeft[blessing].push(Math.round((s.monster.health / s.monsterMaxHealth) * 100));
		}
	}

	const pct = (n, d = runs) => +((n / Math.max(1, d)) * 100).toFixed(1);
	const avg = (arr) =>
		arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : null;
	const topEncounters = deathsByEncounter
		.map((count, i) => ({ monsterNumber: i + 1, deaths: count }))
		.filter((e) => e.deaths)
		.sort((a, b) => b.deaths - a.deaths)
		.slice(0, 8);
	const avgStat = (k) => avg(bossStatsAtArrival.map((p) => p[k]));

	report[policy] = {
		bossReached: `${bossReached}/${runs} (${pct(bossReached)}%)`,
		deathsByTier: deathsByTier.map((d, i) => `T${i + 1}: ${d} (${pct(d)}%)`),
		deadliestMonsterNumbers: topEncounters,
		topKillers: Object.entries(killers)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 8),
		oneHitKillPctByTier: kills.map((k, i) => `T${i + 1}: ${pct(oneHits[i], k)}% of ${k}`),
		avgPlayerAtBoss: Object.fromEntries(
			['maxHealth', 'attack', 'defense', 'magicPower', 'magicDefense', 'healthRegen'].map((k) => [
				k,
				avgStat(k)
			])
		),
		bossWinsByBlessing: Object.fromEntries(
			blessings.map((b) => [
				b,
				`${bossWins[b]} wins = ${pct(bossWins[b])}% of all runs, ${pct(bossWins[b], bossReached)}% of boss fights; avg boss HP left on loss ${avg(bossHpLeft[b])}%`
			])
		),
		bossWinPctByBoss: Object.fromEntries(
			Object.entries(perBoss).map(([name, d]) => [
				name,
				`n=${d.faced} ` + blessings.map((b) => `${b}:${pct(d[b] ?? 0, d.faced)}`).join(' ')
			])
		)
	};
}

Math.random = oldRandom;
globalThis.setTimeout = oldTimeout;
console.log = oldLog;
console.log(JSON.stringify(report, null, 2));
