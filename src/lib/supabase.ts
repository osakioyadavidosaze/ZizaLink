import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const FALLBACK_SUPABASE_URL = "https://supabase.co";
const FALLBACK_SUPABASE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhd21kcXBsc2RtY3RscGNrZ3ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDc3MjIsImV4cCI6MjExMTcyMzcyMn0.k68KK5HjV9wUTbSwNjcEDXnCs1jcAtZJTCcAaey4IV8";

let client: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const useFallback = !configuredUrl || configuredUrl === FALLBACK_SUPABASE_URL;
  const url = useFallback ? FALLBACK_SUPABASE_URL : configuredUrl ?? FALLBACK_SUPABASE_URL;
  const key = useFallback
    ? FALLBACK_SUPABASE_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      FALLBACK_SUPABASE_KEY;
  return { url, key };
}

export function getSupabaseKey(): string {
  return getSupabaseConfig().key;
}

export function getSupabase(): SupabaseClient {
  const { url, key } = getSupabaseConfig();
  if (!client) client = createClient(url, key);
  return client;
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");


