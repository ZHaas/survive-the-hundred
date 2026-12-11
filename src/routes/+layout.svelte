<script lang="ts">
	import { onMount, setContext } from 'svelte';
	import '../app.css';
	import type { User } from '@supabase/supabase-js';
	import type { LayoutProps } from './$types.js';
	import { authContextKey, type AuthContext } from '$lib/auth-context.js';
	import { supabase } from '$lib/supabaseClient.js';

	let { children, data }: LayoutProps = $props();
	let clientUser = $state<User | null>(null);
	let clientAuthLoaded = $state(false);

	const auth: AuthContext = {
		get user() {
			return clientAuthLoaded ? clientUser : data.user;
		}
	};

	setContext(authContextKey, auth);

	onMount(() => {
		const {
			data: { subscription }
		} = supabase.auth.onAuthStateChange((_event, session) => {
			clientUser = session?.user ?? null;
			clientAuthLoaded = true;
		});

		return () => subscription.unsubscribe();
	});
</script>

{@render children()}
