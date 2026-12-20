import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { decryptMetaToken } from '@/lib/meta-token';

type MediaBody = { data?: unknown[]; paging?: { next?: string } };

async function collectMedia(response: Response, body: MediaBody | null) {
  const items = [...(body?.data ?? [])];
  let next = body?.paging?.next;
  while (next && items.length < 500) {
    const nextResponse = await fetch(next, { cache: 'no-store' });
    const nextBody = await nextResponse.json().catch(() => null) as MediaBody | null;
    if (!nextResponse.ok || !nextBody?.data?.length) break;
    items.push(...nextBody.data);
    next = nextBody.paging?.next;
  }
  return items;
}

export async function GET(request: NextRequest) {
  const loadAllMedia = new URL(request.url).searchParams.get('scope') === 'all';
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to Scout first.' }, { status: 401 });

  const { data: account, error } = await supabase
    .from('social_accounts')
    .select('provider_account_id, username, display_name, profile_picture_url, access_token_ciphertext')
    .eq('owner_id', user.id)
    .eq('provider', 'instagram')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !account) return NextResponse.json({ error: 'Connect Instagram first.' }, { status: 404 });

  const token = decryptMetaToken(account.access_token_ciphertext);
  const graphUrl = (path: string, params: Record<string, string>) => {
    const url = new URL(`https://graph.facebook.com/${path}`);
    Object.entries({ ...params, access_token: token }).forEach(([key, value]) => url.searchParams.set(key, value));
    return url;
  };
  const assignedResponse = await fetch(graphUrl('me/assigned_instagram_accounts', { fields: 'id,username,name,profile_picture_url', limit: '10' }), { cache: 'no-store' });
  const assignedBody = await assignedResponse.json().catch(() => null) as { data?: Array<{ id?: string }> } | null;
  const instagramAccountId = assignedBody?.data?.find((item) => item.id)?.id ?? account.provider_account_id;
  console.log('[instagram account resolution]', { assignedStatus: assignedResponse.status, assignedCount: assignedBody?.data?.length ?? 0, usingStoredId: instagramAccountId === account.provider_account_id });
  const fields = 'id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url';
  const response = await fetch(graphUrl(encodeURIComponent(instagramAccountId), { fields }), { cache: 'no-store' });
  const profile = await response.json().catch(() => null) as Record<string, unknown> | null;
  console.log('[instagram profile lookup]', { status: response.status, message: (profile?.error as { message?: string } | undefined)?.message ?? null });
  if (!response.ok) {
    // Keep the page usable when Meta temporarily restricts a profile field.
    // The connected account record is still authoritative for identity.
    let fallbackMediaResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media`, { fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count', limit: '12' }), { cache: 'no-store' });
    let fallbackMedia = await fallbackMediaResponse.json().catch(() => null) as MediaBody | null;
    if (!fallbackMediaResponse.ok) {
      fallbackMediaResponse = await fetch(`https://graph.instagram.com/${encodeURIComponent(instagramAccountId)}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count&limit=12&access_token=${encodeURIComponent(token)}`, { cache: 'no-store' });
      fallbackMedia = await fallbackMediaResponse.json().catch(() => null) as MediaBody | null;
    }
    if (!fallbackMedia?.data?.length) {
      fallbackMediaResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media`, { fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp', limit: '12' }), { cache: 'no-store' });
      fallbackMedia = await fallbackMediaResponse.json().catch(() => null) as MediaBody | null;
    }
    const firstFallbackItems = fallbackMediaResponse.ok ? fallbackMedia?.data ?? [] : [];
    const allFallbackItems = loadAllMedia && fallbackMediaResponse.ok ? await collectMedia(fallbackMediaResponse, fallbackMedia) : firstFallbackItems;
    console.log('[instagram fallback media]', { profileStatus: response.status, mediaStatus: fallbackMediaResponse.status, mediaCount: allFallbackItems.length });
    const fallbackItems = allFallbackItems.slice(0, 12);
    const fallbackTopItems = [...allFallbackItems].sort((a, b) => {
      const left = Number((a as { like_count?: number }).like_count ?? 0) + Number((a as { comments_count?: number }).comments_count ?? 0);
      const right = Number((b as { like_count?: number }).like_count ?? 0) + Number((b as { comments_count?: number }).comments_count ?? 0);
      return right - left;
    }).slice(0, 3);
    return NextResponse.json({
      profile: {
        id: account.provider_account_id,
        username: account.username,
        name: account.display_name,
        biography: '',
        followers_count: null,
        follows_count: null,
        media_count: null,
        profile_picture_url: account.profile_picture_url,
      },
      media: fallbackItems,
      top_media: fallbackTopItems,
      all_media: loadAllMedia ? allFallbackItems : [],
      warning: (profile?.error as { message?: string } | undefined)?.message ?? 'Some Instagram profile fields are temporarily unavailable.',
    });
  }
  let mediaResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media`, { fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count', limit: '12' }), { cache: 'no-store' });
  let mediaBody = await mediaResponse.json().catch(() => null) as MediaBody | null;
  if (!mediaResponse.ok) {
    mediaResponse = await fetch(`https://graph.instagram.com/${encodeURIComponent(instagramAccountId)}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count&limit=12&access_token=${encodeURIComponent(token)}`, { cache: 'no-store' });
    mediaBody = await mediaResponse.json().catch(() => null) as MediaBody | null;
  }
  if (!mediaBody?.data?.length) {
    mediaResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media`, { fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp', limit: '12' }), { cache: 'no-store' });
    mediaBody = await mediaResponse.json().catch(() => null) as MediaBody | null;
  }
  const firstMediaItems = mediaResponse.ok ? mediaBody?.data ?? [] : [];
  const allMediaItems = loadAllMedia && mediaResponse.ok ? await collectMedia(mediaResponse, mediaBody) : firstMediaItems;
  console.log('[instagram profile data]', { profileStatus: response.status, mediaStatus: mediaResponse.status, mediaCount: allMediaItems.length, accountId: account.provider_account_id });
  const mediaItems = firstMediaItems.slice(0, 12);
  const topMediaItems = [...allMediaItems].sort((a, b) => {
    const left = Number((a as { like_count?: number }).like_count ?? 0) + Number((a as { comments_count?: number }).comments_count ?? 0);
    const right = Number((b as { like_count?: number }).like_count ?? 0) + Number((b as { comments_count?: number }).comments_count ?? 0);
    return right - left;
  }).slice(0, 3);

  return NextResponse.json({
    profile: {
      id: profile?.id ?? account.provider_account_id,
      username: profile?.username ?? account.username,
      name: profile?.name ?? account.display_name,
      biography: profile?.biography ?? '',
      followers_count: profile?.followers_count ?? null,
      follows_count: profile?.follows_count ?? null,
      media_count: profile?.media_count ?? null,
      profile_picture_url: profile?.profile_picture_url ?? account.profile_picture_url,
    },
    media: mediaItems,
    top_media: topMediaItems,
    all_media: loadAllMedia ? allMediaItems : [],
  });
}
