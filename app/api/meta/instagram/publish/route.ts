import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { decryptMetaToken } from '@/lib/meta-token';

type MetaErrorBody = { error?: { message?: string; type?: string; code?: number; error_subcode?: number } };
type ContainerStatus = { ok: true } | { ok: false; message: string };
type PublishResult = { ok: true; mediaId: string; containerId: string } | { ok: false; message: string };

function graphUrl(path: string, params: Record<string, string>) {
  const url = new URL(`https://graph.facebook.com/${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return url;
}

async function readJson(response: Response) {
  return response.json().catch(() => null) as Promise<Record<string, unknown> | null>;
}

function metaMessage(body: Record<string, unknown> | null, fallback: string) {
  return (body?.error as MetaErrorBody['error'] | undefined)?.message ?? fallback;
}

async function resolvePublishingToken(userToken: string, instagramAccountId: string) {
  const pagesResponse = await fetch(graphUrl('me/accounts', {
    fields: 'access_token,instagram_business_account',
    limit: '50',
    access_token: userToken,
  }), { cache: 'no-store' });
  const pages = await readJson(pagesResponse);
  const page = Array.isArray(pages?.data)
    ? pages.data.find((item) => (item as { instagram_business_account?: { id?: string } }).instagram_business_account?.id === instagramAccountId)
    : null;
  const pageToken = (page as { access_token?: string } | null)?.access_token;
  return pageToken || userToken;
}

async function waitForContainer(containerId: string, accessToken: string): Promise<ContainerStatus> {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const statusResponse = await fetch(graphUrl(containerId, {
      fields: 'status_code,status',
      access_token: accessToken,
    }), { cache: 'no-store' });
    const status = await readJson(statusResponse);
    if (!statusResponse.ok) return { ok: false, message: metaMessage(status, 'Instagram could not check the media status.') };
    const statusCode = String(status?.status_code ?? '');
    if (statusCode === 'FINISHED') return { ok: true };
    if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
      return { ok: false, message: String(status?.status ?? 'Instagram rejected the media container.') };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return { ok: false, message: 'Instagram is still processing the media. Try publishing again in a moment.' };
}

async function publishWithToken(
  instagramAccountId: string,
  accessToken: string,
  mediaUrl: string,
  mediaType: string,
  caption: string,
): Promise<PublishResult> {
  const isVideo = mediaType.startsWith('video/');
  const containerParams: Record<string, string> = {
    access_token: accessToken,
    caption,
  };
  if (isVideo) {
    containerParams.media_type = 'REELS';
    containerParams.video_url = mediaUrl;
    containerParams.share_to_feed = 'true';
  } else {
    containerParams.image_url = mediaUrl;
  }

  const containerResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media`, containerParams), {
    method: 'POST',
    cache: 'no-store',
  });
  const container = await readJson(containerResponse);
  if (!containerResponse.ok || typeof container?.id !== 'string') {
    return { ok: false, message: metaMessage(container, 'Instagram could not create the media container.') };
  }

  const ready: ContainerStatus = isVideo ? await waitForContainer(container.id, accessToken) : { ok: true };
  if (!ready.ok) return ready;

  const publishResponse = await fetch(graphUrl(`${encodeURIComponent(instagramAccountId)}/media_publish`, {
    creation_id: container.id,
    access_token: accessToken,
  }), { method: 'POST', cache: 'no-store' });
  const published = await readJson(publishResponse);
  if (!publishResponse.ok || typeof published?.id !== 'string') {
    return { ok: false, message: metaMessage(published, 'Instagram could not publish the media.') };
  }

  return { ok: true, mediaId: published.id, containerId: container.id };
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return NextResponse.json({ error: 'Sign in to Scout before publishing.' }, { status: 401 });

  const body = await request.json().catch(() => null) as {
    media_url?: unknown;
    media_type?: unknown;
    caption?: unknown;
  } | null;
  const mediaUrl = typeof body?.media_url === 'string' ? body.media_url : '';
  const mediaType = typeof body?.media_type === 'string' ? body.media_type : 'image/jpeg';
  const caption = typeof body?.caption === 'string' ? body.caption : '';

  if (!mediaUrl || !/^https:\/\//i.test(mediaUrl)) {
    return NextResponse.json({ error: 'Instagram needs a publicly reachable HTTPS media URL.' }, { status: 400 });
  }
  if (!mediaType.startsWith('image/') && !mediaType.startsWith('video/')) {
    return NextResponse.json({ error: 'Only image and video posts can be published to Instagram.' }, { status: 400 });
  }

  const { data: account, error: accountError } = await supabase
    .from('social_accounts')
    .select('provider_account_id, access_token_ciphertext')
    .eq('owner_id', user.id)
    .eq('provider', 'instagram')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (accountError || !account) return NextResponse.json({ error: 'Connect Instagram first.' }, { status: 404 });

  const instagramAccountId = typeof account.provider_account_id === 'string' ? account.provider_account_id : '';
  const tokenCiphertext = typeof account.access_token_ciphertext === 'string' ? account.access_token_ciphertext : '';
  if (!instagramAccountId || !tokenCiphertext) {
    return NextResponse.json({ error: 'The connected Instagram account is missing its publishing credentials. Reconnect Instagram.' }, { status: 409 });
  }

  const userToken = decryptMetaToken(tokenCiphertext);
  const publishingToken = await resolvePublishingToken(userToken, instagramAccountId);
  let result = await publishWithToken(instagramAccountId, publishingToken, mediaUrl, mediaType, caption);

  // Instagram Login tokens may publish through graph.instagram.com instead of the Facebook Graph host.
  if (!result.ok && publishingToken === userToken) {
    const fallbackMessage = result.message;
    const alternate = async () => {
      const url = new URL(`https://graph.instagram.com/${encodeURIComponent(instagramAccountId)}/media`);
      const params: Record<string, string> = { access_token: userToken, caption };
      if (mediaType.startsWith('video/')) {
        params.media_type = 'REELS';
        params.video_url = mediaUrl;
        params.share_to_feed = 'true';
      } else params.image_url = mediaUrl;
      const containerResponse = await fetch(url, { method: 'POST', body: new URLSearchParams(params), cache: 'no-store' });
      const container = await readJson(containerResponse);
      if (!containerResponse.ok || typeof container?.id !== 'string') return { ok: false as const, message: metaMessage(container, fallbackMessage) };
      const ready = mediaType.startsWith('video/') ? await waitForContainer(container.id, userToken) : { ok: true };
      if (!ready.ok) return ready;
      const publishUrl = new URL(`https://graph.instagram.com/${encodeURIComponent(instagramAccountId)}/media_publish`);
      const publishResponse = await fetch(publishUrl, { method: 'POST', body: new URLSearchParams({ creation_id: container.id, access_token: userToken }), cache: 'no-store' });
      const published = await readJson(publishResponse);
      return publishResponse.ok && typeof published?.id === 'string'
        ? { ok: true, mediaId: published.id, containerId: container.id }
        : { ok: false as const, message: metaMessage(published, fallbackMessage) };
    };
    result = await alternate() as PublishResult;
  }

  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 502 });
  return NextResponse.json({ published: true, media_id: result.mediaId, container_id: result.containerId });
}
