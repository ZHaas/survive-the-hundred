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
let generatorSource = fs.readFileSync('src/lib/Monsters/MonsterGenerator.ts', 'utf8');
if (process.env.PRESSURE) {
	const patched = generatorSource.replace(
		/const tierPressure: Record<[^=]*= \{[\s\S]*?\n\t\};/,
		`const tierPressure = ${process.env.PRESSURE};`
	);
	if (patched === generatorSource) throw new Error('Pressure patch failed');
	generatorSource = patched;
}
new Function('exports', 'require', transpile(generatorSource))(generator, () => monsterData);
let source = fs.readFileSync('src/lib/Stores/gameStats.svelte.ts', 'utf8');
for (const pair of (process.env.CONSTS ?? '').split(';').filter(Boolean)) {
	const [name, value] = pair.split('=');
	const patched = source.replace(new RegExp(`const ${name} = [\\d.]+`), `const ${name} = ${value}`);
	if (patched === source) throw new Error(`Const patch failed: ${name}`);
	source = patched;
}
const bosses = monsterData.monsterTiers.find((tier) => tier.tier === 10).monsters;

const oldLog = console.log;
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

function chooseTier(api, policy) {
	const s = api.gameState;
	const stat =
		policy === 'attack' ? 'attack' : [...STATS].sort((a, b) => s.player[a] - s.player[b])[0];
	const roll = Math.random();
	const boon = roll < 0.35 ? 'health' : roll < 0.55 ? 'gold' : roll < 0.75 ? 'potions' : 'magic';
	api.chooseTierUpgrade(boon, stat);
}

function fight(api) {
	const s = api.gameState;
	let damagingHits = 0;
	while (s.monster.health > 0 && s.player.health > 0) {
		if (
			s.player.health <= s.player.maxHealth * 0.5 &&
			s.inventory.healthPotions > (s.revivePotionAvailable ? 1 : 0)
		)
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
const savedSnapshots = { attack: [], balanced: [] };

const api = {};
new Function('exports', 'require', '$state', transpile(source))(
	api,
	() => {},
	(value) => value
);
const s = api.gameState;
const freshPlayer = structuredClone(s.player);
const freshInventory = structuredClone(s.inventory);
const pct = (n, d = runs) => +((n / Math.max(1, d)) * 100).toFixed(1);

function bossFight(snapshot, boss, blessing, seed, policy) {
	for (const key of Object.keys(snapshot)) s[key] = structuredClone(snapshot[key]);
	s.monsterOrder[99] = structuredClone(boss);
	Math.random = rng(seed);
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
	const result = fight(api);
	return { ...result, won: result.won && s.runWon };
}

for (const policy of policies) {
	const deathsByTier = Array(10).fill(0);
	const kills = Array(10).fill(0);
	const oneHits = Array(10).fill(0);
	const killers = {};
	let bossReached = 0;
	const naturalWins = Object.fromEntries(blessings.map((b) => [b, 0]));
	const forced = Object.fromEntries(
		bosses.map((b) => [b.name, Object.fromEntries(blessings.map((x) => [x, 0]))])
	);
	const arrival = [];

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
				killers[s.monster.name] = (killers[s.monster.name] ?? 0) + 1;
				died = true;
				break;
			}
			kills[tier]++;
			if (damagingHits === 1) oneHits[tier]++;
			if (encounter === 98) break;
			if (s.tierUpgradePending) chooseTier(api, policy);
			api.openShop();
			shop(api, policy);
			api.advanceToNextMonster();
		}
		if (died) continue;

		bossReached++;
		arrival.push({ ...s.player });
		const snapshot = structuredClone(s);
		const naturalBoss = order[99];
		const seed = 77000000 + day * 13 + (policy === 'attack' ? 3 : 5);
		savedSnapshots[policy].push({ snapshot, seed });
		if (process.env.SAVE_SNAPSHOTS) continue;
		for (const boss of bosses) {
			for (const blessing of blessings) {
				const { won } = bossFight(snapshot, boss, blessing, seed, policy);
				if (won) forced[boss.name][blessing]++;
				if (won && boss.name === naturalBoss.name) naturalWins[blessing]++;
			}
		}
	}

	const avg = (k) =>
		+(arrival.reduce((t, p) => t + p[k], 0) / Math.max(1, arrival.length)).toFixed(1);
	const forcedAvg = (b) =>
		pct(
			bosses.reduce((t, boss) => t + forced[boss.name][b], 0),
			bossReached * bosses.length
		);
	report[policy] = {
		bossReached: `${bossReached}/${runs} (${pct(bossReached)}%)`,
		deathsByTier: deathsByTier.map((d, i) => `T${i + 1}:${pct(d)}%`).join(' '),
		oneHitPctByTier: kills.map((k, i) => `T${i + 1}:${pct(oneHits[i], k)}%`).join(' '),
		topKillers: Object.entries(killers)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 6)
			.map(([n, c]) => `${n} ${c}`)
			.join(', '),
		avgAtBoss: STATS.concat('maxHealth')
			.map((k) => `${k} ${avg(k)}`)
			.join(', '),
		overallWinPct: Object.fromEntries(
			blessings.map((b) => [
				b,
				`${pct(naturalWins[b])}% of runs, ${pct(naturalWins[b], bossReached)}% of boss fights`
			])
		),
		bossWinPctAllBossesForced: Object.fromEntries(blessings.map((b) => [b, forcedAvg(b)])),
		perBossForced: Object.fromEntries(
			bosses.map((boss) => [
				boss.name,
				blessings
					.map(
						(b) =>
							`${b.replace('Shield', '').replace('Potion', '')} ${pct(forced[boss.name][b], bossReached)}`
					)
					.join(' | ')
			])
		)
	};
}

console.log = oldLog;
if (process.env.SAVE_SNAPSHOTS)
	fs.writeFileSync('.tmp-snapshots.json', JSON.stringify(savedSnapshots));
console.log(JSON.stringify(report, null, 1));
