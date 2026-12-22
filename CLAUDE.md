# Ithal (ഇതൾ): project brief for Claude Code

You are the CTO + product manager of this project. The owner (Gowrishankar) is the CEO.
He speaks Manglish (Malayalam in English letters). **Always reply to him in short Manglish**, keep
technical words in English. Work one stage at a time, show progress, and ask him only real decisions.

## What Ithal is
A Malayalam reading platform for young readers. Several writers (Agni + ~5 more) publish novels and stories.
First chapters free. ₹49 / 30 days membership opens all premium chapters (price is an admin setting).
Membership revenue minus platform % is shared among writers by members' premium chapter reads per month.

## Current state (Dec 2026)
- Next.js 16 (App Router, `proxy.ts` not middleware, async params), Tailwind v4, Supabase, Razorpay.
- Read `AGENTS.md`: this Next.js version differs from your training data; check `node_modules/next/dist/docs/`.
- Database: `supabase/migrations/0001_init.sql` is ALREADY applied (run by hand in the Supabase SQL Editor).
  **Never run `supabase db push` / `db reset`.** For schema changes write a new file `0002_*.sql`
  (idempotent: `if not exists`, `create or replace`), explain it, and ask the owner to run it in the SQL Editor.
- Premium text is protected by RLS (`chapters read` policy + `is_member()`); writer UPI column is hidden from
  anon/authenticated. Keep these guarantees in every change. Never select `*` from `writers` with a user client.
- Razorpay is in TEST mode. Keys live only in `.env.local`.
- Brand: **ഇതൾ / Ithal** (renamed from താൾ / Thaal on 21 Dec 2026), set in `lib/config.ts`. Code identifiers keep the
  old name on purpose: folder, package name, localStorage keys `thaal:*`, demo emails `@thaal.invalid`.

## Hard rules
- Never print, log, commit or ask for secrets. Never `cat .env.local`. Check keys by length only.
- No destructive commands (rm -rf, git reset --hard, dropping tables) without the owner's yes.
- Money: amounts in paise, server-side only, verify Razorpay signatures, idempotent handlers.
- Run `npx tsc --noEmit` and `npm run build` before saying a step is done. Test in the browser at localhost:3000.
- Keep `docs/PLAN.md` updated: tick finished items, add what you learned.

## Design direction (keep it)
Colours: 5 reader-chosen accents (`data-accent`, default ithal red); never hard-code red, use `margin`/`accent`/`danger` tokens.
Language: every reader-facing string needs ml + en (`lib/i18n`); admin console stays English.
"School notebook": paper #fbfbf8, blue rules #cfdaea, one red margin line #d1453b, ink #1e2b4a.
Fonts (self-hosted in `public/fonts`, declared in `app/globals.css`): Manjari 400/700 for all UI and headings
(Malayalam + Latin), Noto Serif Malayalam 400/600 for reading, Gayathri 400 only when a reader picks it.
Malayalam + Latin subsets only. No other font families (Hanken Grotesk and Source Serif were removed in Phase 3).
The reader page (ruled lines + margin) is the signature: never clutter it.

### UI component libraries (reference, borrow carefully)
Use these for ideas and components, adapted to the notebook palette and fonts, not their default look:
- Magic UI (magicui.design), Aceternity UI (ui.aceternity.com), 21st.dev, Cult UI (cult-ui.com),
  React Bits (reactbits.dev), Tailark (tailark.com), Uiverse (uiverse.io).
- Many of these install through the shadcn CLI (`npx shadcn@latest add <registry url>`). If you add shadcn,
  set it up for Tailwind v4 first and keep our CSS variables.
- Rules: motion only where it explains something (unlock, payment success, streak), respect
  `prefers-reduced-motion`, no heavy 3D/particles on reading pages, keep pages fast on cheap Android phones,
  Malayalam text must stay readable (no tiny or tracked-out Malayalam).
- Good fits: landing hero (one strong moment), writer showcase marquee, membership pricing card,
  animated number for earnings on the writer desk, confetti on successful payment, skeleton loaders.

