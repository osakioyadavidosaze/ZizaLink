import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const REAL_URL = "https://fawmdqplsdmctlpckgyc.supabase.co";
const REAL_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZhd21kcXBsc2RtY3RscGNrZ3ljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDc3MjIsImV4cCI6MjExMTcyMzcyMn0.k68KK5HjV9wUTbSwNjcEDXnCs1jcAtZJTCcAaey4IV8";

let client: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const url = envUrl && envUrl.includes("fawmdqplsdmctlpckgyc") ? envUrl : REAL_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    REAL_KEY;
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

export const getSupabaseClient = getSupabase;

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
