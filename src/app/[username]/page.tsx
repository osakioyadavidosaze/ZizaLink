import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import PublicProfile from "@/components/PublicProfile";
import type { BioLink, Profile } from "@/lib/types";
import { getSupabaseKey } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = getSupabaseKey();
  if (!url || !key) {
    return <main className="grid min-h-screen place-items-center px-5 text-center"><div className="glass card max-w-md"><h1 className="text-xl font-semibold">Profile unavailable</h1><p className="mt-2 text-sm muted">The profile service is not configured yet.</p></div></main>;
  }
  const supabase = createClient(url, key);
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("username", username.toLowerCase()).maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  if (!profile) notFound();
  const { data: links, error: linksError } = await supabase.from("bio_links").select("*").eq("profile_id", profile.id).eq("is_active", true).order("sort_order");
  if (linksError) throw new Error(`Could not load profile links: ${linksError.message}`);
  return <PublicProfile profile={profile as Profile} links={(links || []) as BioLink[]} />;
}
