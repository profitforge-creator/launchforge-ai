'use client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export class ConfigError extends Error {}

/** One browser client. RLS on every table means the publishable key can only ever reach the signed-in user's rows. */
export function supabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_APEX_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_APEX_SUPABASE_KEY;
  if (!url || !key) throw new ConfigError('Database keys are missing. Set NEXT_PUBLIC_APEX_SUPABASE_URL and NEXT_PUBLIC_APEX_SUPABASE_KEY.');
  client = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'apex-life-auth' },
  });
  return client;
}
