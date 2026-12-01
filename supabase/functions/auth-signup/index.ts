import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "Auth service is not configured." }, 500);
  let input: { email?: string; username?: string; password?: string; display_name?: string };
  try { input = await request.json(); } catch { return respond({ error: "Invalid request body." }, 400); }
  const email = input.email?.trim().toLowerCase();
  const username = input.username?.trim().toLowerCase();
  if (!email || !username || !/^[a-z0-9_]{3,30}$/.test(username) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond({ error: "Enter a valid email address and a username with 3–30 letters, numbers, or underscores." }, 400);
  }
  if (!input.password || input.password.length < 8 || input.password.length > 128) {
    return respond({ error: "Password must be between 8 and 128 characters." }, 400);
  }
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { username, display_name: (input.display_name || username).slice(0, 60) },
  });
  if (error) return respond({ error: error.message }, error.status || 400);
  if (!data.user) return respond({ error: "Account creation did not return a user." }, 500);
  return respond({ id: data.user.id, username });
});
