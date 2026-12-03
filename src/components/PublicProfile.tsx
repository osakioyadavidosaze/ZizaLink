"use client";

import { ArrowUpRight, BadgeCheck, ContactRound, MessageCircle, QrCode } from "lucide-react";
import { useEffect, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { getSupabase, SITE_URL } from "@/lib/supabase";
import { isPro, type BioLink, type Profile } from "@/lib/types";
import { ZIZAAPP_URL } from "@/lib/zizaapp";
import ProfileQR from "@/components/ProfileQR";
import ThemeToggle from "@/components/ThemeToggle";

export default function PublicProfile({ profile, links }: { profile: Profile; links: BioLink[] }) {
  const [logging, setLogging] = useState<string | null>(null);
  const activeLinks = links.filter((link) => link.is_active);
  const verified = isPro(profile);
  const accent = profile.theme === "gold" && verified ? "#fbbf24" : profile.theme === "emerald" && verified ? "#34d399" : "#a78bfa";
  const zizaAppUrl = new URL(ZIZAAPP_URL);
  zizaAppUrl.searchParams.set("handle", profile.username);

  useEffect(() => {
    const supabase = getSupabase();
    if (supabase) {
      void supabase.from("profile_views").insert({ profile_id: profile.id, referrer: document.referrer || null, user_agent: navigator.userAgent })
        .then(({ error }) => { if (error) console.error("Could not record profile view", error.message); });
    }
  }, [profile.id]);

  async function visitLink(link: BioLink, event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setLogging(link.id);
    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase.rpc("increment_link_click", {
        p_short_code: null,
        p_bio_link_id: link.id,
        p_referrer: window.location.href,
        p_device: navigator.userAgent,
      });
      if (error) console.error("Could not record bio link click", error.message);
    }
    window.location.assign(link.url);
  }

  return (
    <main className="mx-auto min-h-screen max-w-xl px-5 py-10 sm:py-14" style={{ "--profile-accent": accent } as CSSProperties & { "--profile-accent": string }}>
      <div className="mb-4 flex justify-end"><ThemeToggle /></div>
      <section className="glass rounded-[2rem] p-6 sm:p-9">
        <div className="text-center">
          {profile.avatar_url ? <img src={profile.avatar_url} alt={`${profile.display_name || profile.username}'s profile`} className="mx-auto h-24 w-24 rounded-full border-2 border-violet-400/40 object-cover shadow-lg shadow-violet-950/30" /> : <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-3xl font-bold">{(profile.display_name || profile.username)[0]?.toUpperCase()}</div>}
          <h1 className="mt-5 text-2xl font-bold">{profile.display_name || profile.username} {verified && <BadgeCheck aria-label="Ziza Link Pro verified" className="inline" style={{ color: "var(--profile-accent)" }} size={21} />}</h1>
          <p className="mt-1 text-sm muted">@{profile.username}</p>
          {profile.bio && <p className="mx-auto mt-4 max-w-md whitespace-pre-wrap text-sm leading-6 muted">{profile.bio}</p>}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <a className="button-secondary !py-2.5 text-sm" href={`/${encodeURIComponent(profile.username)}/contact`}><ContactRound size={16} /> Save contact</a>
            <a className="button-secondary !py-2.5 text-sm" href={zizaAppUrl.toString()} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Chat on ZizaApp</a>
          </div>
        </div>
        <div className="mt-7 space-y-3">
          {activeLinks.map((link) => <a key={link.id} href={link.url} onClick={(event) => void visitLink(link, event)} className={`link-card ${link.highlight ? "border-[var(--profile-accent)] bg-violet-500/10" : ""} ${logging === link.id ? "opacity-60" : ""}`}><span className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-white/5" style={{ color: "var(--profile-accent)" }}>{link.icon || <ArrowUpRight size={17} />}</span><span className="font-medium">{link.title}</span></span><ArrowUpRight size={17} className="muted" /></a>)}
          {!activeLinks.length && <p className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm muted">Links coming soon.</p>}
        </div>
        {(profile.email || profile.phone) && <div className="mt-7 rounded-xl border border-white/10 bg-white/[.03] p-4 text-center text-sm muted">{profile.email && <a className="block hover:text-violet-300" href={`mailto:${profile.email}`}>{profile.email}</a>}{profile.phone && <a className="mt-1 block hover:text-violet-300" href={`tel:${profile.phone}`}>{profile.phone}</a>}</div>}
      </section>
      <details className="mt-4"><summary className="button-secondary mx-auto w-fit list-none"><QrCode size={16} /> Share QR code</summary><div className="mt-3"><ProfileQR url={`${SITE_URL}/${profile.username}`} /></div></details>
      <footer className="mt-8 text-center text-xs muted">Made with <a className="text-violet-300 hover:text-violet-200" href="/">Ziza Link</a> · Part of the Ziza Ecosystem</footer>
    </main>
  );
}
