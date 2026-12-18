import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'
);

export async function POST(req: Request) {
  const { tenant_id, name } = await req.json();
  if (!tenant_id) return NextResponse.json({ error: 'Missing tenant_id' }, { status: 400 });

  const rawKey = `re_live_${crypto.randomBytes(24).toString('base64url')}`;
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const prefix = rawKey.slice(0, 12);

  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      tenant_id,
      name: name || 'Default SDK Key',
      key_hash: keyHash,
      prefix,
    })
    .select('id, name, prefix, created_at, last_used_at')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ raw_key: rawKey, record: data });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const tenantId = searchParams.get('tenant_id');

  if (!id || !tenantId) {
    return NextResponse.json({ error: 'Missing id or tenant_id' }, { status: 400 });
  }

  await supabase.from('api_keys').delete().eq('id', id).eq('tenant_id', tenantId);
  return NextResponse.json({ deleted: true });
}

