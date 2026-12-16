<script lang="ts">
	import {
		getDefenseProgress,
		getMagicDodgeChance,
		getPhysicalHalfDamageChance
	} from '$lib/Stores/gameStats.svelte.js';

	type Props = { value: number; magic?: boolean };
	let { value, magic = false }: Props = $props();
	let progress = $derived(getDefenseProgress(value));
	let dodgePercent = $derived(Math.min(100, Math.round(getMagicDodgeChance(value) * 100)));
	let halfDamagePercent = $derived(Math.round(getPhysicalHalfDamageChance(value) * 100));
</script>

<div class="min-w-0 font-sans text-xs leading-tight text-orange-100/75">
	<p>{progress.reductionPercent}% {magic ? 'magic' : 'physical'} reduction bonus</p>
	{#if progress.nextThreshold !== null}
		<p class="mt-1">
			Next bonus in {progress.nextThreshold - value}
			{progress.nextThreshold - value === 1 ? 'point' : 'points'} (at {progress.nextThreshold})
		</p>
		<progress
			class="defense-progress mt-1 block h-1 w-full"
			value={progress.pointsIntoThreshold}
			max={progress.thresholdSize}
			aria-label={`${magic ? 'Magic' : 'Physical'} defense progress to next reduction bonus`}
			aria-valuetext={`${value} defense, ${progress.nextThreshold - value} points until ${progress.nextThreshold}`}
		></progress>
	{:else}
		<p class="mt-1">Maximum reduction bonus</p>
	{/if}
	{#if magic}
		<p class="mt-1">{dodgePercent}% magic dodge</p>
	{:else}
		<p class="mt-1">{halfDamagePercent}% chance to halve physical damage taken</p>
	{/if}
</div>

<style>
	.defense-progress {
		accent-color: #fed7aa;
	}
</style>
