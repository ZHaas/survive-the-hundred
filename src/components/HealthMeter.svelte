<script lang="ts">
	type Props = {
		current: number;
		maximum: number;
		color?: string;
	};

	let { current, maximum, color = '#fdba74' }: Props = $props();
	let percentage = $derived(
		maximum > 0 ? Math.max(0, Math.min(100, (current / maximum) * 100)) : 0
	);
</script>

<div class="w-full px-1">
	<div
		class="mb-1 flex items-center justify-between gap-2 text-xs font-bold text-orange-100 sm:text-sm xl:text-base"
	>
		<span>HP</span>
		<span>{current} / {maximum}</span>
	</div>
	<div
		class="h-2 overflow-hidden rounded-full bg-black/50 xl:h-3"
		role="progressbar"
		aria-label="Health"
		aria-valuemin="0"
		aria-valuemax={maximum}
		aria-valuenow={current}
	>
		<div
			class="h-full rounded-full transition-[width] duration-300"
			style={`width: ${percentage}%; background-color: ${color}`}
		></div>
	</div>
</div>
