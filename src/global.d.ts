export {};

declare global {
	interface Window {
		pgAds?: {
			init: () => Promise<void>;
			requestPageAd: (options: {
				el: string;
				sizes: ([number, number] | 'fluid')[];
				type: string;
			}) => Promise<EventTarget>;
			requestOutOfPageAd: (type: string) => Promise<unknown>;
		};
	}
}
