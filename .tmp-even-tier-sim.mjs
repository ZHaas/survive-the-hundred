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
const source = fs
	.readFileSync('src/lib/Stores/gameStats.svelte.ts', 'utf8')
	.replace("console.log('What is order', order);", '');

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

function shop(api, policy) {
	const s = api.gameState;
	if (policy === 'attack') {
		while (api.getStatUpgradePrice('attack') <= s.inventory.gold) {
			if (!api.buyStatUpgrade('attack')) break;
		}
	} else {
		for (let n = 0; n < 12; n++) {
			const choices = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense']
				.map((key, index) => ({ key, index, cost: api.getStatUpgradePrice(key) }))
				.filter((choice) => choice.cost <= s.inventory.gold);
			if (!choices.length) break;
			const choice =
				Math.random() < 0.3
					? choices.sort((a, b) => a.cost - b.cost)[0]
					: choices[Math.floor(Math.random() * choices.length)];
			if (!api.buyStatUpgrade(choice.key)) break;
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

const runs = 500;
const results = {};

for (const policy of ['attack', 'random']) {
	for (const blessing of ['none', 'physical']) {
		const api = {};
		new Function('exports', 'require', '$state', transpile(source))(
			api,
			() => {},
			(value) => value
		);
		let wins = 0;
		let bossReached = 0;
		const tierDeaths = Array(10).fill(0);
		const tierKills = [0, 0, 0];
		const tierOneShots = [0, 0, 0];

		for (let day = 0; day < runs; day++) {
			Math.random = rng(24500000 + day * 37 + (policy === 'attack' ? 11 : 29));
			const order = generator.MonsterGenerator(new Date(Date.UTC(2020, 0, 1 + day)));
			const s = api.gameState;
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
			s.monsterStatusEffects = [];
			api.initializeMonsterOrder(order);
			api.openInitialShop();
			shop(api, policy);
			api.advanceToNextMonster();

			for (let encounter = 0; encounter < 100; encounter++) {
				let successfulHits = 0;
				while (s.monster.health > 0 && s.player.health > 0) {
					if (s.player.health <= s.player.maxHealth * 0.5 && s.inventory.healthPotions > 0)
						api.useHealthPotion();
					s.turnInProgress = false;
					const healthBefore = s.monster.health;
					api.calculateAttackMonsterDamage();
					if (s.monster.health < healthBefore) successfulHits++;
					if (!s.monsterDefeated && s.player.health > 0 && s.monster.health > 0) {
						s.turnInProgress = false;
						api.calculateAttackPlayerDamage();
					}
					if (s.runLost || s.player.health <= 0) break;
				}

				if (s.runLost || s.player.health <= 0) {
					const tier = Math.floor(s.numberOfMonstersDefeated / 10);
					if (tier >= 0 && tier < 10) tierDeaths[tier]++;
					break;
				}
				if (!s.monsterDefeated) break;

				const tierIndex = Math.floor(encounter / 10);
				if (tierIndex < 3) {
					tierKills[tierIndex]++;
					if (successfulHits === 1) tierOneShots[tierIndex]++;
				}

				if (encounter === 98 && s.numberOfMonstersDefeated === 99) {
					s.bossBlessingPending = true;
					if (blessing === 'physical') api.chooseFinalBlessing('physicalShield');
				}

				if (encounter === 99) {
					bossReached++;
					if (s.runWon) wins++;
					break;
				}

				if (encounter < 99) {
					if (s.tierUpgradePending) chooseTier(api);
					api.openShop();
					shop(api, policy);
					api.advanceToNextMonster();
				}
			}
		}

		results[`${policy}-${blessing}`] = {
			wins,
			winPct: +((wins / runs) * 100).toFixed(1),
			bossReached,
			bossReachedPct: +((bossReached / runs) * 100).toFixed(1),
			tier1OneShotPct: +((tierOneShots[0] / Math.max(1, tierKills[0])) * 100).toFixed(1),
			tier2OneShotPct: +((tierOneShots[1] / Math.max(1, tierKills[1])) * 100).toFixed(1),
			tier3OneShotPct: +((tierOneShots[2] / Math.max(1, tierKills[2])) * 100).toFixed(1),
			tierDeaths,
			tierDeathPct: tierDeaths.map((count) => +((count / runs) * 100).toFixed(1))
		};
	}
}

Math.random = oldRandom;
globalThis.setTimeout = oldTimeout;
console.log = oldLog;
console.log(
	JSON.stringify(
		{
			runsPerConfig: runs,
			assumptions:
				'even tiers 2,4,6,8 add +1 all stats; ordinary 1x; potions <=50%; blessing before boss',
			results
		},
		null,
		2
	)
);
