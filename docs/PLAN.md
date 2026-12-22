# Ithal plan (keep updated)

Rule: at the start of each stage, show the owner the plan and get his OK before building.
Each step: build → `npx tsc --noEmit` + `npm run build` → test at localhost:3000 → tick here.

## Stage 1: Stabilise  ← NOW
- [x] Database tables created (0001_init.sql run in SQL Editor)
- [x] Supabase keys in .env.local
- [x] Razorpay test key id in .env.local
- [x] Razorpay test secret in .env.local (verified: Razorpay API returned 200, /setup shows Payments: on)
- [x] Owner logged in and made admin (2026-12-21, set via service role)
- [x] Login fix: /auth/callback sends expired/used/other-browser link errors to /login with a clear message
- [ ] Owner: add `{{ .Token }}` to Supabase email template so the 6-digit code arrives
- [ ] Owner: add `http://localhost:3000/**` to Supabase Auth redirect URLs
- [x] Remove hard-coded "₹49": header, home, lock screen, account read `membershipPrice()` (tested 59 → 49)
- [x] Agni added as writer (test email gowrishankarvv1+agni@gmail.com, /w/agni), story `test-mazha` with ch1 free + ch2 premium. Verified logged-out: ch2 locked on site AND via direct API (RLS)
- Learned: admin can read every premium chapter (RLS `is_admin()`), so test the paywall with a separate reader account (gowrishankarvv1+reader@gmail.com)
- [x] Demo data (2026-12-21): `npx tsx --env-file=.env.local scripts/seed-demo.ts` (idempotent, ran twice: no duplicates).
      5 demo writers (demo-1..5, @thaal.invalid), 10 stories, 40 chapters (20 premium), 3 demo readers with
      membership + paid ₹49 (`demo_order_1..3`) and 32 premium reads (12/9/6/4/1). Admin shows "Demo" badges and a
      Recent payments list. /write for an admin without a writer profile lists every writer's stories.
      Verified as admin: revenue ₹147, writers' share ₹102.90 = ₹38.58 + ₹28.94 + ₹19.29 + ₹12.86 + ₹3.21.
      Remove with `npx tsx --env-file=.env.local scripts/clear-demo.ts` (lists, then asks "yes"; `--dry-run` lists only).
- [x] Test ₹49 payment (test mode): owner paid, shows as a real (non-demo) ₹49 paid order on /admin (seen 2026-12-21)
- [ ] /admin shows revenue and Agni's share (70% = ₹34.30)

## WhatsApp OTP login (owner OK 2026-12-21; built behind NEXT_PUBLIC_PHONE_LOGIN=0)
- [x] `lib/whatsapp.ts` (from BSTY, env names per CLAUDE.md, 4 s timeout, Meta errors logged without number/code)
- [x] `lib/webhook-signature.ts` Standard Webhooks verify + `maskPhone`; `scripts/test-webhook-signature.ts` 9/9 pass
- [x] `/api/auth/sms-hook`: signature → rate limit (3 / 10 min, 10 / day per phone, HMAC-hashed) → send; fails closed
      if the limiter is missing; excluded from proxy.ts
- [x] Login page: WhatsApp first, "use email instead", email button on WhatsApp error. Flag 0 = email only (checked)
- [x] Local test `scripts/test-sms-hook.ts`: unsigned 401, bad body 400, signed 503 (limiter not installed yet)
- [x] 0002 applied by owner (2026-12-21). Re-test: unsigned 401, bad 400, sends 1-3 503 (no token locally), send 4 → 429; anon cannot call otp_allow
- [ ] Owner: Meta + Supabase + Vercel steps in `docs/WHATSAPP_SETUP.md` (after first Vercel deploy)
- Note: `.env.local` has a LOCAL TEST `SEND_SMS_HOOK_SECRET`; the real one comes from Supabase and lives only in Vercel.

## NEXT_TASKS (docs/NEXT_TASKS.md, owner 2026-12-21). Order 1→7; plan + OK before each section; screenshots 360/375/390/440 + desktop
### 1. Mobile bug
- [x] Overflow fix: headings overflow-wrap:anywhere + text-wrap:balance, html/body overflow-x:clip, min-w-0, ruled box
      width 100%, smaller story/chapter h1 on phones, chapter prev/next buttons wrap/stack
