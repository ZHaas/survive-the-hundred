import { load, startRun, playRange, snapshot, bossFight, POLICIES } from './.tmp-lib.mjs';

const RUNS = Number(process.env.RUNS ?? 300);
const env = load();
const runs = Object.fromEntries(POLICIES.map((p) => [p, []]));
for (const policy of POLICIES) {
	for (let day = 0; day < RUNS; day++) {
		const memo = startRun(env, policy, day, 91000000 + day * 37 + POLICIES.indexOf(policy) * 13);
		if (!playRange(env, policy, memo, 0, 99)) continue;
		runs[policy].push({
			snap: snapshot(env.s),
			memo,
			seed: 77000000 + day * 13 + POLICIES.indexOf(policy)
		});
	}
}

const candidates = JSON.parse(process.argv[2]);
for (const [label, overrides] of Object.entries(candidates)) {
	const base = env.bosses.find((b) => b.name === overrides.name);
	const boss = { ...base, ...overrides };
	const rates = POLICIES.map((policy) => {
		let wins = 0;
		for (const run of runs[policy])
			if (bossFight(env, run.snap, run.memo, boss, 'none', run.seed, policy)) wins++;
		return `${policy} ${((wins / Math.max(1, runs[policy].length)) * 100).toFixed(0)}%`;
	});
	globalThis.out(
		label.padEnd(22),
		JSON.stringify({ ...overrides, name: undefined }),
		rates.join(' ')
	);
}
