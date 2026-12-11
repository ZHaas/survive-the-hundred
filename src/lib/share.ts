import type { FinalBlessing } from '$lib/Stores/gameStats.svelte.js';

type ElementStyle = { label: string; emoji: string; square: string; grave: string; color: string };

const ELEMENT_STYLES: Record<string, ElementStyle> = {
	Fire: {
		label: 'Fire',
		emoji: '🔥',
		square: '🟥',
		grave: '/GraveImages/1-RedGrave.png',
		color: '#ef4444'
	},
	Lightning: {
		label: 'Lightning',
		emoji: '⚡',
		square: '🟨',
		grave: '/GraveImages/2-YellowGrave.png',
		color: '#facc15'
	},
	Stun: {
		label: 'Stun',
		emoji: '💫',
		square: '🟧',
		grave: '/GraveImages/3-OrangeGrave.png',
		color: '#f97316'
	},
	Poison: {
		label: 'Poison',
		emoji: '☠️',
		square: '🟩',
		grave: '/GraveImages/4-GreenGreave.png',
		color: '#22c55e'
	},
	Ice: {
		label: 'Ice',
		emoji: '🧊',
		square: '🟦',
		grave: '/GraveImages/5-BlueGrave.png',
		color: '#38bdf8'
	},
	None: {
		label: 'Critical',
		emoji: '💥',
		square: '🟪',
		grave: '/GraveImages/6-PurpleGrave.png',
		color: '#a855f7'
	},
	Rainbow: {
		label: 'Rainbow',
		emoji: '🌈',
		square: '🟪',
		grave: '/GraveImages/6-PurpleGrave.png',
		color: '#e879f9'
	}
};

const BLESSING_LABELS: Record<FinalBlessing, string> = {
	physicalShield: '🛡️ Physical Shield',
	magicShield: '✨ Magic Shield',
	statusShield: '🧿 Ability Shield',
	revivePotion: '🧪 Auto Potion'
};

export function getElementStyle(element: string | undefined): ElementStyle {
	return ELEMENT_STYLES[element ?? 'None'] ?? ELEMENT_STYLES.None;
}

function articleFor(word: string) {
	return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function describeKiller(element: string | undefined) {
	const style = getElementStyle(element);
	return `${articleFor(style.label)} ${style.emoji} monster`;
}

type ShareRun = {
	defeated: number;
	total: number;
	won: boolean;
	killerElement?: string;
	blessing: FinalBlessing | null;
	url: string;
};

export function buildShareText(run: ShareRun) {
	const date = new Date().toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const deathTier = run.won ? -1 : Math.min(9, Math.floor(run.defeated / 10));
	const tiers = Array.from({ length: 10 }, (_, tier) => {
		if (run.won || tier < deathTier) return '⬜';
		if (tier === deathTier) return getElementStyle(run.killerElement).square;
		return '⬛';
	}).join('');

	const lines = [
		`${run.won ? '👑' : '🪦'} Survive The Hundred · ${date}`,
		run.won
			? `${run.total}/${run.total} — conquered the Hundred!`
			: `${run.defeated}/${run.total} — fell to ${describeKiller(run.killerElement)}`,
		tiers
	];
	if (run.blessing) lines.push(`Blessing: ${BLESSING_LABELS[run.blessing]}`);
	lines.push('', 'Can you Survive The Hundred today?', run.url);
	return lines.join('\n');
}

export type ShareLink = { name: string; href: string; textOmitted?: boolean };

export function buildShareLinks(text: string, url: string): ShareLink[] {
	const t = encodeURIComponent(text);
	const u = encodeURIComponent(url);
	// const title = encodeURIComponent(text.split('\n').slice(0, 2).join(' '));
	return [
		{ name: 'X', href: `https://x.com/intent/post?text=${t}` },
		// Facebook ignores prefilled text, so the share text is copied for pasting instead.
		{
			name: 'Facebook',
			href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
			textOmitted: true
		},
		{ name: 'Bluesky', href: `https://bsky.app/intent/compose?text=${t}` },
		{ name: 'Threads', href: `https://www.threads.net/intent/post?text=${t}` },
		{ name: 'WhatsApp', href: `https://wa.me/?text=${t}` }
	];
}

export async function shareRun(
	text: string
): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
	try {
		if (navigator.share) {
			await navigator.share({ text });
			return 'shared';
		}
		await navigator.clipboard.writeText(text);
		return 'copied';
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
		try {
			await navigator.clipboard.writeText(text);
			return 'copied';
		} catch {
			return 'failed';
		}
	}
}
