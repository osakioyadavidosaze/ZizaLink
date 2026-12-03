"use client";

import { Check, Crown, LoaderCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getSupabase, getSupabaseConfig, getSupabaseKey } from "@/lib/supabase";

declare global {
  interface Window {
    PaystackPop?: { setup: (options: Record<string, unknown>) => { openIframe: () => void } };
  }
}

type Props = { open: boolean; onClose: () => void; onUpgraded: () => void; customerEmail?: string | null };
const isValidReceiptEmail = (email?: string | null): email is string =>
  !!email && /^[^\s@]+@[^\s@]+\.(com|net|org|ng|io|co|app|dev|me|ai|uk|ca)$/i.test(email);

const plans = [
  { id: "monthly", name: "Monthly", price: 1500, description: "30 days of Pro access" },
  { id: "lifetime", name: "Lifetime", price: 8000, description: "One payment, forever" },
];

export default function UpgradeLinkProModal({ open, onClose, onUpgraded, customerEmail }: Props) {
  const [plan, setPlan] = useState<"monthly" | "lifetime">("monthly");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!open || document.getElementById("paystack-inline-script")) return;
    const script = document.createElement("script");
    script.id = "paystack-inline-script";
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    document.body.appendChild(script);
  }, [open]);

  if (!open) return null;

  async function pay() {
    const supabase = getSupabase();
    if (!supabase || !window.PaystackPop) {
      setMessage(!supabase ? "Supabase is not configured." : "Payment is loading. Try again in a moment.");
      return;
    }
    setBusy(true);
    setMessage("");

    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!user) throw new Error("Sign in before upgrading.");

      const selectedPlan = plan;
      const receiptEmail = isValidReceiptEmail(customerEmail)
        ? customerEmail
        : isValidReceiptEmail(user.email)
          ? user.email
          : "billing@zizalink.app";
      const reference = `zizalink_${user.id}_${Date.now()}`;
      window.PaystackPop.setup({
        key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || "pk_live_00739a786949d26ae21d52a34cc729c6da82c801",
        email: receiptEmail,
        amount: plans.find((item) => item.id === selectedPlan)!.price * 100,
        currency: "NGN",
        ref: reference,
        metadata: { user_id: user.id, plan: selectedPlan },
        callback: function(response: { reference: string }) {
          void completePayment(response.reference, selectedPlan);
        },
        onClose: () => setBusy(false),
      }).openIframe();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not start payment.");
      setBusy(false);
    }
  }

  async function completePayment(reference: string, selectedPlan: typeof plan) {
    try {
      const supabase = getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const { url } = getSupabaseConfig();
      const response = await fetch(`${url}/functions/v1/verify-paystack`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: getSupabaseKey(),
          Authorization: `Bearer ${sessionData.session?.access_token || ""}`,
        },
        body: JSON.stringify({ reference, plan: selectedPlan }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Payment verification failed.");
      onUpgraded();
      onClose();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not verify payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="pro-title">
      <div className="glass relative my-auto w-full max-w-lg rounded-2xl p-6 sm:p-8">
        <button onClick={onClose} className="absolute right-4 top-4 rounded-lg p-2 muted hover:text-white" aria-label="Close"><X size={19} /></button>
        <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-amber-400/15 text-amber-300"><Crown size={24} /></div>
        <h2 id="pro-title" className="text-2xl font-bold">Upgrade to Ziza Link Pro</h2>
        <p className="mt-2 text-sm muted">Unlock a verified profile and all the room you need to grow.</p>
        <ul className="my-5 space-y-2 text-sm">{["Verified Pro badge on your profile", "Unlimited bio links and short links", "Obsidian, Gold, and Emerald themes", "Detailed click and audience analytics"].map((item) => <li key={item} className="flex items-center gap-2"><Check size={16} className="text-violet-400" />{item}</li>)}</ul>
        <div className="grid gap-3 sm:grid-cols-2">{plans.map((item) => <button key={item.id} onClick={() => setPlan(item.id as typeof plan)} className={`rounded-xl border p-4 text-left ${plan === item.id ? "border-violet-400 bg-violet-500/10" : "border-zinc-700"}`}><span className="block font-semibold">{item.name}</span><span className="mt-2 block text-xl font-bold">₦{item.price.toLocaleString()}</span><span className="mt-1 block text-xs muted">{item.description}</span></button>)}</div>
        {message && <p role="alert" className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{message}</p>}
        <button disabled={busy} onClick={pay} className="button-primary mt-5 w-full disabled:opacity-60">{busy ? <LoaderCircle size={17} className="animate-spin" /> : <Crown size={17} />}Continue to secure payment</button>
        <p className="mt-3 text-center text-xs muted">Payments are processed securely by Paystack.</p>
      </div>
    </div>
  );
}
