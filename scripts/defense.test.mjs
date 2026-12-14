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

function attackWithRolls(ability, rolls, shield = 0, abilityShield = 0, defense = 7) {
	const state = api.gameState;
	state.player.health = 1000;
	state.player.maxHealth = 1000;
	state.player.defense = defense;
	state.player.magicDefense = 7;
	state.player.statusEffects = [];
	state.damageTaken = { physical: 0, magic: 0, status: 0, other: 0 };
	state.monster = { name: 'Test', attack: 40, defense: 0, magic: 40, health: 100, ability };
	state.monsterStatusEffects = [];
	state.monsterEnrageStacks = 0;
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
