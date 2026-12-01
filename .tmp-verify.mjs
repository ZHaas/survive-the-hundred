import fs from 'node:fs';
import { load, startRun, playRange, snapshot, bossFight, POLICIES } from './.tmp-lib.mjs';

const RUNS = Number(process.env.RUNS ?? 500);
const stagePressure = process.env.STAGES ? JSON.parse(process.env.STAGES) : undefined;
const env = load({ stagePressure, consts: JSON.parse(process.env.CONSTS_JSON ?? '{}') });
const { s, bosses } = env;
const blessings = ['none', 'physicalShield', 'magicShield', 'statusShield', 'revivePotion'];
const skipBoss = !!process.env.SKIP_BOSS;
const pct = (n, d) => ((n / Math.max(1, d)) * 100).toFixed(1);
const snapshots = {};

for (const policy of POLICIES) {
	const stats = {
		deaths: Array(10).fill(0),
		kills: Array(10).fill(0),
		oneHits: Array(10).fill(0),
		killers: {}
	};
	const natural = Object.fromEntries(blessings.map((b) => [b, 0]));
	const forced = Object.fromEntries(
		bosses.map((b) => [b.name, Object.fromEntries(blessings.map((x) => [x, 0]))])
	);
	const arrivals = [];
	snapshots[policy] = [];
	for (let day = 0; day < RUNS; day++) {
		const memo = startRun(env, policy, day, 91000000 + day * 37 + POLICIES.indexOf(policy) * 13);
		if (!playRange(env, policy, memo, 0, 99, stats)) continue;
		const snap = snapshot(s);
		const seed = 77000000 + day * 13 + POLICIES.indexOf(policy);
		arrivals.push({ ...s.player });
		snapshots[policy].push({ snap, memo, seed });
		if (skipBoss) continue;
		const naturalBoss = s.monsterOrder[99].name;
		for (const boss of bosses) {
			for (const blessing of blessings) {
				const won = bossFight(env, snap, memo, boss, blessing, seed, policy);
				if (won) forced[boss.name][blessing]++;
				if (won && boss.name === naturalBoss) natural[blessing]++;
			}
		}
	}
	const reached = arrivals.length;
	const avg = (k) => (arrivals.reduce((t, p) => t + p[k], 0) / Math.max(1, reached)).toFixed(1);
	globalThis.out(`===== ${policy}`);
	globalThis.out(`reach ${reached}/${RUNS} (${pct(reached, RUNS)}%)`);
	globalThis.out(
		`deaths ${stats.deaths.map((d, i) => `T${i + 1}:${pct(d, RUNS)}%`).join(' ')} | elite kills ${pct(stats.eliteDeaths ?? 0, RUNS)}% of runs`
	);
	globalThis.out(
		`onehit ${stats.kills.map((k, i) => `T${i + 1}:${pct(stats.oneHits[i], k)}%`).join(' ')}`
	);
	globalThis.out(
		`killers ${Object.entries(stats.killers)
			.sort((a, b) => b[1] - a[1])
			.slice(0, 6)
			.map(([n, c]) => `${n} ${c}`)
			.join(', ')}`
	);
	globalThis.out(
		`atBoss ${['attack', 'defense', 'healthRegen', 'magicPower', 'magicDefense', 'maxHealth'].map((k) => `${k} ${avg(k)}`).join(', ')}`
	);
	if (skipBoss) continue;
	globalThis.out(
		`natural boss win% of boss fights: ${blessings.map((b) => `${b} ${pct(natural[b], reached)}`).join(' | ')}`
	);
	for (const boss of bosses) {
		globalThis.out(
			`   ${boss.name.padEnd(26)} ${blessings.map((b) => `${b.slice(0, 6)} ${pct(forced[boss.name][b], reached)}`).join(' | ')}`
		);
	}
}
if (process.env.SAVE_SNAPSHOTS) fs.writeFileSync('.tmp-snapshots2.json', JSON.stringify(snapshots));
