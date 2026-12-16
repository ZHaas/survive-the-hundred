import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = fs.readFileSync(
	new URL('../src/lib/Stores/gameStats.svelte.ts', import.meta.url),
	'utf8'
);
const compiled = ts.transpileModule(source, {
	compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
const api = {};
new Function('exports', 'require', '$state', compiled)(
	api,
	() => ({ playSoundEffect: () => {} }),
	(value) => value
);

function attackWithRolls(
	ability,
	rolls,
	shield = 0,
	abilityShield = 0,
	defense = 7,
	enrage = 0,
	magicDefense = 7
) {
	const state = api.gameState;
	state.player.health = 1000;
	state.player.maxHealth = 1000;
	state.player.defense = defense;
	state.player.magicDefense = magicDefense;
	state.player.statusEffects = [];
	state.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
	state.monster = { name: 'Test', attack: 40, defense: 0, magic: 40, health: 100, ability };
	state.monsterStatusEffects = [];
	state.monsterEnrageStacks = enrage;
	state.physicalShieldRemaining = shield;
	state.magicShieldRemaining = 0;
	state.statusShieldRemaining = abilityShield;
	state.revivePotionAvailable = false;
	state.runLost = false;
	const originalRandom = Math.random;
	Math.random = () => {
		assert.ok(rolls.length, 'unexpected random roll');
		return rolls.shift();
	};
	try {
		const message = api.calculateAttackPlayerDamage();
		assert.equal(rolls.length, 0, 'unused random rolls');
		return {
			damage: 1000 - state.player.health,
			shield: state.physicalShieldRemaining,
			abilityShield: state.statusShieldRemaining,
			damageTaken: { ...state.damageTaken },
			message
		};
	} finally {
		Math.random = originalRandom;
	}
}

test('defense bonuses increase by 5% every seven points and cap at 100%', () => {
	assert.equal(api.getDefenseProgress(6).reductionPercent, 0);
	assert.equal(api.getDefenseProgress(7).reductionPercent, 5);
	assert.equal(api.getDefenseProgress(14).reductionPercent, 10);
	assert.equal(api.getDefenseProgress(140).reductionPercent, 100);
	assert.equal(api.getDefenseProgress(140).nextThreshold, null);
});

test('physical half-damage chance increases by 2% per defense and caps at 100%', () => {
	assert.equal(api.getPhysicalHalfDamageChance(0), 0);
	assert.equal(api.getPhysicalHalfDamageChance(2), 0.04);
	assert.equal(api.getPhysicalHalfDamageChance(3), 0.06);
	assert.equal(api.getPhysicalHalfDamageChance(50), 1);
	assert.equal(api.getPhysicalHalfDamageChance(100), 1);
	assert.equal(attackWithRolls('Burn', [0.5, 0.2, 0.05], 0, 0, 2).damage, 48);
	assert.equal(attackWithRolls('Burn', [0.5, 0.2, 0.05], 0, 0, 3).damage, 24);
	const halved = attackWithRolls('Burn', [0.5, 0.2, 0.139]);
	assert.equal(halved.damage, 21);
	assert.match(halved.message, /halved/);
	assert.equal(attackWithRolls('Burn', [0.5, 0.2, 0.14]).damage, 41);
});

test('elite enrage increases damage by 20% per stack', () => {
	assert.equal(api.ENRAGE_PER_STACK, 0.2);
	assert.equal(attackWithRolls('Burn', [0.5, 0.2, 0.99], 0, 0, 0, 1).damage, 60);
	assert.equal(attackWithRolls('Burn', [0.5, 0.2, 0.99], 0, 0, 0, 3).damage, 80);
});

test('magic defense grants 2% dodge per point up to 100%', () => {
	assert.equal(api.getMagicDodgeChance(0), 0);
	assert.equal(api.getMagicDodgeChance(1), 0.02);
	assert.equal(api.getMagicDodgeChance(2), 0.04);
	assert.equal(api.getMagicDodgeChance(50), 1);
	assert.equal(api.getMagicDodgeChance(100), 1);
	assert.equal(attackWithRolls('Burn', [0.5, 0.9, 0.019], 0, 0, 0, 0, 1).damage, 0);
	assert.equal(attackWithRolls('Burn', [0.5, 0.9, 0.02], 0, 0, 0, 0, 1).damage, 49);
});

test('magic damage uses the 5% threshold without the physical roll', () => {
	const result = attackWithRolls('Blast', [0.5, 0.9, 0.99]);
	assert.equal(result.damage, 41);
	assert.deepEqual(result.damageTaken, { physical: 0, magic: 41, status: 0, other: 0 });
});

test('double-strikes roll separately and consume shields per hit', () => {
	const result = attackWithRolls('Double-Strike', [0.5, 0.9, 0.99, 0.019, 0.5], 30);
	assert.equal(result.damage, 32);
	assert.equal(result.shield, 0);
	assert.deepEqual(result.damageTaken, { physical: 32, magic: 0, status: 0, other: 0 });
	assert.match(result.message, /halved/);
});

test('damage tracking records actual damage before an automatic revival', () => {
	const state = api.gameState;
	state.player.health = 20;
	state.player.maxHealth = 100;
	state.inventory.healthPotions = 1;
	state.revivePotionAvailable = true;
	state.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
	assert.equal(api.damagePlayer(50, 'status'), true);
	assert.equal(state.damageTaken.status, 20);
	assert.equal(state.player.health, 100);
});

test('status ticks are tracked separately during a player action', () => {
	const state = api.gameState;
	state.player.health = 100;
	state.player.maxHealth = 100;
	state.player.statusEffects = [{ type: 'poison', damage: 7, turnsRemaining: 2 }];
	state.monster = { name: 'Test', attack: 1, defense: 0, magic: 1, health: 100, ability: 'Poison' };
	state.turnInProgress = false;
	state.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
	const originalRandom = Math.random;
	const originalTimeout = globalThis.setTimeout;
	try {
		Math.random = () => 0;
		globalThis.setTimeout = () => 0;
		api.calculateAttackMonsterDamage();
		assert.equal(state.player.health, 93);
		assert.deepEqual(state.damageTaken, { physical: 0, magic: 0, status: 7, other: 0 });
	} finally {
		Math.random = originalRandom;
		globalThis.setTimeout = originalTimeout;
	}
});

test('reapplying timed status effects refreshes duration and damage without stacking', () => {
	const state = api.gameState;
	const originalRandom = Math.random;
	const cases = [
		{ ability: 'Burn', type: 'burn', duration: 3, damage: 7, newDamage: 20 },
		{ ability: 'Poison', type: 'poison', duration: 3, damage: 70, newDamage: 30 },
		{ ability: 'Slice', type: 'slice', duration: 5, damage: 7, newDamage: 100 },
		{ ability: 'Stun', type: 'stun', duration: 1 },
		{ ability: 'Freeze', type: 'freeze', duration: 1 }
	];
	try {
		for (const { ability, type, duration, damage, newDamage } of cases) {
			state.player.health = 10000;
			state.player.maxHealth = 1000;
			state.player.defense = 0;
			state.player.magicDefense = 0;
			state.player.statusEffects = [
				{ type, turnsRemaining: 1, ...(damage === undefined ? {} : { damage }) }
			];
			state.monster = { name: 'Test', attack: 40, defense: 10, magic: 40, health: 100, ability };
			state.monsterStatusEffects = [];
			state.monsterEnrageStacks = 0;
			state.magicShieldRemaining = 0;
			state.statusShieldRemaining = 0;
			state.runLost = false;
			const rolls = [0.5, 0.9, 0.99];
			Math.random = () => {
				assert.ok(rolls.length, 'unexpected random roll');
				return rolls.shift();
			};
			assert.match(api.calculateAttackPlayerDamage(), /refreshed/i);
			assert.deepEqual(state.player.statusEffects, [
				{
					type,
					turnsRemaining: duration,
					...(newDamage === undefined ? {} : { damage: newDamage })
				}
			]);
			assert.equal(rolls.length, 0, 'unused random rolls');
		}
	} finally {
		Math.random = originalRandom;
	}
});

test('an ability shield prevents an existing status effect from refreshing', () => {
	const state = api.gameState;
	state.player.health = 1000;
	state.player.maxHealth = 1000;
	state.player.magicDefense = 0;
	state.player.statusEffects = [{ type: 'poison', damage: 7, turnsRemaining: 1 }];
	state.monster = {
		name: 'Test',
		attack: 40,
		defense: 0,
		magic: 40,
		health: 100,
		ability: 'Poison'
	};
	state.monsterStatusEffects = [];
	state.monsterEnrageStacks = 0;
	state.magicShieldRemaining = 0;
	state.statusShieldRemaining = 1;
	state.runLost = false;
	const originalRandom = Math.random;
	const rolls = [0.5, 0.9, 0.99];
	try {
		Math.random = () => {
			assert.ok(rolls.length, 'unexpected random roll');
			return rolls.shift();
		};
		assert.match(api.calculateAttackPlayerDamage(), /shield blocks Poison/);
		assert.deepEqual(state.player.statusEffects, [
			{ type: 'poison', damage: 7, turnsRemaining: 1 }
		]);
		assert.equal(state.statusShieldRemaining, 0);
		assert.equal(rolls.length, 0, 'unused random rolls');
	} finally {
		Math.random = originalRandom;
	}
});

test('a shield can absorb both hits without reusing the first absorption', () => {
	const result = attackWithRolls('Double-Strike', [0.5, 0.9, 0.99, 0.5, 0.5], 100);
	assert.equal(result.damage, 0);
	assert.equal(result.shield, 18);
});

test('the ability shield prevents the second double-strike', () => {
	const result = attackWithRolls('Double-Strike', [0.5, 0.9, 0.99, 0.019], 0, 1);
	assert.match(result.message, /stops the second strike/);
	assert.equal(result.damage, 21);
	assert.equal(result.abilityShield, 0);
});
