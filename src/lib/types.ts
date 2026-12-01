export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  phone: string | null;
  email: string | null;
  pro_plan: "free" | "monthly" | "lifetime";
  pro_expires_at: string | null;
  theme: "obsidian" | "gold" | "emerald";
};

export type BioLink = {
  id: string;
  profile_id: string;
  title: string;
  url: string;
  icon: string | null;
  highlight: boolean;
  is_active: boolean;
  sort_order: number;
  clicks: number;
};

export function isPro(profile: Pick<Profile, "pro_plan" | "pro_expires_at">): boolean {
  return profile.pro_plan === "lifetime" ||
    (profile.pro_plan === "monthly" &&
      !!profile.pro_expires_at &&
      new Date(profile.pro_expires_at).getTime() > Date.now());
}
