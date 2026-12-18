import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component; middleware handles cookie writes
          }
        },
      },
    }
  );
}

/**
 * Resolves the authenticated founder's session and active tenant_id.
 * Redirects to /login if unauthenticated.
 */
export async function requireAuthenticatedTenant() {
  const supabase = await createServerSupabase();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  // RLS automatically filters tenant_members to rows owned by user.id
  const { data: membership, error: memberError } = await supabase
    .from('tenant_members')
    .select('tenant_id, role, tenants(id, name, plan_tier, stripe_account_id)')
    .limit(1)
    .single();

  if (memberError || !membership) {
    redirect('/onboarding/error?reason=no_workspace');
  }

  return {
    supabase,
    user,
    tenantId: membership.tenant_id as string,
    role: membership.role as string,
    tenant: Array.isArray(membership.tenants)
      ? membership.tenants[0]
      : membership.tenants,
  };
}
