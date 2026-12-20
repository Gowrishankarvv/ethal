# Deploy checklist (Vercel)

Target: **Vercel**, VPS alla. Ippo **Hobby (free)** beta/testing-nu mathram: Razorpay TEST mode, sharikkulla panam illa.
Hobby non-commercial aanu, athukondu **live Razorpay keys / public launch-nu munpu Pro** (spend limit vechu).

## A. Beta deploy (Hobby)
- [ ] GitHub-il **private** repo, code push. `.env*` git-il pokilla (`.gitignore` check), `.env.example` mathram.
      Project root-ile `.env.local.bak` git-il pokilla, pakshe venda enkil ningal thanne delete cheyyuka.
- [ ] vercel.com → Add New → Project → repo import. Framework: Next.js (auto).
- [ ] Settings → Functions → Region: **Mumbai (bom1)**.
- [ ] Settings → Environment Variables (Production + Preview). Values `.env.local`-il ninnu ningal thanne paste cheyyuka:
      `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
      `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (test keys), `NEXT_PUBLIC_PHONE_LOGIN=0`,
      `NEXT_PUBLIC_ROOT_DOMAIN` (domain kittumbol mathram).
      **`SEND_SMS_HOOK_SECRET`-nu `.env.local`-ile value copy cheyyaruthu.** Athu local test-nu vendi mathram ulla value aanu. Sharikkulla secret Supabase tharum (WHATSAPP_SETUP.md step 8).
- [ ] Deploy → `https://<project>.vercel.app` open aakanam, `/setup`-il "Database: connected · Payments: on".
- [ ] Supabase → Auth → URL Configuration: Site URL = live URL; Redirect URLs-il `https://<project>.vercel.app/**`
      um preview-kku `https://*-<team>.vercel.app/**` um add cheyyuka.
- [ ] Login (email) → `/admin` work aakanam.
- [ ] Razorpay test webhook: Dashboard (Test mode) → Webhooks → `https://<url>/api/payments/webhook`,
      events `payment.captured`, `payment.failed`, secret → Vercel `RAZORPAY_WEBHOOK_SECRET` → Redeploy.
- [ ] WhatsApp login: `docs/WHATSAPP_SETUP.md` muzhuvan.

## B. Domain
- [ ] Domain vaangi Vercel → Settings → Domains: `<domain>`, `www.<domain>`, `write.<domain>`, `admin.<domain>`.
- [ ] `NEXT_PUBLIC_ROOT_DOMAIN=<domain>` → Redeploy. (Login cookie 3 subdomains-ilum share aakum.)
- [ ] Supabase Redirect URLs: `https://<domain>/**`, `https://*.<domain>/**`. Site URL = `https://<domain>`.
- [ ] Supabase Send SMS hook URL `https://<domain>/api/auth/sms-hook`-ilekku maattuka.
- [ ] Resend: domain verify (DNS records), Supabase → Auth → SMTP → Resend, sender `login@<domain>`.
      Email templates-il `{{ .Token }}` (Magic Link + Confirm signup).

## C. Live payments-nu munpu (ellam tick aakanam)
- [ ] **Vercel Pro** + spend limit (Settings → Billing).
- [ ] `docs/PLAN.md`-ile **Launch blockers** ellam tick aayi.
- [ ] Razorpay live activation (Terms / Privacy / Refund / Contact pages live aayirikkanam).
- [ ] Live keys Vercel Production-il mathram (Preview-il test keys thanne). Live webhook + puthiya secret.
- [ ] Oru ₹49 live payment ningal thanne cheythu, refund cheythu test cheyyuka.
- [ ] Demo data clear: `npx tsx --env-file=.env.local scripts/clear-demo.ts`.

## D. Launch-nu shesham
- [ ] Uptime monitor (UptimeRobot / Better Stack): home page `https://<domain>/` check cheyyuka.
- [ ] Vercel Analytics on, error monitoring (Sentry) on.
- [ ] Supabase daily backups (Pro plan) / weekly manual export.
