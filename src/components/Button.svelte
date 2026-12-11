<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type ButtonVariant = 'primary' | 'outline' | 'subtle' | 'card' | 'icon' | 'unstyled';
	type ButtonSize = 'default' | 'compact' | 'small' | 'status';
	type ButtonProps = Omit<HTMLButtonAttributes, 'children' | 'class'> & {
		children: Snippet;
		class?: string;
		selected?: boolean;
		size?: ButtonSize;
		variant?: ButtonVariant;
	};

	let {
		type = 'button',
		variant = 'primary',
		size = 'default',
		selected = false,
		class: className = '',
		children,
		...attributes
	}: ButtonProps = $props();

	const variantClasses: Record<ButtonVariant, string> = {
		primary:
			'rounded-lg bg-orange-200 px-3 text-cyan-950 hover:bg-orange-300 disabled:bg-orange-200',
		outline:
			'rounded-lg border-2 border-orange-200 bg-transparent px-4 text-orange-200 hover:bg-orange-200 hover:text-cyan-950',
		subtle:
			'rounded-lg border border-orange-200/60 bg-transparent px-3 text-orange-100 hover:bg-orange-200/10',
		card: 'h-auto min-h-20 rounded border border-orange-200/40 bg-transparent p-4 text-left text-orange-100 hover:bg-orange-200/10',
		icon: 'size-12 rounded-lg border border-orange-200/60 bg-transparent p-0 text-orange-100 hover:bg-orange-200 hover:text-cyan-950',
		unstyled: 'bg-transparent p-0 text-inherit'
	};

	const cardClasses = $derived(
		selected
			? 'h-auto min-h-20 rounded border border-orange-200 bg-orange-200 p-4 text-left text-cyan-950 hover:bg-orange-100'
			: variantClasses.card
	);
	const sizeClasses: Record<ButtonSize, string> = {
		default: 'h-12',
		compact: 'h-10',
		small: 'h-9',
		status: 'h-auto min-h-12 py-1'
	};
	const heightClass = ['primary', 'outline', 'subtle'].includes(variant) ? sizeClasses[size] : '';
</script>

<button
	{type}
	{...attributes}
	class={`inline-flex shrink-0 items-center justify-center gap-2 text-center leading-tight font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-100 disabled:cursor-not-allowed disabled:opacity-50 ${heightClass} ${variant === 'card' ? cardClasses : variantClasses[variant]} ${className}`}
>
	{@render children()}
</button>
