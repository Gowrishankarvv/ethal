# Thaal (താൾ): Malayalam reading platform

Readers read the first chapters free; ₹49 membership opens every premium chapter.
Membership money (minus the platform %) is split among writers by members' premium chapter reads each month.

## Run locally
    npm install
    npm run dev        # http://localhost:3000 (sample stories until Supabase is connected)

## Connect the database
1. Create a new Supabase project. Copy `.env.example` to `.env.local` and fill the Supabase keys.
2. Run each file in `supabase/migrations/` in order in the Supabase SQL Editor (do NOT use `supabase db push`).
3. Log in on the site once with your email, then in Supabase SQL editor:
       update profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR@EMAIL');
4. Admin page → add writers (each writer logs in once first).

## Payments (Razorpay)
Add `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`. After deploying, add a webhook in Razorpay
(`https://YOUR-DOMAIN/api/payments/webhook`, events: payment.captured, payment.failed) and put its secret in `RAZORPAY_WEBHOOK_SECRET`.

## Where things are
- Reader: `app/page.tsx`, `app/s/[slug]`, `app/w/[slug]`, `app/membership`
- Writer desk: `app/write`
- Super admin (revenue, split, payouts, writers, price, platform %): `app/admin`
- Database + rules: `supabase/migrations/0001_init.sql` (premium text is protected in the database)
- Brand name: `lib/config.ts`
