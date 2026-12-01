import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabaseKey } from "@/lib/supabase";

const escapeVCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

export async function GET(_request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabaseKey();
  if (!url || !key) return NextResponse.json({ error: "Profile service is not configured." }, { status: 503 });
  const supabase = createClient(url, key);
  const { data: profile, error } = await supabase.from("profiles").select("username,display_name,email,phone").eq("username", username.toLowerCase()).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load profile." }, { status: 500 });
  if (!profile) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  const name = escapeVCard(profile.display_name || profile.username);
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${name}`, `N:${name};;;;`];
  if (profile.email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(profile.email)}`);
  if (profile.phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(profile.phone)}`);
  lines.push(`URL:${process.env.NEXT_PUBLIC_SITE_URL || "https://zizalink.vercel.app"}/${encodeURIComponent(profile.username)}`, "END:VCARD");
  return new NextResponse(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${profile.username}.vcf"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
