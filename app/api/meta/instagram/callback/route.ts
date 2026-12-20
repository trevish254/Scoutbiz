import { NextRequest, NextResponse } from 'next/server';
import { encryptMetaToken } from '@/lib/meta-token';
import { createServerSupabaseClient } from '@/lib/supabase/server';

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char] ?? char));
}

function resultPage(title: string, message: string, success: boolean) {
  const color = success ? '#138a52' : '#c62828';
  return new NextResponse(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="font-family:Arial,sans-serif;background:#f4f4f2;padding:48px;color:#141414"><main style="max-width:560px;margin:auto;background:#fff;border-radius:20px;padding:32px;box-shadow:0 12px 40px #0001"><div style="color:${color};font-weight:700;margin-bottom:12px">${success ? 'Instagram connected' : 'Instagram connection failed'}</div><h1 style="margin:0 0 12px">${escapeHtml(title)}</h1><p style="line-height:1.6">${escapeHtml(message)}</p><p>You can close this window and return to Scout.</p></main></body></html>`, {
    status: success ? 200 : 400,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const error = url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (error) return resultPage('Authorization cancelled', error, false);

  const state = url.searchParams.get('state');
  const savedState = request.cookies.get('scout_meta_oauth_state')?.value;
  if (!state || !savedState || state !== savedState) {
    return resultPage('Invalid sign-in state', 'The authorization state did not match. Start the connection again from Scout.', false);
  }

  const code = url.searchParams.get('code');
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_INSTAGRAM_REDIRECT_URI
    ?? new URL('/api/meta/instagram/callback', request.url).toString();

  if (!code) return resultPage('Missing authorization code', 'Meta did not return an authorization code.', false);
  if (!appId || !appSecret) {
    return resultPage('Server configuration required', 'Add META_APP_ID, META_APP_SECRET, and META_INSTAGRAM_REDIRECT_URI to the local or Vercel environment.', false);
  }

  const tokenUrl = new URL('https://graph.facebook.com/oauth/access_token');
  tokenUrl.search = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code,
  }).toString();

  const tokenResponse = await fetch(tokenUrl, { cache: 'no-store' });
  const tokenBody = await tokenResponse.json().catch(() => null) as { access_token?: string; error?: { message?: string } } | null;
  console.log('[instagram oauth] token exchange', { ok: tokenResponse.ok, status: tokenResponse.status, keys: tokenBody ? Object.keys(tokenBody) : [], tokenType: (tokenBody as { token_type?: string } | null)?.token_type, hasToken: Boolean(tokenBody?.access_token), tokenLength: tokenBody?.access_token?.length ?? 0 });
  if (!tokenResponse.ok || !tokenBody?.access_token) {
    return resultPage('Token exchange failed', tokenBody?.error?.message ?? 'Meta did not return an access token.', false);
  }

  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return resultPage('Sign in required', 'Sign in to Scout on this same ngrok or production domain before connecting Instagram.', false);
  }

  const profileFields = 'id,username,name,profile_picture_url';
  // Meta's Instagram Login configuration returns a Facebook Graph token.
  // Try that endpoint first; Instagram Graph rejects this token format.
  let profileResponse = await fetch(`https://graph.facebook.com/me/assigned_instagram_accounts?fields=${profileFields}&access_token=${encodeURIComponent(tokenBody.access_token)}`, { cache: 'no-store' });
  const assigned = await profileResponse.json().catch(() => null) as { data?: Array<{ id?: string; username?: string; name?: string; profile_picture_url?: string }>; error?: { message?: string } } | null;
  let profile = assigned?.data?.[0] ?? null;
  if (!profileResponse.ok || !profile) {
    profileResponse = await fetch(`https://graph.facebook.com/me?fields=${profileFields}&access_token=${encodeURIComponent(tokenBody.access_token)}`, { cache: 'no-store' });
    profile = await profileResponse.json().catch(() => null) as { id?: string; username?: string; name?: string; profile_picture_url?: string; error?: { message?: string } } | null;
  }
  if (!profileResponse.ok) {
    profileResponse = await fetch(`https://graph.instagram.com/me?fields=${profileFields}&access_token=${encodeURIComponent(tokenBody.access_token)}`, { cache: 'no-store' });
    profile = await profileResponse.json().catch(() => null) as { id?: string; username?: string; name?: string; profile_picture_url?: string; error?: { message?: string } } | null;
  }
  const tokenData = tokenBody as { user_id?: string | number; id?: string | number; data?: { user_id?: string | number; id?: string | number } };
  const providerAccountId = profile?.id
    ?? tokenData.user_id
    ?? tokenData.id
    ?? tokenData.data?.user_id
    ?? tokenData.data?.id;
  if (!profileResponse.ok) {
    return resultPage('Instagram profile unavailable', (profile as { error?: { message?: string } } | null)?.error?.message ?? `Instagram profile lookup failed (${profileResponse.status}).`, false);
  }
  if (!providerAccountId) return resultPage('Instagram profile unavailable', 'Meta returned a token but no Instagram account identifier.', false);

  const { error: saveError } = await supabase.from('social_accounts').upsert({
    owner_id: user.id,
    provider: 'instagram',
    provider_account_id: String(providerAccountId),
    username: profile?.username ?? null,
    display_name: profile?.name ?? profile?.username ?? 'Instagram account',
    profile_picture_url: profile?.profile_picture_url ?? null,
    access_token_ciphertext: encryptMetaToken(tokenBody.access_token),
    token_expires_at: typeof (tokenBody as { expires_in?: number }).expires_in === 'number'
      ? new Date(Date.now() + (tokenBody as { expires_in: number }).expires_in * 1000).toISOString()
      : null,
    scopes: String((tokenBody as { scope?: string }).scope ?? '').split(',').map((scope) => scope.trim()).filter(Boolean),
  }, { onConflict: 'owner_id,provider,provider_account_id' });

  if (saveError) return resultPage('Could not save Instagram', 'The Instagram authorization succeeded, but Scout could not save the connected account. Check that you are signed in and try again.', false);

  // Tokens are never returned in HTML, logs, query strings, or the browser.
  const redirectOrigin = process.env.META_INSTAGRAM_REDIRECT_URI
    ? new URL(process.env.META_INSTAGRAM_REDIRECT_URI).origin
    : new URL(request.url).origin;
  const response = NextResponse.redirect(new URL('/scout-ui/scout_settings/code.html?connected=instagram', redirectOrigin));
  response.cookies.delete('scout_meta_oauth_state');
  return response;
}
