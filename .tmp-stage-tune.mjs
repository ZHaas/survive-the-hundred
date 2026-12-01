import fs from 'node:fs';
import {
	load,
	startRun,
	playRange,
	snapshot,
	restore,
	applyStage,
	rng,
	POLICIES
} from './.tmp-lib.mjs';

const RUNS = Number(process.env.RUNS ?? 200);
const TARGET = Number(process.env.TARGET ?? 0.077);
const env = load({ stagePressure: {}, consts: JSON.parse(process.env.CONSTS_JSON ?? '{}') });
const { s } = env;
const seedFor = (policy, day, stage) =>
	5000000 + day * 101 + stage * 7 + POLICIES.indexOf(policy) * 1000003;

let alive = [];
for (const policy of POLICIES) {
	for (let day = 0; day < RUNS; day++) {
		const memo = startRun(env, policy, day, seedFor(policy, day, 0));
		alive.push({ policy, day, memo, snap: snapshot(s) });
	}
}

function playStage(run, stage, pressure) {
	restore(s, run.snap);
	applyStage(s, stage, pressure);
	Math.random = rng(seedFor(run.policy, run.day, stage));
	const memo = structuredClone(run.memo);
	const from = (stage - 1) * 10;
	const survived = playRange(env, run.policy, memo, from, Math.min(from + 10, 99));
	return { survived, memo };
}

function evaluate(stage, pressure) {
	const deaths = Object.fromEntries(POLICIES.map((p) => [p, [0, 0]]));
	for (const run of alive) {
		deaths[run.policy][1]++;
		if (!playStage(run, stage, pressure).survived) deaths[run.policy][0]++;
	}
	return Object.fromEntries(POLICIES.map((p) => [p, deaths[p][0] / Math.max(1, deaths[p][1])]));
}

// Adaptive is the intended playstyle; mindless spread buying is allowed to be weaker.
const WEIGHTS = { attack: 1, balanced: Number(process.env.BAL_W ?? 0.25), adaptive: 2 };
const TARGET_SCALE = {
	attack: Number(process.env.ATK_S ?? 1),
	balanced: Number(process.env.BAL_S ?? 2.5),
	adaptive: 1
};
const loss = (h, target) =>
	POLICIES.reduce((t, p) => t + WEIGHTS[p] * (h[p] - target * TARGET_SCALE[p]) ** 2, 0);
const grids = {
	health: [0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.4],
	attack: [0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.4],
	magic: [0.5, 0.7, 0.85, 1, 1.2, 1.4, 1.7, 2, 2.5],
	defense: [0.5, 0.65, 0.8, 1, 1.2, 1.4, 1.7, 2]
};
const result = {};
const report = [];

for (let stage = 1; stage <= 10; stage++) {
	let pressure = {};
	let hazards = evaluate(stage, pressure);
	if (stage >= 4) {
		const target = TARGET;
		let best = { pressure: { health: 1, attack: 1, magic: 1, defense: 1 }, h: hazards };
		best.l = loss(best.h, target);
		const factors = [0.6, 0.75, 0.85, 0.93, 1.07, 1.15, 1.3, 1.5, 1.8, 2.2];
		const moves = [
			['health'],
			['attack'],
			['magic'],
			['defense'],
			['attack', 'magic'],
			['health', 'attack', 'magic'],
			['health', 'attack']
		];
		for (let pass = 0; pass < 4; pass++) {
			let improved = false;
			for (const stats of moves) {
				for (const factor of factors) {
					const candidate = { ...best.pressure };
					for (const stat of stats)
						candidate[stat] = +Math.min(5, Math.max(0.4, candidate[stat] * factor)).toFixed(3);
					const h = evaluate(stage, candidate);
					const l = loss(h, target);
					if (l < best.l) {
						best = { pressure: candidate, h, l };
						improved = true;
					}
				}
			}
			if (!improved) break;
		}
		pressure = Object.fromEntries(Object.entries(best.pressure).filter(([, v]) => v !== 1));
		hazards = best.h;
		result[stage] = pressure;
	}
	report.push(
		`stage ${stage}: ${JSON.stringify(pressure)} hazard ${POLICIES.map((p) => `${p} ${(hazards[p] * 100).toFixed(1)}%`).join(' ')}`
	);
	globalThis.out(report.at(-1));

	const next = [];
	for (const run of alive) {
		const { survived, memo } = playStage(run, stage, pressure);
		if (survived) next.push({ ...run, memo, snap: snapshot(s) });
	}
	alive = next;
}

const reached = Object.fromEntries(
	POLICIES.map((p) => [p, alive.filter((r) => r.policy === p).length / RUNS])
);
globalThis.out('reached boss', JSON.stringify(reached));
globalThis.out('stagePressure', JSON.stringify(result));
fs.writeFileSync('.tmp-stage-pressure.json', JSON.stringify(result));
