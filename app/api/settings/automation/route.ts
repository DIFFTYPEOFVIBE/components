import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'
);

export async function PATCH(req: Request) {
  const { tenant_id, slack_webhook_url, webhook_action_url } = await req.json();
  if (!tenant_id) return NextResponse.json({ error: 'Missing tenant_id' }, { status: 400 });

  const { error } = await supabase
    .from('tenants')
    .update({
      slack_webhook_url,
      webhook_action_url,
    })
    .eq('id', tenant_id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ saved: true });
}