- [x] `scripts/mobile-check.mjs` (system Chrome, no packages): measures with the clip switched OFF so real overflow shows;
      `--stress` puts a very long Malayalam word into every heading. Before: 31 combos scrolled (story h1 418px at 360-390
      even without stress). After: 0 on /, /writers, /membership, /login, story, 2 chapters (56 combos); logged in (temp admin session,
      signed out after): /admin, /account, /write/1 ok; /write admin list overflowed (shrink-0 status) → fixed, re-checked 0
### 2. UI review fixes  (overlaps blocker "3 panels")
- [x] Reader: hero, summary 17px, writers strip, 404/error, mobile header + bottom bar, story page (cover, writer card, follow) (book card: Section 7)
- [x] Writer desk: own desk only, stats cards, monetization progress, cover cards (status, chapters, reads), avatar/followers/Monetized badge
- [x] Admin: side nav (Overview, Content, Writers, Applications, Reports, Orders, Payouts, Settings), /admin/content, view as writer
      ("reported" filter waits for a reports table, Stage 4)
- [x] Malayalam-first headings (Heading component) on reader + writer pages; admin stays English (owner tool)
- [x] Scale test data seeded (700 writers / 1,200 stories). Prod timings from this Mac (300 ms per Supabase round trip):
      story 0.6 s, writers 0.6 s, genre 0.6 s, search 0.9 s, home 0.6 s warm (cached), admin/content 1.2 s (query itself ~300 ms).
      On Vercel bom1 next to Supabase these drop a lot. Clear with clear-demo.ts after owner confirm
- [x] Schema `0003_core.sql` applied by owner (2026-12-21): follows (+count trigger), featured_at, monetization_status,
      trgm search + scale indexes, admin_content(), story_month_reads(). Tested with real sessions: writer cannot change
      active/slug/featured (blocked), can edit bio; follow 0→1, double/foreign follow rejected, unfollow →0
### 3. Pratilipi-style home
- [x] Trending top-10, "പുതിയ ഭാഗങ്ങൾ", genre chips + /genre/[slug], cover grid, reading time, pages (More)
- [ ] Ratings: built behind NEXT_PUBLIC_RATINGS, needs owner to run 0005_reader.sql
- [~] Search: Malayalam title/writer, English web address, genre names. Real Manglish ("mazha" → മഴ) needs transliteration: later
### 4. Reader settings
- [x] "Aa": size 5 steps, Auto/Paper/Sepia/Night, spacing, font; localStorage; prefers-color-scheme; progress bar; continue reading
- [ ] Save settings in profile: needs 0005_reader.sql (written, not run)
### 5. Premium features
- [ ] premium_features flags; early access (members first N days); member themes/fonts; membership free vs premium table
### 6. PWA + mobile QA
- [x] manifest, icons, service worker (no premium text cache, tested offline), install prompt + iOS help, safe areas, 44px targets
- [x] docs/MOBILE_QA.md (uses scripts/mobile-check.mjs)
### 7. Book marketplace (writer ships, platform fee): schema `0004_store.sql` (owner OK to renumber)
- [ ] listings + admin approval, orders, writer fulfilment, held earnings, fees, refunds, stock, buyer pages, tax fields only

## Launch blockers (all must be ticked before public launch / live payments)
- [x] Phone + email on ONE account: /account "Ways to log in" adds email (verifyOtp email_change) or WhatsApp
      (phone_change, shown only when PHONE_LOGIN=1). Tested: page renders; taking another account's email → `email_exists`
      → friendly "write to us and we will join the two accounts". Still to test on Vercel: phone user adds email, email user adds phone.
- [ ] Admin tool to join two accounts (move membership/payments) for people who already made both
- [x] Phone sign-ups display_name fixed in 0003 (nullif → 'Reader')
- [ ] Stage 1 real ₹49 test payment end to end (reader account) + webhook test on Vercel
- [x] Writers cannot re-activate themselves / edit locked fields (0003 guard trigger, tested)
- [~] 3 panels: Reader site / Writer Studio / Admin Console with their own layouts (owner OK 2026-12-21;
      subdomain routing already in proxy.ts)
- [ ] Legal pages: Terms, Privacy, Refund & Cancellation, Contact (Razorpay live activation)
- [ ] Resend SMTP for login mails + `{{ .Token }}` in templates
- [ ] WhatsApp OTP live (0002 migration + Meta setup + hook on the public URL)
- [~] Admin 2-step login (MFA): /admin/login password + TOTP, aal2 in app + is_admin() (0007), lockout + log. Code done 21 Dec; owner runs 0007 + set-admin-password + enrolls
- [ ] Error monitoring + uptime monitor
- [ ] Vercel Pro + spend limit, then Razorpay live keys + live webhook
- [ ] Demo data cleared (`scripts/clear-demo.ts`)
- [ ] **NEXT_PUBLIC_DEMO_LOGIN=0** in Vercel (demo login off), then redeploy
- [ ] NEXT_PUBLIC_RATINGS=1 set in Vercel (reminder from 21 Dec)

