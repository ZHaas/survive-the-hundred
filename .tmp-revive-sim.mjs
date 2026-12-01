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

const oldLog = console.log,
	oldRandom = Math.random,
	oldTimeout = globalThis.setTimeout;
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
	if (s.freeStatUpgradeCoupon) {
		if (policy === 'attack') api.buyStatUpgrade('attack');
		else {
			const keys = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense'];
			api.buyStatUpgrade(keys[Math.floor(Math.random() * keys.length)]);
		}
	}
	if (policy === 'attack') {
		while (api.getStatUpgradePrice('attack') <= s.inventory.gold)
			if (!api.buyStatUpgrade('attack')) break;
	} else {
		for (let n = 0; n < 12; n++) {
			const choices = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense']
				.map((key, index) => ({ key, index, cost: api.getStatUpgradePrice(key) }))
				.filter((x) => x.cost <= s.inventory.gold);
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
	)
		api.buyPotion();
}

const runs = 500;
const results = {};
for (const policy of ['attack', 'random'])
	for (const blessing of ['none', 'physicalShield', 'revivePotion']) {
		const api = {};
		new Function('exports', 'require', '$state', transpile(source))(
			api,
			() => {},
			(x) => x
		);
		let wins = 0,
			bossReached = 0;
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
				while (s.monster.health > 0 && s.player.health > 0) {
					if (s.player.health <= s.player.maxHealth * 0.5 && s.inventory.healthPotions > 0)
						api.useHealthPotion();
					s.turnInProgress = false;
					api.calculateAttackMonsterDamage();
					if (!s.monsterDefeated && s.player.health > 0 && s.monster.health > 0) {
						s.turnInProgress = false;
						api.calculateAttackPlayerDamage();
					}
					if (s.runLost || s.player.health <= 0) break;
				}
				if (s.runLost || s.player.health <= 0) break;
				if (!s.monsterDefeated) break;
				if (encounter === 98) {
					bossReached++;
					if (blessing === 'physicalShield') api.chooseFinalBlessing('physicalShield');
					if (blessing === 'revivePotion') api.chooseFinalBlessing('revivePotion');
				}
				if (encounter < 99) {
					if (s.tierUpgradePending) {
						const roll = Math.random();
						if (roll < 0.35) api.chooseTierUpgrade('health');
						else if (roll < 0.55) api.chooseTierUpgrade('gold');
						else if (roll < 0.75) api.chooseTierUpgrade('potions');
						else api.chooseTierUpgrade('magic');
					}
					api.openShop();
					shop(api, policy);
					api.advanceToNextMonster();
				}
			}
			if (s.runWon) wins++;
		}
		results[`${policy}-${blessing}`] = {
			wins,
			winPct: +((wins / runs) * 100).toFixed(1),
			bossReachedPct: +((bossReached / runs) * 100).toFixed(1)
		};
	}
Math.random = oldRandom;
globalThis.setTimeout = oldTimeout;
console.log = oldLog;
console.log(JSON.stringify({ runsPerConfig: runs, results }, null, 2));
