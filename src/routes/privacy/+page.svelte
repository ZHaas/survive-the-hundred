<script lang="ts">
	const effectiveDate = 'December 10, 2026';
</script>

<svelte:head>
	<title>Privacy Policy | Survive The Hundred</title>
	<meta
		name="description"
		content="Learn what information Survive The Hundred processes, including browser storage, Google tags, and third-party services."
	/>
	<link rel="canonical" href="https://survivethehundred.com/privacy" />
</svelte:head>

<main class="min-h-screen bg-cyan-950 px-5 py-10 text-orange-50 sm:px-8 sm:py-16">
	<article class="mx-auto max-w-3xl">
		<a
			class="text-sm text-orange-200 underline decoration-orange-200/50 underline-offset-4 hover:text-white"
			href="/"
		>
			Back to Survive The Hundred
		</a>

		<header class="mt-8 border-b border-orange-200/30 pb-6">
			<p class="text-sm font-semibold tracking-widest text-orange-300 uppercase">
				Survive The Hundred
			</p>
			<h1 class="mt-2 text-4xl text-orange-100 sm:text-5xl">Privacy Policy</h1>
			<p class="mt-3 text-sm text-orange-100/70">Effective date: {effectiveDate}</p>
		</header>

		<div class="space-y-8 py-8 leading-7 text-orange-50/90">
			<section>
				<h2 class="text-2xl text-orange-200">About this policy</h2>
				<p class="mt-2">
					This policy describes how Survive The Hundred (the “site”) handles information when you
					visit and play the browser game. You can play without an account. If optional account
					sign-in is available and you choose to use it, information associated with that account
					may be used to provide saved game stats.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Information handled by the game</h2>
				<p class="mt-2">
					When you play without signing in, gameplay happens in your browser and your run, hero
					name, and game choices are not saved to a game account or game server. The game stores
					your Fast Mode preference in your browser’s local storage under the key <code
						class="rounded bg-black/20 px-1.5 py-0.5 text-sm">fastMode</code
					>. You can remove it by clearing this site’s browser storage. Other game state is
					temporary and is lost when the page is refreshed or closed.
				</p>
				<p class="mt-3">
					If you choose an available sign-in option, we may receive an account identifier and
					profile information made available by that provider, depending on the permissions
					requested and granted. We may associate your account with saved game information such as
					wins and streaks to provide account features. You can request deletion of account data
					using the instructions in
					<a
						class="underline decoration-orange-200/50 underline-offset-4 hover:text-white"
						href="/data-deletion">Data Deletion</a
					>.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Google tags, cookies, and advertising</h2>
				<p class="mt-2">
					The site loads Google Tag Manager. It is used to manage third-party tags, and the
					information those tags collect depends on the tags currently configured. Google and other
					tag providers may receive technical information such as your IP address, browser and
					device details, pages visited, and interactions with the site. Those providers may use
					cookies or similar technologies for measurement, security, or advertising, subject to
					their own policies and settings.
				</p>
				<p class="mt-3">
					The site is configured for Google advertising services and may display ads. If ads are
					served, Google and its partners may use cookies or similar technologies to measure ads,
					limit repetition, and personalize advertising where permitted. You can review or manage
					Google’s advertising settings at
					<a
						class="underline decoration-orange-200/50 underline-offset-4 hover:text-white"
						href="https://myadcenter.google.com/"
						rel="noreferrer"
						target="_blank">Google My Ad Center</a
					>.
				</p>
				<p class="mt-3">
					You can manage or block cookies through your browser settings. Blocking them may affect
					third-party features or advertising. Browser-level controls do not necessarily stop all
					forms of measurement.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Other service providers</h2>
				<p class="mt-2">
					The site requests the Metal Mania font from Google Fonts. When your browser fetches it,
					Google may receive technical request information, such as your IP address. If you choose a
					sharing option in the game, you will be sent to the selected third-party service; that
					service’s privacy policy then applies.
				</p>
				<p class="mt-3">
					The site is hosted using Cloudflare infrastructure. The hosting provider may process
					technical request data, including IP address, request time, and browser information, to
					deliver and secure the site.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Retention and your choices</h2>
				<p class="mt-2">
					The game’s Fast Mode setting remains in your browser until you clear the site’s local
					storage. Information held by Google, other tag providers, or the hosting provider is
					handled and retained under their respective policies. You can use browser privacy settings
					and Google’s controls to manage some of this processing.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Children’s privacy</h2>
				<p class="mt-2">
					The site is a general-audience browser game and does not knowingly ask children to provide
					personal information. If you believe a child has provided personal information to the
					site, please contact the site operator so the matter can be reviewed.
				</p>
			</section>

			<section>
				<h2 class="text-2xl text-orange-200">Data deletion, changes, and contact</h2>
				<p class="mt-2">
					To request deletion of account information or associated game data, follow the
					<a
						class="underline decoration-orange-200/50 underline-offset-4 hover:text-white"
						href="/data-deletion">data deletion instructions</a
					>. For privacy questions or other inquiries, email
					<a
						class="underline decoration-orange-200/50 underline-offset-4 hover:text-white"
						href="mailto:survivethehundreddaily@gmail.com">survivethehundreddaily@gmail.com</a
					>.
				</p>
				<p class="mt-3">
					This policy may be updated when the site or its services change. The effective date above
					indicates when it was last revised.
				</p>
			</section>
		</div>

		<footer class="border-t border-orange-200/30 pt-5 text-sm text-orange-100/70">
			<a class="underline decoration-orange-200/50 underline-offset-4 hover:text-white" href="/">
				Return to the game
			</a>
		</footer>
	</article>
</main>
