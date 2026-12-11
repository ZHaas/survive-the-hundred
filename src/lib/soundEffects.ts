export type SoundEffect =
	| 'playerAttack'
	| 'monsterAttack'
	| 'miss'
	| 'blocked'
	| 'statusTick'
	| 'burn'
	| 'poison'
	| 'slice'
	| 'stun'
	| 'freeze'
	| 'halveNextAttack'
	| 'speedNextAttack'
	| 'potion'
	| 'purchase'
	| 'upgrade';

type SoundSample = {
	file: string;
	volume: number;
	playbackRate?: number;
	delay?: number;
};

const soundSamples: Record<SoundEffect, SoundSample[]> = {
	playerAttack: [
		{ file: 'player-attack.ogg', volume: 0.92 },
		{ file: 'player-attack-2.ogg', volume: 0.86, playbackRate: 1.04 },
		{ file: 'player-hit-soft.ogg', volume: 0.92, playbackRate: 1.08 },
		{ file: 'player-hit-punch.ogg', volume: 0.9, playbackRate: 0.96 },
		{ file: 'player-hit-metal.ogg', volume: 0.86, playbackRate: 1.02 }
	],
	monsterAttack: [
		{ file: 'monster-hit.ogg', volume: 0.94, playbackRate: 0.92 },
		{ file: 'monster-hit-2.ogg', volume: 0.88 },
		{ file: 'monster-hit-3.ogg', volume: 0.92, playbackRate: 0.96 }
	],
	miss: [
		{ file: 'player-miss.ogg', volume: 0.82, playbackRate: 1.08 },
		{ file: 'miss-2.ogg', volume: 0.72, playbackRate: 1.1 }
	],
	blocked: [
		{ file: 'shield-block.ogg', volume: 0.9 },
		{ file: 'shield-block-2.ogg', volume: 0.84 },
		{ file: 'shield-block-3.ogg', volume: 0.88, playbackRate: 0.96 }
	],
	statusTick: [
		{ file: 'status-tick.ogg', volume: 0.68 },
		{ file: 'status-tick-2.ogg', volume: 0.64 },
		{ file: 'status-tick-3.ogg', volume: 0.67, playbackRate: 1.04 }
	],
	burn: [
		{ file: 'burn.ogg', volume: 0.74, playbackRate: 1.05 },
		{ file: 'burn-2.ogg', volume: 0.7 }
	],
	poison: [
		{ file: 'poison.ogg', volume: 0.78, playbackRate: 0.94 },
		{ file: 'poison-2.ogg', volume: 0.74, playbackRate: 0.98 }
	],
	slice: [
		{ file: 'slice.ogg', volume: 0.86, playbackRate: 1.06 },
		{ file: 'player-attack-2.ogg', volume: 0.82, playbackRate: 0.96 }
	],
	stun: [
		{ file: 'stun.ogg', volume: 0.88 },
		{ file: 'stun-2.ogg', volume: 0.84 }
	],
	freeze: [
		{ file: 'freeze.ogg', volume: 0.78, playbackRate: 0.9 },
		{ file: 'freeze-2.ogg', volume: 0.76, playbackRate: 0.94 }
	],
	halveNextAttack: [
		{ file: 'weakened.ogg', volume: 0.72 },
		{ file: 'status-tick-2.ogg', volume: 0.68, playbackRate: 0.92 }
	],
	speedNextAttack: [
		{ file: 'speed.ogg', volume: 0.72, playbackRate: 1.08 },
		{ file: 'speed-2.ogg', volume: 0.72, playbackRate: 1.03 }
	],
	potion: [
		{ file: 'potion.ogg', volume: 0.78 },
		{ file: 'potion-2.ogg', volume: 0.76, playbackRate: 0.96 }
	],
	purchase: [
		{ file: 'purchase.ogg', volume: 0.82 },
		{ file: 'purchase-2.ogg', volume: 0.78, playbackRate: 1.04 }
	],
	upgrade: [
		{ file: 'upgrade.ogg', volume: 0.84 },
		{ file: 'upgrade-2.ogg', volume: 0.82 }
	]
};

const SOUND_EFFECTS_GAIN = 1.45;
const audioBuffers = new Map<string, Promise<AudioBuffer>>();
let audioContext: AudioContext | undefined;
let soundEffectsOutput: GainNode | undefined;
let soundEffectsCompressor: DynamicsCompressorNode | undefined;
let soundEffectsMuted = false;
const previousSampleIndex = new Map<SoundEffect, number>();

export function setSoundEffectsMuted(muted: boolean) {
	soundEffectsMuted = muted;
	if (!audioContext || !soundEffectsOutput) return;

	soundEffectsOutput.gain.setTargetAtTime(
		muted ? 0 : SOUND_EFFECTS_GAIN,
		audioContext.currentTime,
		0.015
	);
}

export function areSoundEffectsMuted() {
	return soundEffectsMuted;
}

function getSoundEffectsOutput(context: AudioContext) {
	if (soundEffectsOutput && soundEffectsCompressor) return soundEffectsOutput;

	soundEffectsOutput = context.createGain();
	soundEffectsOutput.gain.value = soundEffectsMuted ? 0 : SOUND_EFFECTS_GAIN;
	soundEffectsCompressor = context.createDynamicsCompressor();
	soundEffectsCompressor.threshold.value = -8;
	soundEffectsCompressor.knee.value = 10;
	soundEffectsCompressor.ratio.value = 3;
	soundEffectsCompressor.attack.value = 0.004;
	soundEffectsCompressor.release.value = 0.16;
	soundEffectsOutput.connect(soundEffectsCompressor);
	soundEffectsCompressor.connect(context.destination);

	return soundEffectsOutput;
}

function loadSample(context: AudioContext, file: string) {
	const cached = audioBuffers.get(file);
	if (cached) return cached;

	const request = fetch(`/SoundEffects/${file}`)
		.then((response) => {
			if (!response.ok) throw new Error(`Could not load sound: ${file}`);
			return response.arrayBuffer();
		})
		.then((data) => context.decodeAudioData(data));
	audioBuffers.set(file, request);
	void request.catch(() => audioBuffers.delete(file));
	return request;
}

function chooseSoundSample(effect: SoundEffect) {
	const samples = soundSamples[effect];
	if (samples.length === 1) return samples[0];

	const previousIndex = previousSampleIndex.get(effect);
	let index = Math.floor(Math.random() * samples.length);
	if (index === previousIndex)
		index = (index + 1 + Math.floor(Math.random() * (samples.length - 1))) % samples.length;
	previousSampleIndex.set(effect, index);
	return samples[index];
}

export function playSoundEffect(effect: SoundEffect) {
	if (soundEffectsMuted || typeof window === 'undefined' || !window.AudioContext) return;

	try {
		audioContext ??= new window.AudioContext();
		const context = audioContext;
		if (context.state === 'suspended') void context.resume().catch(() => {});
		const output = getSoundEffectsOutput(context);

		const sample = chooseSoundSample(effect);
		void loadSample(context, sample.file)
			.then((buffer) => {
				if (soundEffectsMuted) return;
				const source = context.createBufferSource();
				const gain = context.createGain();
				source.buffer = buffer;
				source.playbackRate.value = sample.playbackRate ?? 1;
				gain.gain.value = sample.volume;
				source.connect(gain);
				gain.connect(output);
				source.start(context.currentTime + (sample.delay ?? 0));
			})
			.catch(() => {});
	} catch {
		// Audio is optional; unsupported or blocked sound should not interrupt gameplay.
	}
}
