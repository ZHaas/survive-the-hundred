<script lang="ts">
	import { buildShareLinks, shareRun, type ShareLink } from '$lib/share.js';

	let { text, url, label }: { text: string; url: string; label: string } = $props();

	let status = $state('');
	let links = $derived(buildShareLinks(text, url));

	async function handleShare() {
		const result = await shareRun(text);
		status =
			result === 'copied'
				? 'Copied to clipboard!'
				: result === 'failed'
					? 'Could not share. Try again.'
					: '';
	}

	async function handleLinkClick(link: ShareLink) {
		if (!link.textOmitted) return;
		try {
			await navigator.clipboard.writeText(text);
			status = `Your results are copied. Paste them into your ${link.name} post.`;
		} catch {
			status = '';
		}
	}
</script>

<button
	type="button"
	class="mt-6 w-full rounded-lg border-2 border-orange-200 bg-orange-200 px-5 py-3 text-xl font-bold text-cyan-950 transition hover:bg-orange-100"
	onclick={handleShare}
>
	{label}
</button>
<div class="mt-3 flex flex-wrap justify-center gap-2">
	{#each links as link (link.name)}
		<a
			href={link.href}
			target="_blank"
			rel="noopener noreferrer"
			class="rounded border border-orange-200/60 px-3 py-1 text-sm text-orange-100 transition hover:bg-orange-200 hover:text-cyan-950"
			onclick={() => handleLinkClick(link)}
		>
			{link.name}
		</a>
	{/each}
</div>
{#if status}
	<p class="mt-2 text-center text-sm text-orange-100/80" role="status">{status}</p>
{/if}
