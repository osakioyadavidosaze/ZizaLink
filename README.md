# Ziza Link

Ziza Link is a Next.js App Router application for public bio pages, tracked short URLs, digital contact cards, QR sharing, and Ziza Link Pro.

## Local setup

1. Install Node.js 22.12 or newer, then run `npm install`.
2. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in its SQL editor.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`), and `NEXT_PUBLIC_SITE_URL`.
4. Deploy the `auth-signup` and `verify-paystack` Supabase Edge Functions (`supabase functions deploy auth-signup --no-verify-jwt`; `supabase functions deploy verify-paystack`). Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `PAYSTACK_SECRET_KEY` as Edge Function secrets. Never expose the Paystack secret or Supabase service-role key in the browser.
5. Set the Supabase Auth URL configuration to your deployed site. The `auth-signup` function creates accounts with email confirmation already completed, including username-only accounts (`username@login.ziza.invalid`).
6. Run `npm run dev`, then open `http://localhost:3000`. `npm run build` makes a production build.

The Paystack public key in the upgrade modal is intentionally a browser key. Set `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` to override it. Add a contact email to your profile before payment; the Edge Function verifies the transaction, account metadata, amount, and receipt email with Paystack before granting Pro.

## Android

The Capacitor config uses app ID `com.zizalink.app` and app name `Ziza Link`. Set `CAPACITOR_SERVER_URL` to your deployed HTTPS app URL for a production Android WebView, run `npx cap add android` once, and then use `npm run android:sync` / `npm run android:open`. Capacitor needs Android Studio and the Android SDK to build an APK.

## Windows desktop

Set `ZIZA_LINK_URL` to your deployed app URL if needed. Run `npm run desktop` to download the Electron runtime and launch the app shell, or `npm run desktop:build` to create the Windows installer. Electron opens the hosted Next.js app; deploy the app before distributing the desktop package.

## Limits and analytics

Free accounts can create up to five bio links and three short links. Database triggers enforce those limits even when requests are made outside the dashboard. Profile views, short-link clicks, bio-link clicks, referrers, and user-agent/device strings are stored in Supabase; configure retention and privacy disclosures appropriate to your deployment.
