"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, BarChart3, Check, ChevronRight, Copy, ExternalLink, Eye, Link2, LoaderCircle, LogOut, Plus, QrCode, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { getSupabase, SITE_URL } from "@/lib/supabase";
import { isPro, type BioLink, type Profile } from "@/lib/types";
import ProfileQR from "@/components/ProfileQR";
import ThemeToggle from "@/components/ThemeToggle";
import UpgradeLinkProModal from "@/components/UpgradeLinkProModal";

type ShortLink = { id: string; code: string; destination_url: string; clicks: number };
type ClickRow = { created_at: string; short_link_id: string | null; bio_link_id: string | null; referrer: string | null; device: string | null };
const emptyProfile: Profile = {
  id: "", username: "", display_name: "", bio: "", avatar_url: "", phone: "", email: "",
  pro_plan: "free", pro_expires_at: null, theme: "obsidian",
};

export default function Dashboard() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [links, setLinks] = useState<BioLink[]>([]);
  const [shortLinks, setShortLinks] = useState<ShortLink[]>([]);
  const [totalViews, setTotalViews] = useState(0);
  const [clickHistory, setClickHistory] = useState<ClickRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [signedOut, setSignedOut] = useState(false);
  const [showPro, setShowPro] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [shortDestination, setShortDestination] = useState("");
  const [shortCode, setShortCode] = useState("");
  const pro = isPro(profile);
  const supabase = getSupabase();

  async function load() {
    setError("");
    if (!supabase) { setError("Add your Supabase URL and publishable key to .env.local to connect the dashboard."); setLoading(false); return; }
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setSignedOut(true); setLoading(false); return; }
    const [profileResult, linkResult, shortResult, viewResult, clickResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("bio_links").select("*").eq("profile_id", user.id).order("sort_order"),
      supabase.from("short_links").select("id,code,destination_url,clicks").eq("profile_id", user.id).order("created_at", { ascending: false }),
      supabase.from("profile_views").select("id", { count: "exact", head: true }).eq("profile_id", user.id),
      supabase.from("link_clicks").select("created_at,short_link_id,bio_link_id,referrer,device").gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString()),
    ]);
    if (profileResult.error) setError(`Could not load profile: ${profileResult.error.message}`);
    else setProfile(profileResult.data as Profile);
    if (linkResult.error) setError(`Could not load bio links: ${linkResult.error.message}`);
    else setLinks((linkResult.data || []) as BioLink[]);
    if (shortResult.error) setError(`Could not load short links: ${shortResult.error.message}`);
    else setShortLinks((shortResult.data || []) as ShortLink[]);
    setTotalViews(viewResult.count || 0);
    setClickHistory((clickResult.data || []) as ClickRow[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!supabase || !profile.id) return;
    const channel = supabase.channel(`dashboard-${profile.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "short_links", filter: `profile_id=eq.${profile.id}` }, () => { void load(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "bio_links", filter: `profile_id=eq.${profile.id}` }, () => { void load(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "profile_views", filter: `profile_id=eq.${profile.id}` }, () => { void load(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [profile.id]);

  const dailyClicks = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toDateString();
    return { day: date.toLocaleDateString(undefined, { weekday: "short" }), count: clickHistory.filter((item) => new Date(item.created_at).toDateString() === key).length };
  }), [clickHistory]);
  const maxClicks = Math.max(1, ...dailyClicks.map((item) => item.count));
  const totalClicks = shortLinks.reduce((sum, item) => sum + item.clicks, 0) + links.reduce((sum, item) => sum + item.clicks, 0);
  const topLinks = [
    ...links.map((item) => ({ id: item.id, title: item.title, clicks: item.clicks })),
    ...shortLinks.map((item) => ({ id: item.id, title: item.code, clicks: item.clicks })),
  ].sort((a, b) => b.clicks - a.clicks).slice(0, 3);
  const audienceSources = clickHistory.reduce<Record<string, number>>((result, click) => {
    let source = "Direct";
    if (click.referrer) {
      try { source = new URL(click.referrer).hostname; } catch { source = "Other"; }
    }
    result[source] = (result[source] || 0) + 1;
    return result;
  }, {});
  const audienceDevices = clickHistory.reduce<Record<string, number>>((result, click) => {
    const userAgent = click.device || "";
    const device = /mobile|android|iphone|ipad/i.test(userAgent) ? "Mobile" : userAgent ? "Desktop" : "Unknown";
    result[device] = (result[device] || 0) + 1;
    return result;
  }, {});

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setNotice(""); setError("");
    const { error: saveError } = await supabase.from("profiles").update({
      display_name: profile.display_name, bio: profile.bio, avatar_url: profile.avatar_url,
      phone: profile.phone, email: profile.email, theme: profile.theme,
    }).eq("id", profile.id);
    if (saveError) setError(`Could not save profile: ${saveError.message}`);
    else setNotice("Profile saved.");
    setBusy(false);
  }

  async function addBioLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !profile.id) return;
    const safeUrl = newUrl.startsWith("http://") || newUrl.startsWith("https://") ? newUrl : `https://${newUrl}`;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await supabase.from("bio_links").insert({
      profile_id: profile.id, title: newTitle.trim(), url: safeUrl, sort_order: links.length,
    });
    if (insertError) setError(insertError.message);
    else { setNewTitle(""); setNewUrl(""); setNotice("Link added."); await load(); }
    setBusy(false);
  }

  async function updateLink(link: BioLink, patch: Partial<BioLink>) {
    if (!supabase) return;
    const { error: updateError } = await supabase.from("bio_links").update(patch).eq("id", link.id);
    if (updateError) setError(updateError.message);
    else setLinks((items) => items.map((item) => item.id === link.id ? { ...item, ...patch } : item));
  }

  async function moveLink(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= links.length || !supabase) return;
    const reordered = [...links];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    const updates = await Promise.all(reordered.map((item, sort_order) =>
      supabase.from("bio_links").update({ sort_order }).eq("id", item.id),
    ));
    const failed = updates.find((result) => result.error);
    if (failed?.error) setError(failed.error.message);
    else setLinks(reordered.map((item, sort_order) => ({ ...item, sort_order })));
  }

  async function deleteLink(id: string) {
    if (!supabase) return;
    const { error: deleteError } = await supabase.from("bio_links").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    else { setLinks((items) => items.filter((item) => item.id !== id)); setNotice("Link removed."); }
  }

  async function createShortLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !profile.id) return;
    const destination = shortDestination.startsWith("http://") || shortDestination.startsWith("https://") ? shortDestination : `https://${shortDestination}`;
    setBusy(true); setError(""); setNotice("");
    const code = shortCode.trim() || Math.random().toString(36).slice(2, 8);
    const { error: insertError } = await supabase.from("short_links").insert({ profile_id: profile.id, code, destination_url: destination });
    if (insertError) setError(insertError.message);
    else { setShortDestination(""); setShortCode(""); setNotice("Short link created."); await load(); }
    setBusy(false);
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("Copied to clipboard."); }
    catch { setError("Could not access the clipboard. Copy the link manually."); }
  }

  async function logout() {
    if (supabase) await supabase.auth.signOut();
    setSignedOut(true);
  }

  if (loading) return <main className="grid min-h-screen place-items-center"><LoaderCircle className="animate-spin text-violet-400" size={30} /></main>;
  if (signedOut) return <main className="mx-auto grid min-h-screen max-w-lg place-items-center px-5 text-center"><div className="glass card w-full p-8"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Link2 /></span><h1 className="mt-4 text-2xl font-bold">{supabase ? "Log in to your dashboard" : "Connect your workspace"}</h1><p className="mt-2 text-sm muted">{supabase ? "Your dashboard is private to your account." : error}</p><Link className="button-primary mt-6" href={supabase ? "/login" : "/"}>{supabase ? "Go to login" : "Back home"}</Link></div></main>;

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-12 sm:px-7">
      <header className="flex items-center justify-between border-b border-white/10 py-5"><Link href="/" className="flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500"><Link2 size={20} /></span>Ziza Link</Link><div className="flex items-center gap-2"><ThemeToggle /><a className="button-secondary hidden sm:inline-flex" href={`/${profile.username}`} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View page</a><button onClick={logout} className="button-secondary !p-2.5" aria-label="Log out"><LogOut size={17} /></button></div></header>
      <div className="mb-7 mt-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-violet-300">YOUR ZIZA LINK</p><h1 className="mt-1 text-3xl font-bold">Welcome, {profile.display_name || profile.username}<span className="text-violet-400">.</span></h1><p className="mt-1 text-sm muted">Your links, your story, all in one place.</p></div>{pro ? <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-3 py-2 text-sm text-amber-200"><ShieldCheck size={16} /> Ziza Link Pro</span> : <button onClick={() => setShowPro(true)} className="button-primary"><Sparkles size={16} /> Upgrade to Pro</button>}</div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-lg border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        {[{ label: "Profile views", value: totalViews, icon: Eye }, { label: "Total link clicks", value: totalClicks, icon: BarChart3 }, { label: "Your bio links", value: links.filter((item) => item.is_active).length, icon: Link2 }].map(({ label, value, icon: Icon }) => <article key={label} className="glass card flex items-center justify-between"><div><p className="text-sm muted">{label}</p><p className="mt-2 text-3xl font-bold">{value.toLocaleString()}</p></div><span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Icon size={21} /></span></article>)}
      </section>
      <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,.7fr)]">
        <div className="space-y-6">
          <form onSubmit={saveProfile} className="glass card space-y-4">
            <div><h2 className="text-lg font-semibold">Your profile</h2><p className="mt-1 text-sm muted">Make your public page feel like you.</p></div>
            <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Display name<input className="field mt-2" value={profile.display_name || ""} maxLength={60} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} /></label><label className="text-sm">Avatar image URL<input className="field mt-2" type="url" value={profile.avatar_url || ""} onChange={(e) => setProfile({ ...profile, avatar_url: e.target.value })} placeholder="https://…" /></label><label className="text-sm sm:col-span-2">Bio<textarea className="field mt-2 min-h-20 resize-y" value={profile.bio || ""} maxLength={300} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} placeholder="A little about you…" /></label><label className="text-sm">Contact email<input className="field mt-2" type="email" value={profile.email || ""} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></label><label className="text-sm">Phone<input className="field mt-2" type="tel" value={profile.phone || ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></label></div>
            {pro && <label className="block text-sm">Profile theme<select className="field mt-2" value={profile.theme} onChange={(e) => setProfile({ ...profile, theme: e.target.value as Profile["theme"] })}><option value="obsidian">Obsidian</option><option value="gold">Gold</option><option value="emerald">Emerald</option></select></label>}
            <button disabled={busy} className="button-primary">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}Save profile</button>
          </form>

          <section className="glass card">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-semibold">Bio link builder</h2><p className="mt-1 text-sm muted">{pro ? "Unlimited links" : `${links.length} of 5 free links used`}</p></div><Link href={`/${profile.username}`} target="_blank" className="inline-flex items-center gap-1 text-sm text-violet-300">Open public page <ChevronRight size={16} /></Link></div>
            <form onSubmit={addBioLink} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]"><input className="field" placeholder="Link title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={80} required /><input className="field" placeholder="https://example.com" type="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} required /><button className="button-primary !px-4" disabled={busy || (!pro && links.length >= 5)} aria-label="Add bio link"><Plus size={19} /></button></form>
            {!pro && links.length >= 5 && <p className="mt-3 text-xs text-amber-200">Free plan includes 5 bio links. <button onClick={() => setShowPro(true)} className="underline">Upgrade for unlimited.</button></p>}
            <div className="mt-4 space-y-2">{links.map((link, index) => <div key={link.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/10 p-3"><span className="min-w-0 flex-1"><input aria-label="Link title" className="w-full bg-transparent text-sm font-medium outline-none" value={link.title} onChange={(e) => setLinks((items) => items.map((item) => item.id === link.id ? { ...item, title: e.target.value } : item))} onBlur={() => void updateLink(link, { title: links[index].title })} /><input aria-label="Link URL" className="mt-1 w-full bg-transparent text-xs muted outline-none" value={link.url} onChange={(e) => setLinks((items) => items.map((item) => item.id === link.id ? { ...item, url: e.target.value } : item))} onBlur={() => void updateLink(link, { url: links[index].url })} /><span className="mt-2 flex flex-wrap items-center gap-3"><input aria-label="Link icon or emoji" className="field !w-24 !py-1 text-xs" placeholder="Icon / emoji" value={link.icon || ""} onChange={(e) => setLinks((items) => items.map((item) => item.id === link.id ? { ...item, icon: e.target.value } : item))} onBlur={() => void updateLink(link, { icon: links[index].icon })} /><label className="flex items-center gap-1 text-xs muted"><input type="checkbox" checked={link.highlight} onChange={(e) => void updateLink(link, { highlight: e.target.checked })} /> Highlight</label><span className="text-xs muted">{link.clicks} clicks</span></span></span><button className={`rounded-lg px-2 py-1 text-xs ${link.is_active ? "text-emerald-300" : "muted"}`} onClick={() => void updateLink(link, { is_active: !link.is_active })}>{link.is_active ? "Active" : "Hidden"}</button><button className="rounded-lg p-2 muted hover:text-white" onClick={() => void moveLink(index, -1)} aria-label="Move link up" disabled={!index}><ArrowUp size={15} /></button><button className="rounded-lg p-2 muted hover:text-white" onClick={() => void moveLink(index, 1)} aria-label="Move link down" disabled={index === links.length - 1}><ArrowDown size={15} /></button><button className="rounded-lg p-2 text-red-300 hover:bg-red-500/10" onClick={() => void deleteLink(link.id)} aria-label="Delete link"><Trash2 size={15} /></button></div>)}</div>
          </section>

          <section className="glass card">
            <div><h2 className="text-lg font-semibold">Smart short links</h2><p className="mt-1 text-sm muted">{pro ? "Unlimited tracked short links" : `${shortLinks.length} of 3 free short links used`}</p></div>
            <form onSubmit={createShortLink} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><input className="field" placeholder="Custom code (optional)" value={shortCode} onChange={(e) => setShortCode(e.target.value)} pattern="[A-Za-z0-9_-]{3,40}" title="Use 3–40 letters, numbers, underscores, or hyphens" /><input className="field" type="url" placeholder="Destination URL" value={shortDestination} onChange={(e) => setShortDestination(e.target.value)} required /><button className="button-primary !px-4" disabled={busy || (!pro && shortLinks.length >= 3)} aria-label="Create short link"><Plus size={19} /></button></form>
            {!pro && shortLinks.length >= 3 && <p className="mt-3 text-xs text-amber-200">Free plan includes 3 short links. <button onClick={() => setShowPro(true)} className="underline">Upgrade for unlimited.</button></p>}
            <div className="mt-4 space-y-2">{shortLinks.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-white/10 p-3"><span className="min-w-0 flex-1"><a className="block truncate text-sm font-medium text-violet-300" href={`${SITE_URL}/s?code=${encodeURIComponent(item.code)}`} target="_blank" rel="noreferrer">{SITE_URL}/s?code={item.code}</a><span className="block truncate text-xs muted">{item.destination_url}</span></span><span className="whitespace-nowrap text-xs muted">{item.clicks} clicks</span><button className="rounded-lg p-2 muted hover:text-white" onClick={() => void copy(`${SITE_URL}/s?code=${encodeURIComponent(item.code)}`)} aria-label="Copy short link"><Copy size={16} /></button></div>)}</div>
          </section>

          <section className="glass card">
            <div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">Click activity</h2><p className="mt-1 text-sm muted">Live link activity · last 7 days</p></div><span className="inline-flex items-center gap-2 text-xs text-emerald-300"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />LIVE</span></div>
            <div className="mt-5 grid h-36 grid-cols-7 items-end gap-3">{dailyClicks.map((day) => <div key={day.day} className="flex h-full flex-col items-center justify-end gap-2"><span className="text-xs muted">{day.count}</span><div className="w-full max-w-12 rounded-t-md bg-violet-500/80" style={{ height: `${Math.max(4, day.count / maxClicks * 82)}%` }} /><span className="text-xs muted">{day.day}</span></div>)}</div>
            <div className="mt-5 border-t border-white/10 pt-4"><h3 className="text-sm font-semibold">Top-performing links</h3>{topLinks.length ? <ol className="mt-2 space-y-2">{topLinks.map((item, index) => <li key={item.id} className="flex justify-between text-sm"><span className="truncate"><span className="mr-2 text-violet-300">{index + 1}.</span>{item.title}</span><span className="ml-3 whitespace-nowrap muted">{item.clicks} clicks</span></li>)}</ol> : <p className="mt-2 text-sm muted">Your link performance will appear here.</p>}</div>
            {pro ? <div className="mt-5 border-t border-white/10 pt-4"><h3 className="text-sm font-semibold">Audience details · last 7 days</h3><div className="mt-3 grid gap-5 sm:grid-cols-2"><div><p className="text-xs muted">Referrers</p>{Object.entries(audienceSources).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([source, count]) => <p key={source} className="mt-2 flex justify-between gap-3 text-xs"><span className="truncate">{source}</span><span className="muted">{count}</span></p>)}{!clickHistory.length && <p className="mt-2 text-xs muted">No clicks recorded yet.</p>}</div><div><p className="text-xs muted">Devices</p>{Object.entries(audienceDevices).sort((a, b) => b[1] - a[1]).map(([device, count]) => <p key={device} className="mt-2 flex justify-between text-xs"><span>{device}</span><span className="muted">{count}</span></p>)}</div></div></div> : <button onClick={() => setShowPro(true)} className="mt-4 inline-flex items-center gap-2 text-xs text-violet-300"><Sparkles size={14} />Unlock detailed analytics with Pro</button>}
          </section>
        </div>
        <aside className="xl:sticky xl:top-6">
          <ProfileQR url={`${SITE_URL}/${profile.username}`} />
          <div className="mx-auto mt-5 max-w-[370px] rounded-[2rem] border border-white/15 bg-zinc-950 p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between px-1 text-xs muted"><span>LIVE PREVIEW</span><QrCode size={15} /></div>
            <div className="rounded-[1.5rem] bg-gradient-to-b from-violet-950/60 to-zinc-900 p-5 text-center">
              {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="mx-auto h-20 w-20 rounded-full object-cover" /> : <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-violet-500/20 text-2xl font-bold text-violet-200">{(profile.display_name || profile.username || "?")[0]?.toUpperCase()}</div>}
              <h3 className="mt-4 font-semibold">{profile.display_name || profile.username} {pro && <ShieldCheck className="inline text-violet-400" size={16} />}</h3><p className="text-xs muted">@{profile.username}</p>{profile.bio && <p className="mx-auto mt-3 max-w-xs text-xs leading-5 muted">{profile.bio}</p>}
              <div className="mt-5 space-y-2">{links.filter((item) => item.is_active).map((item) => <div className="link-card text-sm font-medium" key={item.id}>{item.title}<ChevronRight size={15} className="muted" /></div>)}</div>
              <Link className="mt-5 inline-flex items-center gap-1 text-xs text-violet-300" href={`/${profile.username}`} target="_blank">View public profile <ExternalLink size={13} /></Link>
            </div>
          </div>
        </aside>
      </section>
      <UpgradeLinkProModal open={showPro} onClose={() => setShowPro(false)} onUpgraded={() => { setNotice("Welcome to Ziza Link Pro!"); void load(); }} customerEmail={profile.email} />
    </main>
  );
}
