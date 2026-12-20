import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';

const META_AUTH_URL = 'https://www.facebook.com/dialog/oauth';

export async function GET(request: NextRequest) {
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_INSTAGRAM_CONFIG_ID;
  const redirectUri = process.env.META_INSTAGRAM_REDIRECT_URI
    ?? new URL('/api/meta/instagram/callback', request.url).toString();

  if (!appId || !configId) {
    return NextResponse.json(
      { error: 'Meta is not configured. Add META_APP_ID and META_INSTAGRAM_CONFIG_ID.' },
      { status: 500 },
    );
  }

  const state = randomBytes(24).toString('hex');
  const loginUrl = new URL(META_AUTH_URL);
  loginUrl.search = new URLSearchParams({
    client_id: appId,
    config_id: configId,
    display: 'popup',
    override_default_response_type: 'true',
    redirect_uri: redirectUri,
    response_type: 'code',
    state,
    prompt: 'login',
  }).toString();

  const response = NextResponse.redirect(loginUrl);
  response.cookies.set('scout_meta_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 600,
    path: '/',
  });

  return response;
}
