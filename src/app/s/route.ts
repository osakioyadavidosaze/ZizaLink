import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabaseKey } from "@/lib/supabase";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim();
  if (!code) return NextResponse.json({ error: "A short-link code is required." }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabaseKey();
  if (!url || !key) return NextResponse.json({ error: "Short links are not configured." }, { status: 503 });
  const supabase = createClient(url, key);
  const userAgent = request.headers.get("user-agent") || "";
  const { data: destination, error } = await supabase.rpc("increment_link_click", {
    p_short_code: code,
    p_bio_link_id: null,
    p_referrer: request.headers.get("referer"),
    p_device: userAgent.slice(0, 500),
  });
  if (error) return NextResponse.json({ error: "Could not resolve this short link." }, { status: 500 });
  if (typeof destination !== "string" || !/^https?:\/\//i.test(destination)) {
    return NextResponse.json({ error: "Short link not found." }, { status: 404 });
  }
  return NextResponse.redirect(destination, 302);
}