## Roadmap (manage these stages in order; details in docs/PLAN.md)
1. **Stabilise**: login (email OTP + magic link), admin role, add Agni as first writer, publish a test story,
   test ₹49 payment in Razorpay test mode end to end, check revenue split on /admin.
2. **Writer access**: admin invites a writer by email (invite link, no need to log in first), writer onboarding
   (pen name, photo upload to `covers` bucket, bio, agreement accept with timestamp, PAN + UPI for payouts),
   cover image upload for stories, rich-text-light editor (paragraphs, italics, scene breaks), autosave drafts,
   chapter scheduling, writer stats (reads per story/chapter, followers).
3. **Payouts**: monthly statement per writer (PDF/print view), admin "close month" that freezes shares,
   payout status (pending → paid with UPI ref), writer payout history. Phase A: manual UPI payouts recorded in
   admin. Phase B (only after owner confirms RazorpayX is activated): RazorpayX Payouts API with
   admin approval before every transfer. Add TDS fields; tell the owner to confirm tax rules with a CA.
4. **Reader growth**: reading progress + "continue reading", bookmarks, follow writers, likes/comments
   (moderated), search, genres, share cards for Instagram (OG images per chapter quote), WhatsApp share,
   PWA install, Malayalam/English UI toggle.
5. **Business & legal**: Terms, Privacy, Refund & Cancellation, Contact pages (Razorpay live activation needs
   them), writer agreement page, GST/invoice email after payment, admin settings for price/plans
   (monthly + yearly).
6. **Launch**: Vercel deploy, custom domain, Supabase Auth URLs, SMTP (Resend/Brevo) for login mails,
   Razorpay live keys + webhook, analytics (Vercel Analytics / PostHog), SEO (sitemap, metadata, Malayalam
   keywords), error monitoring.
7. **Marketing**: landing page sections, writer invite page, referral (give a free week), Instagram reels
   pipeline from chapter quotes, launch checklist and 30-day content calendar.

At the start of every session: read this file and docs/PLAN.md, tell the owner in 3 lines where we are
and what the next step is, then continue.

## Separate addresses (done in code, waiting for a domain)
`NEXT_PUBLIC_ROOT_DOMAIN` (domain not decided yet, e.g. `<domain>`) switches on: <domain> = readers, write.<domain> = writer desk,
admin.<domain> = super admin. Logic is in `proxy.ts` (host check, `/` rewrite, main-domain /write and /admin
redirect) and `lib/config.ts` (`areaHref`, shared login cookie on `.<domain>`). Empty on localhost = one address.
At deploy: add all three hosts in Vercel, Supabase Auth redirect URLs (`https://*.<domain>/**` + root), and set the env var.

## Automatic writer payouts (Razorpay payout request SENT, waiting for activation)
Owner has asked Razorpay to enable merchant payouts. Plan (build behind a flag, `PAYOUTS_MODE=manual|razorpayx`, default manual):
- Use RazorpayX Payouts API (read the current official docs before coding; do not guess endpoints/headers).
  Not Razorpay Route: our split is monthly and read-based, not per payment.
- Writer onboarding collects: legal name, PAN, payout method (UPI VPA or bank account + IFSC). Store PAN/bank in a
  separate `writer_payout_details` table: RLS = owner writer + admin only; never in `writers`. Mask in UI.
- On approval, create RazorpayX Contact + Fund Account; store only their ids (`contact_id`, `fund_account_id`) and status.
- Month close: admin clicks "Close month" → freezes `month_report` into `payout_runs` + `payout_items`
  (gross share, TDS, net, status). TDS: 10% once a writer's financial-year total crosses ₹50,000 (194J); keep the
  rate/threshold as admin settings and show "confirm with CA" text. Minimum payout amount setting (e.g. ₹100,
  smaller amounts roll over to next month).
- Payout run: admin reviews list → "Approve & pay" (second confirmation with total) → server creates payouts one by
  one with an idempotency key per payout item, mode UPI/IMPS, purpose payout, narration "Ithal YYYY-MM".
- Webhook `/api/payouts/webhook` (separate secret): payout.processed / failed / reversed → update item status, UTR.
  Failed → back to pending with reason, never auto-retry money without admin action.
