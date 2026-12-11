import type { User } from '@supabase/supabase-js';

export const authContextKey = Symbol('auth');

export interface AuthContext {
	readonly user: User | null;
}