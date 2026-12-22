import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || '';
const supabaseFallbackAnonKey = env.VITE_SUPABASE_FALLBACK_ANON_KEY || 'placeholder-anon-key';

export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseUrl !== "https://your-project-id.supabase.co" && 
  supabaseAnonKey && 
  !supabaseAnonKey.includes("placeholder")
);

// SOLUTION 1: Create exactly ONE single client instance globally to kill the GoTrueClient warning
const finalUrl = isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co';
const finalKey = isSupabaseConfigured ? supabaseAnonKey : supabaseFallbackAnonKey;

export const supabase = createClient(finalUrl, finalKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

let lastClerkToken: string | null = null;

/**
 * Configures the single Supabase client instance with the Clerk JWT token dynamically.
 * Updates headers for BOTH database REST queries and Storage bucket binary uploads.
 */
export function getSupabaseClient(clerkToken: string | null = null) {
  if (isSupabaseConfigured && clerkToken) {
    if (clerkToken === lastClerkToken) {
      return supabase;
    }
    
    lastClerkToken = clerkToken;
    const bearerHeader = `Bearer ${clerkToken}`;
    
    // SOLUTION 2: Inject the Clerk token into BOTH REST and Storage engine headers
    if ((supabase as any).rest) {
      (supabase as any).rest.headers = {
        ...(supabase as any).rest.headers,
        Authorization: bearerHeader,
      };
    }
    
    // Explicitly force the storage client to inherit the authenticated Clerk token
    if ((supabase as any).storage) {
      (supabase as any).storage.headers = {
        ...(supabase as any).storage.headers,
        Authorization: bearerHeader,
      };
    }
  }
  
  return supabase;
}

/**
 * Deterministically generates a valid UUID from any string.
 */
export function getUuid(str: string): string {
  if (!str) return '00000000-0000-0000-0000-000000000000';
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)) {
    return str;
  }
  const clean = str.replace(/[^a-f0-9]/ig, '');
  let hex = clean.toLowerCase();
  
  if (hex.length < 32) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const suffix = Math.abs(hash).toString(16).padEnd(8, '0');
    hex = (hex + suffix).padEnd(32, 'f');
  }
  
  hex = hex.slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}
