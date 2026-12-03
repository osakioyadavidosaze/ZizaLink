import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function isValidReceiptEmail(email?: string | null): email is string {
  return !!email && /^[^\s@]+@[^\s@]+\.(com|net|org|ng|io|co|app|dev|me|ai|uk|ca)$/i.test(email);
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!url || !serviceKey || !secretKey) return respond({ error: "Payment verification is not configured." }, 500);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return respond({ error: "Sign in before verifying payment." }, 401);
  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const token = authorization.slice("Bearer ".length);
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return respond({ error: "Your session is invalid or expired." }, 401);
  const { data: profile, error: profileError } = await admin.from("profiles").select("email").eq("id", user.id).single();
  if (profileError) return respond({ error: "Could not load your profile for payment verification." }, 400);
  const receiptEmail = isValidReceiptEmail(profile.email)
    ? profile.email
    : isValidReceiptEmail(user.email)
      ? user.email
      : "billing@zizalink.app";

  let input: { reference?: string; plan?: string };
  try { input = await request.json(); } catch { return respond({ error: "Invalid request body." }, 400); }
  const reference = input.reference?.trim();
  const plan = input.plan;
  const amount = plan === "monthly" ? 150000 : plan === "lifetime" ? 800000 : 0;
  if (!reference || reference.length > 100 || !amount) return respond({ error: "Invalid payment reference or plan." }, 400);

  const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secretKey}`, Accept: "application/json" },
  });
  if (!verifyResponse.ok) return respond({ error: "Paystack could not verify this transaction." }, 502);
  const verification = await verifyResponse.json();
  const transaction = verification?.data;
  if (!verification?.status || transaction?.status !== "success" || transaction?.amount !== amount || transaction?.currency !== "NGN" || transaction?.reference !== reference) {
    return respond({ error: "Payment was unsuccessful or the amount does not match this plan." }, 402);
  }
  const metadataUser = transaction?.metadata?.user_id;
  const metadataPlan = transaction?.metadata?.plan;
  if (metadataUser !== user.id) return respond({ error: "This payment belongs to a different account." }, 403);
  if (metadataPlan && metadataPlan !== plan) return respond({ error: "Payment plan does not match." }, 400);
  if (transaction?.customer?.email?.toLowerCase() !== receiptEmail.toLowerCase()) {
    return respond({ error: "The Paystack receipt email does not match your profile contact email." }, 403);
  }

  const { error } = await admin.rpc("apply_verified_link_payment", {
    p_profile_id: user.id,
    p_reference: reference,
    p_plan: plan,
    p_amount_kobo: amount,
  });
  if (error) return respond({ error: `Payment was verified, but your plan could not be updated: ${error.message}` }, 500);
  return respond({ verified: true, plan });
});
