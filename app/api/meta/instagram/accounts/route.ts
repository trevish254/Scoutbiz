import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return NextResponse.json({ error: 'Sign in to Scout first.' }, { status: 401 });

  const { data, error } = await supabase
    .from('social_accounts')
    .select('id, provider, provider_account_id, username, display_name, profile_picture_url, token_expires_at, scopes, created_at, updated_at')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: 'Unable to load connected accounts.' }, { status: 500 });
  return NextResponse.json({ accounts: data ?? [] });
}
