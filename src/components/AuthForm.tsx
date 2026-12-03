"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, Link2, LoaderCircle } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import EcosystemFooter from "@/components/EcosystemFooter";
import { getSupabase } from "@/lib/supabase";
import { ZIZAAPP_URL, ZIZAVAULT_URL } from "@/lib/zizaapp";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const signup = mode === "signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const supabase = getSupabase();
    if (!supabase) {
      setError("Connect Supabase first: add the project URL and publishable key to your environment.");
      return;
    }
    const normalized = identity.trim().toLowerCase();
    const isEmail = normalized.includes("@");
    const username = isEmail
      ? normalized.split("@")[0].replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "").slice(0, 30)
      : normalized;
    if (!/^[a-z0-9_]{3,30}$/.test(username)) {
      setError("Choose a username with 3–30 letters, numbers, or underscores.");
      return;
    }
    const email = isEmail ? normalized : `${username}@login.ziza.invalid`;
    setBusy(true);
    try {
      if (signup) {
        const display_name = displayName.trim() || username;
        const { data, error: signupError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name, username } },
        });
        if (signupError) throw signupError;
        if (!data.user) throw new Error("Supabase did not return a user for this signup.");
        if (!data.session) {
          throw new Error("Your account was created, but email confirmation is enabled. Disable Confirm email in Supabase Auth to continue, especially for username-only accounts.");
        }
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: data.user.id,
          username,
          display_name,
          email: isEmail ? email : null,
        }, { onConflict: "id" });
        if (profileError) throw profileError;
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-5">
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500"><Link2 size={20} /></span>Ziza Link</Link>
        <ThemeToggle />
      </header>
      <section className="my-auto grid flex-1 items-center gap-12 py-14 md:grid-cols-2">
        <div className="hidden md:block"><div className="mb-5 text-sm font-medium text-violet-300">PART OF THE ZIZA ECOSYSTEM</div><h1 className="max-w-lg text-5xl font-bold leading-tight">Your whole world, <span className="gradient-text">one link away.</span></h1><p className="mt-5 max-w-md leading-7 muted">One identity for your links, your community, and your digital life.</p><div className="mt-7 flex gap-3 text-sm"><a className="button-secondary" href={ZIZAAPP_URL} target="_blank" rel="noreferrer">Explore ZizaApp</a><a className="button-secondary" href={ZIZAVAULT_URL} target="_blank" rel="noreferrer">Explore Ziza Vault</a></div></div>
        <div className="glass card mx-auto w-full max-w-md p-7 sm:p-9">
          <Link className="mb-7 inline-flex items-center gap-2 text-sm muted hover:text-white" href="/"><ArrowLeft size={16} /> Back home</Link>
          <h2 className="text-3xl font-bold">{signup ? "Create your account" : "Welcome back"}</h2>
          <p className="mt-2 text-sm muted">{signup ? "Claim your corner of the internet." : "Log in to manage your Ziza Link."}</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            {signup && <label className="block text-sm">Display name<input className="field mt-2" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Jamie Rivera" maxLength={60} /></label>}
            <label className="block text-sm">{signup ? "Username or email" : "Username or email"}<input className="field mt-2" value={identity} onChange={(e) => setIdentity(e.target.value)} placeholder={signup ? "jamie or you@example.com" : "jamie or you@example.com"} autoComplete="username" required /></label>
            <label className="block text-sm">Password<input className="field mt-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={signup ? "new-password" : "current-password"} minLength={8} required /></label>
            {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
            <button disabled={busy} className="button-primary w-full disabled:opacity-60">{busy ? <LoaderCircle className="animate-spin" size={17} /> : null}{signup ? "Create account" : "Log in"}{!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="mt-6 text-center text-sm muted">{signup ? "Already have an account?" : "New to Ziza Link?"} <Link className="font-medium text-violet-300 hover:text-violet-200" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create account"}</Link></p>
        </div>
      </section>
      <EcosystemFooter />
    </main>
  );
}
