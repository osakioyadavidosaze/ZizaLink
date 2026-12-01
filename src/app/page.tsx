import Link from "next/link";
import { ArrowRight, BarChart3, ContactRound, Link2, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import EcosystemFooter from "@/components/EcosystemFooter";

const features = [
  { icon: Link2, title: "One home for every link", text: "Build a profile that brings your work, socials, and storefront together." },
  { icon: QrCode, title: "Share online or off", text: "Generate a crisp QR code and let people find your page anywhere." },
  { icon: BarChart3, title: "Know what connects", text: "See link activity, referrers, and daily trends in one simple dashboard." },
  { icon: ContactRound, title: "Make the introduction", text: "A one-tap contact card makes keeping in touch effortless." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl px-5 pb-12">
      <nav className="flex items-center justify-between py-6">
        <Link href="/" className="flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-500"><Link2 size={20} /></span>Ziza Link</Link>
        <div className="flex items-center gap-3"><ThemeToggle /><Link className="hidden sm:inline-flex button-secondary" href="/login">Log in</Link><Link className="button-primary !py-2.5" href="/signup">Get started <ArrowRight size={16} /></Link></div>
      </nav>
      <section className="grid min-h-[620px] items-center gap-12 py-16 lg:grid-cols-[1.08fr_.92fr]">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-sm text-violet-200"><Sparkles size={15} /> Your corner of the internet</div>
          <h1 className="max-w-3xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-7xl">Everything you are, <span className="gradient-text">one link away.</span></h1>
          <p className="mt-6 max-w-xl text-lg leading-8 muted">A beautiful bio page, smart short links, and a shareable contact card — all working together in the Ziza Ecosystem.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="button-primary" href="/signup">Create your free page <ArrowRight size={17} /></Link><Link className="button-secondary" href="/login">I already have an account</Link></div>
          <p className="mt-5 flex items-center gap-2 text-sm muted"><ShieldCheck size={16} className="text-violet-400" /> Free to start. No card required.</p>
        </div>
        <div className="relative mx-auto w-full max-w-[410px]">
          <div className="absolute -inset-8 rounded-[3rem] bg-violet-600/20 blur-3xl" />
          <div className="glass relative rounded-[2rem] p-6 shadow-2xl shadow-violet-950/30">
            <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-600 p-[2px]"><div className="grid h-full w-full place-items-center rounded-full bg-zinc-900 text-2xl font-bold">J</div></div>
            <div className="text-center"><h2 className="text-xl font-semibold">Jamie Rivera <span className="text-violet-400">✓</span></h2><p className="mt-1 text-sm muted">@jamierivera</p><p className="mx-auto mt-3 max-w-xs text-sm muted">Designer & maker. Building things that make the internet feel a little more human.</p></div>
            <div className="mt-6 space-y-3">{["My latest project", "Follow along on Instagram", "Say hello on ZizaApp"].map((item) => <div key={item} className="link-card text-sm font-medium">{item}<ArrowRight size={16} className="muted" /></div>)}</div>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs muted"><QrCode size={14} />Scan to connect</div>
          </div>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{features.map(({ icon: Icon, title, text }) => <article key={title} className="glass card"><span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Icon size={20} /></span><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 muted">{text}</p></article>)}</section>
      <EcosystemFooter />
    </main>
  );
}
