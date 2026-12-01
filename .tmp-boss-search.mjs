import { execSync } from 'node:child_process';
import { load, startRun, playRange, snapshot, bossFight, POLICIES } from './.tmp-lib.mjs';

const RUNS = Number(process.env.RUNS ?? 300);
const env = load({
	monsterSource: execSync('git show HEAD:src/lib/Monsters/monsterList.ts', { encoding: 'utf8' })
});
const { s } = env;
const runsByPolicy = Object.fromEntries(POLICIES.map((p) => [p, []]));
// Regular-tier monsters come from the working copy so arrival states match the real game.
const live = load();
for (const policy of POLICIES) {
	for (let day = 0; day < RUNS; day++) {
		const memo = startRun(live, policy, day, 91000000 + day * 37 + POLICIES.indexOf(policy) * 13);
		if (!playRange(live, policy, memo, 0, 99)) continue;
		runsByPolicy[policy].push({
			snap: snapshot(live.s),
			memo,
			seed: 77000000 + day * 13 + POLICIES.indexOf(policy)
		});
	}
}
globalThis.out('reached', POLICIES.map((p) => `${p} ${runsByPolicy[p].length}`).join(' '));

function winRate(policy, boss, blessing = 'none') {
	const runs = runsByPolicy[policy];
	let wins = 0;
	for (const run of runs)
		if (bossFight(live, run.snap, run.memo, boss, blessing, run.seed, policy)) wins++;
	return (wins / Math.max(1, runs.length)) * 100;
}

const targets = { 'World Eater': 12, 'Eater Of Worlds': 4 };
const W = { attack: 1, balanced: 0.3, adaptive: 2 };
const SCALE = { attack: 1, balanced: 0.6, adaptive: 1.15 };
const result = {};
for (const boss of env.bosses) {
	const target = targets[boss.name] ?? 22;
	const baseMagic = boss.name === 'Black and White Unicorn' ? 25 : boss.magic;
	let best = null;
	for (const defense of [boss.defense, boss.defense + 5]) {
		for (const h of [0.3, 0.4, 0.5, 0.6, 0.75, 0.9, 1.1, 1.3]) {
			for (const o of [0.6, 0.8, 1, 1.25, 1.5, 1.8, 2.2, 2.7]) {
				const candidate = {
					...boss,
					defense,
					health: Math.round(boss.health * h),
					attack: Math.round(boss.attack * o),
					magic: Math.round(baseMagic * o)
				};
				const rates = Object.fromEntries(POLICIES.map((p) => [p, winRate(p, candidate)]));
				const score = POLICIES.reduce(
					(t, p) => t + W[p] * Math.abs(rates[p] - target * SCALE[p]),
					0
				);
				if (!best || score < best.score) best = { score, candidate, rates };
			}
		}
	}
	const { candidate, rates } = best;
	result[boss.name] = {
		attack: candidate.attack,
		defense: candidate.defense,
		health: candidate.health,
		magic: candidate.magic
	};
	globalThis.out(
		boss.name.padEnd(26),
		JSON.stringify(result[boss.name]),
		POLICIES.map((p) => `${p} ${rates[p].toFixed(0)}%`).join(' ')
	);
}
globalThis.out(JSON.stringify(result));
