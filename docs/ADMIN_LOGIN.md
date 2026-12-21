# Super admin login (password + 2-step code)

The Admin Console has its own login at **/admin/login**: email + password, then a 6-digit code from an
authenticator app (Google Authenticator, Authy, 1Password…). The reader login (/login) never shows a password.

- Without the 2-step code an admin is treated as a normal user, in the app **and** in the database
  (`is_admin()` needs an `aal2` session since 0007).
- 5 wrong tries for one email or one IP in 15 minutes locks the admin login for 15 minutes.
- Every try is logged (time, email, IP, step, result): **Admin Console → Security**.

## First-time set-up (owner, once)

1. Supabase dashboard → Authentication → **Multi-Factor** (or Sign In / Providers → MFA): make sure **TOTP** is enabled
   (it is on by default).
2. SQL Editor → run `supabase/migrations/0007_admin_auth.sql` → "Success".
3. Set your password (typed hidden, at least 12 characters, never shown or saved anywhere else):

   ```
   npx tsx --env-file=.env.local scripts/set-admin-password.ts <your admin email>
   ```
   (In Claude Code: type it with `!` in front so it runs in your own terminal.)
4. Open `https://<site>/admin/login` → email + password → scan the QR code with your authenticator app →
   type the 6-digit code. From now on: password + code every time.
5. Keep a copy of the text key shown under the QR code (e.g. in a password manager) so you can add the app on a new phone.

## Lost phone / authenticator app (recovery)

Run these in the Supabase **SQL Editor** (it runs as the database owner, so it works even when you are locked out).
Replace the email with yours.

```sql
-- 1. remove the 2-step app from your admin account (you will scan a new QR code at the next login)
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'you@example.com');

-- 2. (if you are also locked out by wrong tries) clear the recent failed tries
delete from public.admin_login_attempts
where email = 'you@example.com' and ok = false and at > now() - interval '1 hour';
```

Then open /admin/login again: password → new QR code → code.

## Forgot the password

Run `scripts/set-admin-password.ts` again (step 3). It changes only the password; the 2-step app stays.

## Never

- Never send the password, the QR code or the text key in chat, mail or WhatsApp.
- Never turn off the 2-step check to "make it easier": use the recovery steps above.