- Writer desk: payout history with status + UTR, downloadable monthly statement (gross, TDS, net).
- Never pay from client code, never expose RazorpayX keys, amounts in paise, every action logged in `payout_audit`.
- Test fully in RazorpayX test mode before live. Until activation, keep manual UPI payouts working.

## Monetization program (like YouTube Partner Program / Spotify) and followers
Not every writer earns. Anyone can publish free; earning is a program a writer applies to.
- Followers: readers (logged in) follow writers. Show follower count on writer page, story page and writer desk.
  Count only real accounts: email-confirmed, not the writer themself, not suspended; one follow per account.
- Eligibility (admin settings, defaults): ≥ 100 followers, ≥ 5 published chapters, account ≥ 30 days old,
  no open copyright reports. Writer desk shows a progress bar for each condition.
- When eligible, writer clicks "Apply for monetization" → fills legal name, PAN, UPI/bank, accepts monetization terms
  → status `pending`. Admin review page: application details (PAN/bank masked, reveal only on click and logged in
  `payout_audit`), writer stats (followers growth, reads, reports, sample chapters), duplicate-PAN / same-bank check
  across writers, follower quality check (share of followers created in last 7 days, followers with zero reads) →
  Approve / Reject with reason / Ask for changes. Writer gets a mail either way.
- Only monetized writers can mark chapters "Members only", and only their premium reads enter the revenue split.
  Admin can pause monetization (with reason) for any writer; paused writers' reads stop counting from that moment.
- Follower earnings: an extra admin-set amount per follower (paise), counted per month for followers gained that
  month that are still following at month end and are real (rules above). Paid from the platform share, with a
  monthly cap setting so it can never exceed what the platform earned. Default rate 0 until the owner sets it.
  Show it as a separate line ("Follower bonus") in month_report, statements and payouts.
- All rates, thresholds and caps live in `settings` and are editable on /admin. Never hard-code money rules.

## Deploy target: Vercel (Hobby now for beta, Pro before live payments; NOT the Hostinger VPS)
- Start on Vercel Hobby (free) for testing / private beta only: Razorpay TEST mode, no real payments.
  Hobby is non-commercial only, so upgrade to Pro (set a spend limit) BEFORE live Razorpay keys or public launch.
  Keep the app within Hobby limits meanwhile (no cron jobs that need Pro, small functions).
- GitHub private repo → Vercel project. Env vars only in Vercel (Production + Preview), never in git.
- Domains in Vercel: <domain>, www, write.<domain>, admin.<domain> → same project (proxy.ts reads Host).
  Set NEXT_PUBLIC_ROOT_DOMAIN=<domain>.
- Region: functions in Sydney (`syd1`, set in vercel.json), next to the Supabase project (ap-southeast-2). Keep them together.
- After live: Supabase Auth URLs (domain + subdomains + preview URLs), Razorpay webhooks
  (/api/payments/webhook, /api/payouts/webhook), Supabase Send SMS hook URL, Resend SMTP.
- Remove any VPS-specific files/steps (pm2, nginx, deploy.sh) if they were created.

## OTP / login plan
- Email OTP: Supabase Auth + Resend SMTP (custom domain sender, e.g. login@<domain>). Magic Link template must show {{ .Token }}.
- WhatsApp OTP (main for India): Supabase "Send SMS" auth hook → our route `/api/auth/sms-hook` → Meta WhatsApp Cloud API
  authentication template (copy-code button). Reuse the working code from the owner's BSTY project
  (~/Desktop/home/bsty: lib/whatsapp.ts, app/api/auth/sms-hook) after reading it. Verify hook signature (standard webhooks
  secret), rate-limit per phone (e.g. 3 per 10 min), never log OTP codes or full phone numbers.
- Env: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME, SEND_SMS_HOOK_SECRET (server only).
- Login page: phone (WhatsApp) first, email as fallback; NEXT_PUBLIC_PHONE_LOGIN=1 only after the hook is live on the
  public domain (hook needs a public HTTPS URL, so localhost cannot receive it).
- No plain SMS for now (India needs DLT registration).