## Stage 2: Writer access
- [x] Migration 0003: stop writers re-activating themselves / changing locked fields after admin hides them
- [ ] Admin invites writer by email (invite link, no need to log in first); store `invited_by`
- [ ] Writer onboarding: pen name, photo upload (`covers` bucket), bio
- [ ] Writer agreement accept with timestamp
- [ ] PAN + UPI for payouts (admin-only visible)
- [ ] Story cover image upload
- [ ] Rich-text-light editor: paragraphs, italics, scene breaks
- [ ] Autosave drafts
- [ ] Chapter scheduling (publish at a date/time)
- [~] Writer stats: reads per story this month + followers on the desk (per chapter: later)

## Stage 2b: Followers + Monetization program
- [x] follows table + follow button + follower counts (writer page, story page, writer desk), click-tested
- [~] progress bars on writer desk (defaults 100/5/30 from settings keys; editing them on /admin: later)
- [ ] "Apply for monetization" form (legal name, PAN, UPI/bank, terms)
- [ ] admin review page (masked PAN/bank, stats, duplicate PAN/bank, follower quality) + approve/reject/ask changes + mails
- [ ] only monetized writers can make chapters premium; pause monetization
- [ ] follower bonus (paise per real new follower, platform-share cap) in month_report + statements

## Stage 3: Payouts
- [ ] Phase A: manual UPI payouts recorded in admin (works now)
- [ ] writer_payout_details table (PAN, UPI/bank), masked, RLS owner+admin
- [ ] Close month → payout_runs / payout_items (gross, TDS, net, min payout roll-over)
- [ ] Monthly statement for writers
- [ ] Phase B (WAITING: Razorpay merchant payout activation): RazorpayX contacts + fund accounts
- [ ] Approve & pay run with idempotency keys, payouts webhook, payout_audit log
- [ ] Test in RazorpayX test mode, then live
- [ ] Monthly statement per writer (PDF/print view)
- [ ] Admin "close month": freezes shares
- [ ] Payout status: pending → paid with UPI ref
- [ ] Writer payout history
- [ ] TDS fields (owner confirms tax rules with a CA)
- [ ] Phase A: manual UPI payouts recorded in admin
- [ ] Phase B (only after owner confirms RazorpayX activated): RazorpayX Payouts API, admin approval before every transfer

## Stage 4: Reader growth
- [x] Reading progress + "continue reading" (this device)
- [ ] Bookmarks
- [x] Follow writers
- [ ] Likes / comments (moderated)
- [x] Search, genres
- [ ] Reader referral: friend's first payment → both get +7 free days (no cash; no self-referral; max 12/year)
- [ ] Instagram share cards (OG image per chapter quote), WhatsApp share
- [x] PWA install
- [ ] Malayalam / English UI toggle

## Stage 5: Business & legal
- [ ] Terms, Privacy, Refund & Cancellation, Contact pages (needed for Razorpay live activation)
- [ ] Writer agreement page
- [ ] GST / invoice email after payment
- [ ] Admin plans: monthly + yearly

## Stage 6: Launch
- [ ] Vercel deploy + custom domain
- [ ] Supabase Auth URLs for the live domain
- [ ] SMTP (Resend/Brevo) for login mails
- [ ] Razorpay live keys + webhook (+ RAZORPAY_WEBHOOK_SECRET)
- [ ] 2-step login (MFA) for admin
- [ ] Analytics (Vercel Analytics / PostHog)
- [ ] SEO: sitemap, metadata, Malayalam keywords
- [ ] Error monitoring

## Stage 7: Marketing
- [ ] Landing page sections (UI libraries from CLAUDE.md, notebook style)
- [ ] Writer invite page (public "write for Ithal")
- [ ] Instagram reels pipeline from chapter quotes
- [ ] Launch checklist
- [ ] 30-day content calendar

## Stage 8: Mobile app (after the web is complete)
- [ ] Reader app (Android first, then iOS), same Supabase backend and login
- [ ] "Reader app" model like Spotify: NO in-app purchase, no price or buy button in the app;
      membership is bought on the website and opens in the app by account
- [ ] Check Apple/Google link-out rules for India at that time before building

