import { NextRequest, NextResponse } from 'next/server';

function resultPage(title: string, message: string, success: boolean) {
  const color = success ? '#138a52' : '#c62828';
  return new NextResponse(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body style="font-family:Arial,sans-serif;background:#f4f4f2;padding:48px;color:#141414"><main style="max-width:560px;margin:auto;background:#fff;border-radius:20px;padding:32px;box-shadow:0 12px 40px #0001"><div style="color:${color};font-weight:700;margin-bottom:12px">${success ? 'Instagram connected' : 'Instagram connection failed'}</div><h1 style="margin:0 0 12px">${title}</h1><p style="line-height:1.6">${message}</p><p>You can close this window and return to Scout.</p></main></body></html>`, {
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
  if (!tokenResponse.ok || !tokenBody?.access_token) {
    return resultPage('Token exchange failed', tokenBody?.error?.message ?? 'Meta did not return an access token.', false);
  }

  // Tokens are deliberately not returned in HTML, logs, query strings, or the browser.
  // Persistence will be added with the Scout workspace/account database model.
  const response = resultPage('Instagram is connected', 'Meta accepted the authorization and Scout successfully exchanged the code for an access token. The token is intentionally not exposed in this browser response.', true);
  response.cookies.delete('scout_meta_oauth_state');
  return response;
}
