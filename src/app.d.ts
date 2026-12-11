// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { createServerClient } from '@supabase/ssr';

type ServerSupabaseClient = ReturnType<typeof createServerClient>;

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			supabase: ServerSupabaseClient;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