## Business decisions pending (asked 2026-12-21)
- Offices: start with 1 office / remote team, expand after ~5,000 paid members?
- Pricing: ₹49 monthly + ₹449 yearly + ₹9 first-month trial + UPI AutoPay (Razorpay Subscriptions)?
- Minimum guarantee ₹3-5k/month for top 5 writers for the first 3 months?
- Keep platform 30%?
- Estimate used: platform keeps ≈ ₹12 per member per month after GST + Razorpay fee + writers' 70%.

## Later (owner decisions, 2026-12-21)
- **Team & Offices**: owner plans ~10 offices with staff. Build when the FIRST office/staff joins
  (owner will say): `staff` role, office tag on staff + writers, staff referral codes with incentive
  (default ₹10 first payment / ₹5 renewal, paid from the platform share, never the writers' pool,
  monthly report approved by super admin), audit log of admin actions.
- **Office manager role**: only after scale (≈5+ staff in an office). Not now.
- Until then the owner (`admin` = super admin) invites writers himself. Stage 2 invites must store
  `invited_by` so staff/office attribution can be added later without data changes.

## Deploy (Vercel: Hobby for beta → Pro before live payments)
- [ ] GitHub private repo, push code (.env* ignored)
- [ ] Vercel Hobby: import repo, region bom1 (test mode payments only)
- [ ] Upgrade to Pro + spend limit BEFORE Razorpay live keys / public launch
- [ ] Env vars in Vercel (Production/Preview)
- [ ] Domain + www + write + admin in Vercel, NEXT_PUBLIC_ROOT_DOMAIN set
- [ ] Supabase Auth URLs, Razorpay webhooks, Send SMS hook URL, Resend SMTP
- [ ] Uptime monitor + Vercel analytics

### Section 5 premium features (21 Dec 2026)
- [x] Early access: writer chapter editor "Members first 3/7 days" (writers with early_access_enabled or monetized), admin per-writer toggle in /admin/writers, reader badge + lock copy, members' early reads count in the split (tested: 0 → 1)
- [x] Member themes (പുതിന, നീലരാവ്) + Gayathri font in the Aa panel, locked for non-members; saved member choices fall back when membership ends
- [x] Admin settings switches pf_early_access / pf_member_themes (no migration, settings table)
- [x] Membership page free vs member table
- [ ] Stage E items later

### Cover v2 Part B + C (21 Dec 2026)
- [x] 0009_covers.sql written + PGlite tested (78/78 with 0001→0009): bucket 2 MB webp/png/jpeg, own folder covers/<writer id>/, demo accounts blocked, cover_url guard
- [x] Story edit page: upload (2:3 drag/zoom crop → 800×1200 webp, jpeg fallback), remove cover, cover maker (6 templates, 7 pictures, palettes, mirror, save + PNG download)
- [x] Owner ran 0009 (22 Dec); live check: 2 MB limit, svg and anon uploads refused
- [ ] Test a real upload with a non-demo writer account (Agni)

### Admin Overview + Payouts (22 Dec 2026)
- [x] 0010_payouts.sql (owner ran it 22 Dec): payouts.reason; month_report(p_month, p_include_demo default false) = only approved (monetized) writers share, demo payments (demo_) and @thaal.invalid reads left out, paid = sum of payouts. PGlite 27/27 with before/after numbers
- [x] Found: old month_report split money among non-monetized writers and counted demo payments. Fixed by 0010
- [x] ₹3.71 vs ₹49.89: 3 hand-typed test payouts (refs huu/jjh/hh, 21 Dec) against a live share that moved later. Deleted with owner's yes (ids 1, 3, 4)
- [x] /admin = summary: Hide demo data switch (default on, ?demo=1), 6 cards, Action needed, 30-day revenue + reads bars, top 5 writers/stories
- [x] /admin/payouts: month, search, 25 per page, phone cards, Paid > Share red + reason prompt (server enforced, checked against the real share)
- [x] rupees() always 2 decimals (₹1,23,456.00)
- [ ] Owner screenshots with his admin login (375 + 1280, light + dark)
- [ ] Before launch: move overview counts into one SQL function (now pages through rows, fine for beta); real reports table (Stage 4)

