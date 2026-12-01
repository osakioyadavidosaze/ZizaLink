import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import PublicProfile from "@/components/PublicProfile";
import type { BioLink, Profile } from "@/lib/types";
import { getSupabaseConfig } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { url, key } = getSupabaseConfig();
  const supabase = createClient(url, key);
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("username", username.toLowerCase()).maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  if (!profile) notFound();
  const { data: links, error: linksError } = await supabase.from("bio_links").select("*").eq("profile_id", profile.id).eq("is_active", true).order("sort_order");
  if (linksError) throw new Error(`Could not load profile links: ${linksError.message}`);
  return <PublicProfile profile={profile as Profile} links={(links || []) as BioLink[]} />;
}
