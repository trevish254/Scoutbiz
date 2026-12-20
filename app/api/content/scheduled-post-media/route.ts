import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const BUCKET = 'scheduled-post-media';
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

function safeFileName(name: string) {
  const extension = name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  return `upload.${extension}`;
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: 'Sign in to Scout before uploading post media.' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Choose an image or video first.' }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: 'That media format is not supported.' }, { status: 400 });
  }

  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: 'Media must be 50 MB or smaller.' }, { status: 400 });
  }

  const path = `${user.id}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });

  if (uploadError) {
    console.error('Scheduled post media upload failed', uploadError);
    return NextResponse.json({ error: 'Media upload failed. Please try again.' }, { status: 500 });
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return NextResponse.json({
    url: data.publicUrl,
    path,
    name: file.name,
    type: file.type,
    size: file.size,
  });
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ error: 'Sign in to Scout before deleting post media.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null) as { path?: unknown } | null;
  const path = typeof body?.path === 'string' ? body.path : '';

  if (!path || !path.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: 'That media file does not belong to this account.' }, { status: 403 });
  }

  const { error: deleteError } = await supabase.storage.from(BUCKET).remove([path]);
  if (deleteError) {
    console.error('Scheduled post media deletion failed', deleteError);
    return NextResponse.json({ error: 'Media deletion failed. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, path });
}