### Home redesign + performance + cleanup (owner OK 22 Dec 2026, before Google login)
Design: docs/design/final/home-desktop.html + home-mobile.html + cover-*.svg. Order: 1 admin fixes → 2 Section 8 → 3 perf base → 4 0011_home.sql → 5 home + admin banners → 6 perf → 7 test/report. Screenshots after every phase, push only on owner's word.
Owner rules for the daily read counter (0011): only for trending, Top 10 and streak (month_report / payouts stay on premium reads); streak from the same table; RLS own rows only, writers see counts never who read; demo accounts never counted.
- [x] Phase 1: plural ("1 payment"), Action needed boxes on one line with a sub-line, "Unfinished payments" (membership, created > 1 h) + /admin/orders?status=stuck filter
- [x] Phase 2: Section 8 colour + ml/en
  - 5 colours (ithal default, mashi, pacha, plum, kadal) via `data-accent` + `--acc-*` vars; `--color-danger` stays red for errors.
  - Small accent text uses a darker step (ithal #b2362d) for 4.5:1; sepia uses the dark step too (pacha was 4.40). All 25 colour × background pairs pass 4.5.
  - Language: one at a time, cookie `thaal_lang` (server renders it, no flash) + localStorage + `profiles.reader_prefs.lang`. Default ml. Admin stays English.
  - `lib/i18n/` (ml.ts, en.ts, server getLang/getT/getPick, client useT/usePick/<L>). Pickers in header palette menu, reader Aa panel, /account.
  - Mobile header: login link hidden below sm (bottom nav has it) so 360–390 px never overflow.
  - Learned: `getSession` wrapped in React `cache()` (one Supabase call per request).
  - PWA install card: desktop shows a plain card after the footer (no floating over content); mobile floats above the bottom nav with matching room at page end; closed = hidden 30 days.
- [ ] Phase 3: performance base
  - Live "before" (22 Dec, Lighthouse 12 mobile, 2 runs): home perf 80/80, LCP 3.2–3.7 s, 42 requests, 527 KB, 11 font files 329 KB, 1539 DOM nodes;
    story perf 96/89, 9 fonts 204 KB; chapter perf 93/94, 12 fonts 250 KB, 52 DOM nodes. Desktop home 95.
  - [x] Fonts: public/fonts (.v1 names, immutable cache), Manjari 400/700 + Noto Serif Malayalam 400/600, ml + latin subsets,
    Gayathri only when picked, preload Manjari ml 400/700 (+ latin 400 in English) and NSM ml 400 on chapter pages.
    Local prod build: home 5 font files 162 KB, chapter 7 files 145 KB. Removed 5 @fontsource packages.
    Note: English text is now Manjari Latin; its bold is lighter than Hanken's. Malayalam is unchanged.
  - [x] getSession cache() (done in Phase 2)
  - [x] Knip dead code (owner yes, 22 Dec): removed StoryList, sample mode (lib/demo.ts, SampleNote, /setup page and the DEMO_* branches),
    unused exports (listStories, PAGE_SIZE, cover-art hash/MOTIFS/contrast). Unconfigured DB now answers 503 instead of /setup.
  - [x] translate="no" on logo, story + chapter titles, pen names and chapter text (Chrome translate turned ഇതൾ into "Petal"); UI text stays translatable.
- [x] Phase 4: `0011_home.sql` (PGlite 55/55 PASS; owner ran it 22 Dec; live check 12/12: tables, settings, anon refused 42501 on private RPCs)
  - home_banners (admin aal2 write, live ones public; link/image must be `/path` or https), daily_reads (own rows only,
    service-role writes via record_daily_read; demo + writer-own reads skipped; logged-in readers only, owner OK 22 Dec),
    trending_stories / story_read_counts / my_streak (counts only), reading_progress via save_progress(), settings home_moods + home_spotlight.
  - month_report output identical before/after 0011 (money still from public.reads only).
- [x] Phase 5: new home (22 Dec, local commits 1787fb4, 1604049, b0aee86; not pushed)
  - 5.1 read counter (`record_daily_read` + `save_progress` in getChapter), catalogue moved to `/stories` (old `/?tab=` links redirect), `/store` placeholder, bottom nav കഥകൾ · എഴുത്തുകാർ · കട · എഴുതുക.
  - 5.2 home (`app/page.tsx`, `lib/home.ts`, `components/home/*`): slider → continue + streak (hidden at 0) + genre chips → moods
    → ഇപ്പോൾ ട്രെൻഡിങ് (trending_stories 2 days, topped up by members' reads then newest) → ടോപ്പ് 10 (7 days) + writer of the week
    → genre shelves (≤3, genres with ≥4 stories) → membership band (hidden for members). Print promo, store and bookmark hidden.
    All shared data cached 60 s under tag "home"; admin saves call updateTag("home").
  - Covers without an upload use the 8 painted scenes in `public/art/*.v1.svg` (c2pa metadata stripped: 85 KB → 20 KB total, immutable cache);
    scene picked from genre + title (`lib/scenes.ts`); title stays HTML (translate="no").
  - 5.3 slider (`HomeSlider.tsx`, no library): 6 s autoplay, pause on hover/focus/touch, swipe, arrows, progress bars, only the visible slide
    is focusable (inert). Reduced motion: no autoplay, no animation (checked). Rain only on rain slides. With no live banner:
    ഇന്നത്തെ കഥ (top trending, rain) + featured + membership (not for members) + for writers.
  - 5.4 `/admin/banners` (add/edit, picture → 2:3 600×900 webp uploaded by the admin's browser to covers/banners/, server accepts only that folder;
    order ↑↓, on/off, IST start/end, preview, delete with confirm tick) and Settings → Home page (8 mood slots: genre or /link + picture; writer of the week + note).
    Learned: the design HTML needs its template runtime; compare against `docs/design/home-final.png`. Sheets in `docs/design/after/p5/`.
  - Known: a picture uploaded and then not saved stays in covers/banners/ (small; clean up later if needed).
- [x] Overnight 22–23 Dec (report: `docs/OVERNIGHT.md`): Aa colour fix, keyboard-only focus ring, smaller mobile slider, mobile Top 10 = 5,
  `0012_avatars.sql` (written, PGlite 41/41, NOT run yet) + desk picture upload/crop + admin Remove photo, header fits 320–375px,
  skip link, pay errors in ml/en. Role tests (visitor/reader/member/writer/admin/tester) with screenshots in `docs/design/after/p6/`.
  Learned: demo accounts cannot test streak/follow/payment by design; Chrome CDP Enter needs `text: "\r"`; offline/SW only in production build.
  Open: trust pages + robots/sitemap (high), loading.tsx, writer story stats UI, monetization apply, writer interest form.
- [x] 0012_avatars.sql run live by the owner (22 Dec); bucket + column checked read-only.
- [x] Site-wide theme (22 Dec): one theme setting (Auto/Paper/Sepia/Night + members' Mint/Blue night) for every page.
  Shared `ThemePicker` in the header palette (Theme > Colour > Language) and reader "Aa"; both stay in step via the
  `thaal:prefs` event. Theme also saved on the account (`reader_prefs.theme`, no SQL needed). `ThemeGuard` in the header:
  members' extras go back to defaults for a logged-in non-member or when the admin switches them off; logged-out keeps the
  device choice. Contrast 6 themes × 5 colours: 0 fails (sepia `ok` darkened to #256148). Screenshots `docs/design/after/themes/`.
- [x] Phone OTP login (22 Dec; tested end to end with the owner's Supabase test numbers): phone OTP is the ONLY
  reader/writer login (admin stays password + 2FA). Number (+91 fixed, 0/+91/spaces stripped, 6-9 start) → 6 boxes
  (one-time-code autofill, paste, auto-verify, 60s resend, ml/en errors) → once for new accounts: name + contact email.
  Contact email = `profiles.contact_email` (0013, written, PGlite 25/25, NOT run yet), never `auth.users.email`
  (that would send a confirmation mail and become a login). Account page shows/edits it; Razorpay checkout prefill.
  Older email accounts: Admin → Users → "Set phone" (auth.admin.updateUserById phone_confirm, refused if another
  account has the number, logged masked in `admin_actions`, no log = no change). Numbers only masked, never in URLs/logs.
  New user detection: profile "Reader" + no `name_set` metadata. Before 0013 runs, the name still saves (email skipped).
  Learned: Supabase `/auth/v1/settings` `external.phone` shows whether the provider is really on; `el.click()` in CDP
  tests does not move focus; moving focus to a heading on step change stole the OTP box focus (removed).
- [x] Bugs: one "next" at chapter end; mobile install card one line, only after scrolling past the first screen.
- [x] Phase 6: loading.tsx skeletons (home, stories, story, chapter, writers, desk, admin); cover maker also uploads a
  300×450 copy (`-t.sm.`) used via srcset (older covers unchanged); story cover + first slide load eagerly;
  updateTag("home") on story/chapter save/delete and cover change. Slow 3G (375, 50 KB/s, 400 ms): home LCP 8.4 s → 1.9 s
  (first-screen mood art was lazy behind two 62 KB font preloads; now high priority, bold font not preloaded).
  Still heavy: ~150 KB JS + ~190 KB fonts per first visit (load ~8.5 s on that network).
