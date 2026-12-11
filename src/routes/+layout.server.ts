import type { LayoutServerLoad } from './$types.js';

export const load: LayoutServerLoad = async ({ locals: { supabase } }) => {
	const {
		data: { session }
	} = await supabase.auth.getSession();

	if (!session) return { user: null };

	const {
		data: { user },
		error
	} = await supabase.auth.getUser();

	return { user: error ? null : user };
};