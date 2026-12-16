# Svelte library

Everything you need to build a Svelte library, powered by [`sv`](https://npmjs.com/package/sv).

Read more about creating a library [in the docs](https://svelte.dev/docs/kit/packaging).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```bash
# create a new project in the current directory
npx sv create

# create a new project in my-app
npx sv create my-app
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```bash
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

Everything inside `src/lib` is part of your library, everything inside `src/routes` can be used as a showcase or preview app.

## Building

To build your library:

```bash
npm run package
```

To create a production version of your showcase app:

```bash
npm run build
```

You can preview the production build with `npm run preview`.

## Balance simulation

Run the deterministic 500-seed balance simulation against the current combat and monster-generation code:

```bash
pnpm run simulate:balance
```

The simulation compares attack-only, defense-only, magic-only, balanced, and adaptive stat builds. These are scripted strategies, not real-player win rates: no player behavior data is used. The focused builds spend their stat upgrades and tier points on their named stat. The bots buy a potion when they have none usable, or when health is at or below 50% and they have fewer than two usable potions. They use potions at 50% health, reserve one for an automatic-potion blessing, and choose tier boons randomly (35% Vitality, 20% Midas Touch, 20% Potion Satchel, 25% Arcane Attunement). The no-blessing boss result is hypothetical. Fights still unresolved after 1,000 turns are reported separately as stalemates, not deaths or wins. Monster turns now match the game's turn flow, so results are not directly comparable to reports from before this correction.

The reported 95% Wilson intervals are approximate sampling intervals for the simulated scenarios, assuming the sampled dates and seeds are representative and outcomes are independent. They do not measure uncertainty about actual player behavior or guarantee real-world win rates. Policies use the same starting date and random seed for each run, although their choices can consume random values differently. Zero-sample rates are shown as `n/a`, and skipped boss results as `not simulated`. When fights hit the turn limit, win rates are shown as bounds and affected confidence intervals are withheld.

The report includes progression deaths and stalemates, one-hit kills, boss reach and wins for each final blessing, and win rates against every boss. Use `--runs` or `--seed` to change the run count or seed, and `--format json` to produce machine-readable output:

```bash
pnpm run simulate:balance -- --runs 500 --seed 91000000 --format json > balance-report.json
```

Use `--skip-boss` for a faster run that only measures progression to the final boss. The simulation runs locally and makes no network requests.

Run the simulator and combat regression tests with:

```bash
node --test scripts/balance-sim.test.mjs scripts/defense.test.mjs
```

By default, each simulated run uses a consecutive UTC monster date starting at 2020-01-01. Use `--date YYYY-MM-DD` to test many combat seeds against one specific day's monster order:

```bash
pnpm run simulate:balance -- --runs 500 --date 2026-12-13
```

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## Publishing

Go into the `package.json` and give your package the desired name through the `"name"` option. Also consider adding a `"license"` field and point it to a `LICENSE` file which you can create from a template (one popular option is the [MIT license](https://opensource.org/license/mit/)).

To publish your library to [npm](https://www.npmjs.com):

```bash
npm publish
```
