import ts from 'typescript';
import fs from 'node:fs';

const transpile = (text) =>
	ts.transpileModule(text, {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
	}).outputText;

const monsterData = {};
const monsterSource =
	process.argv[2] === 'search'
		? (await import('node:child_process')).execSync(
				'git show HEAD:src/lib/Monsters/monsterList.ts',
				{ encoding: 'utf8' }
			)
		: fs.readFileSync('src/lib/Monsters/monsterList.ts', 'utf8');
new Function('exports', 'require', transpile(monsterSource))(monsterData, () => {});
const bosses = monsterData.monsterTiers.find((tier) => tier.tier === 10).monsters;
const snapshots = JSON.parse(fs.readFileSync('.tmp-snapshots.json', 'utf8'));

console.log = (() => {
	const log = console.log;
	globalThis.realLog = log;
	return () => {};
})();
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

let storeSource = fs.readFileSync('src/lib/Stores/gameStats.svelte.ts', 'utf8');
if (process.env.BLESS) {
	const [phys, magic, status, revive] = process.env.BLESS.split(',');
	storeSource = storeSource
		.replace(/PHYSICAL_SHIELD_AMOUNT = \d+/, `PHYSICAL_SHIELD_AMOUNT = ${phys}`)
		.replace(/MAGIC_SHIELD_AMOUNT = \d+/, `MAGIC_SHIELD_AMOUNT = ${magic}`)
		.replace(/STATUS_SHIELD_CHARGES = \d+/, `STATUS_SHIELD_CHARGES = ${status}`)
		.replace(/REVIVE_HEALTH_RATIO = [\d.]+/, `REVIVE_HEALTH_RATIO = ${revive}`);
}
const bossH = Number(process.env.BOSS_H ?? 1);
for (const pair of (process.env.CONSTS ?? '').split(';').filter(Boolean)) {
	const [name, value] = pair.split('=');
	storeSource = storeSource.replace(
		new RegExp(`const ${name} = [\\d.]+`),
		`const ${name} = ${value}`
	);
}
const bossO = Number(process.env.BOSS_O ?? 1);
const api = {};
new Function('exports', 'require', '$state', transpile(storeSource))(
	api,
	() => {},
	(value) => value
);
const s = api.gameState;

function fight() {
	while (s.monster.health > 0 && s.player.health > 0) {
		if (
			s.player.health <= s.player.maxHealth * 0.5 &&
			s.inventory.healthPotions > (s.revivePotionAvailable ? 1 : 0)
		)
			api.useHealthPotion();
		s.turnInProgress = false;
		api.calculateAttackMonsterDamage();
		if (!s.monsterDefeated && s.player.health > 0 && s.monster.health > 0) {
			s.turnInProgress = false;
			api.calculateAttackPlayerDamage();
		}
		if (s.runLost || s.player.health <= 0) break;
	}
	return s.runWon && s.player.health > 0;
}

const STATS = ['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense'];
function shop(policy) {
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

export function winRate(policy, boss, blessing = 'none') {
	let wins = 0;
	for (const { snapshot, seed } of snapshots[policy]) {
		for (const key of Object.keys(snapshot)) s[key] = structuredClone(snapshot[key]);
		s.monsterOrder[99] = structuredClone(boss);
		Math.random = rng(seed);
		if (blessing === 'none') {
			s.player.health = s.player.maxHealth;
			s.player.statusEffects = [];
			s.bossBlessingPending = false;
		} else api.chooseFinalBlessing(blessing);
		api.openShop();
		shop(policy);
		api.advanceToNextMonster();
		if (fight()) wins++;
	}
	return (wins / snapshots[policy].length) * 100;
}

const mode = process.argv[2] ?? 'search';
if (mode === 'search') {
	const results = {};
	const targets = { 'World Eater': 15, 'Eater Of Worlds': 6 };
	for (const boss of bosses) {
		let best = null;
		const target = targets[boss.name] ?? 30;
		const low = boss.name === 'Eater Of Worlds' ? 0 : target - 10;
		const high = boss.name === 'Eater Of Worlds' ? 10 : target + 12;
		const baseMagic = boss.name === 'Black and White Unicorn' ? 25 : boss.magic;
		for (const defense of [boss.defense, boss.defense + 5, boss.defense + 10]) {
			for (const h of [0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8, 1, 1.2]) {
				for (const o of [0.8, 1, 1.25, 1.5, 1.8, 2.1, 2.5, 3, 3.5]) {
					const candidate = {
						...boss,
						defense,
						health: Math.round(boss.health * h),
						attack: Math.round(boss.attack * o),
						magic: Math.round(baseMagic * o)
					};
					const a = winRate('attack', candidate);
					const b = winRate('balanced', candidate);
					const outside = (x) => Math.max(0, low - x, x - high);
					const score =
						10 * (outside(a) + outside(b)) + Math.abs(a - target) + Math.abs(b - target);
					if (!best || score < best.score)
						best = { score: +score.toFixed(1), defense, h, o, a: +a.toFixed(1), b: +b.toFixed(1) };
				}
			}
		}
		results[boss.name] = best;
		globalThis.realLog(boss.name, JSON.stringify(best));
	}
} else {
	const blessingNames = ['none', 'physicalShield', 'magicShield', 'statusShield', 'revivePotion'];
	const totals = Object.fromEntries(blessingNames.map((b) => [b, [0, 0]]));
	for (const raw of bosses) {
		const boss = {
			...raw,
			health: Math.round(raw.health * bossH),
			attack: Math.round(raw.attack * bossO),
			magic: Math.round(raw.magic * bossO)
		};
		const row = blessingNames.map((b) => {
			const a = winRate('attack', boss, b);
			const c = winRate('balanced', boss, b);
			totals[b][0] += a / bosses.length;
			totals[b][1] += c / bosses.length;
			return `${b.slice(0, 6)} ${a.toFixed(0)}/${c.toFixed(0)}`;
		});
		globalThis.realLog(boss.name.padEnd(26), row.join(' | '));
	}
	globalThis.realLog(
		'AVERAGE'.padEnd(26),
		blessingNames
			.map((b) => `${b.slice(0, 6)} ${totals[b][0].toFixed(0)}/${totals[b][1].toFixed(0)}`)
			.join(' | ')
	);
}
