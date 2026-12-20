# WhatsApp login setup (Meta + Supabase + Vercel)

Code ready aanu (`/api/auth/sms-hook`, `lib/whatsapp.ts`). Ithu on aakkan ningal cheyyendathu ithaanu.
**Order pole thanne cheyyuka.** Token, secret okke **Vercel-il mathram** idanam: chat-il, WhatsApp-il, git-il idaruthu.

Flow: reader number type cheyyunnu → Supabase code undaakkunnu → Supabase "Send SMS" hook →
`https://<domain>/api/auth/sms-hook` → signature check → rate limit (3 / 10 min, 10 / day) → Meta WhatsApp →
reader-nu "Copy code" button ulla message.

---

## 0. Munpu venda kaaryangal
- [ ] Site Vercel-il deploy aayirikkanam, public HTTPS URL venam (localhost-ilekku Supabase hook varilla).
      Hobby plan mathi testing-nu. Domain illenkil `https://<project>.vercel.app` use cheyyaam.
- [ ] Supabase SQL Editor-il `supabase/migrations/0002_otp_rate_limit.sql` run cheyyuka
      (rate limit table). **Ithu illenkil WhatsApp code pokilla** (safety: limit illathe panam pokaathirikkan).

## 1. Meta Business account
1. https://business.facebook.com → **Create account** (business name: Thaal / ningalude company name).
2. **Business verification** (Settings → Business info → Start verification): GST/udyam/company documents.
   Verify aakunnathinu munpum test cheyyaam, pakshe daily limit kuravaayirikkum. Launch-nu munpu verify cheyyuka.

## 2. App + WhatsApp
1. https://developers.facebook.com → **My Apps → Create App** → use case **"Other" → type "Business"**.
2. App name: `Thaal Login`. Business account select cheyyuka.
3. App dashboard-il **WhatsApp → Set up**.
4. **API Setup** page-il Meta oru **free test number** tharum. Aadyam athu vechu test cheyyaam:
   "To" list-il ningalude WhatsApp number add cheyyuka (max 5 numbers), OTP vannu verify cheyyuka.

## 3. Sharikkulla phone number (launch-nu)
1. **WhatsApp app-il illaatha** oru puthiya number venam (sim/landline okke pattum; WhatsApp-il ullathaanenkil
   aadyam aa number-il ninnu WhatsApp account delete cheyyanam).
2. WhatsApp Manager → **Phone numbers → Add phone number** → display name **"Thaal"** → SMS/call vazhi verify.
3. Display name approval-nu kurachu samayam edukkum. Approve aayaal "Thaal" ennu message-il kaanum.
4. **Phone number ID** copy cheyyuka (API Setup page-il, number-nte thaazhe). Ithu `WHATSAPP_PHONE_NUMBER_ID`.

## 4. Template (OTP message)
1. WhatsApp Manager → **Message templates → Create template**.
2. Category: **Authentication** (Marketing / Utility alla).
3. Name: `thaal_otp` (exact, small letters). Language: **English**.
4. Code delivery: **Copy code** button. "Add security recommendation" tick cheyyaam. Expiry: 10 minutes.
5. Submit. Authentication templates saadharana minutes-il approve aakum.
   Vere peru/language aanenkil `WHATSAPP_TEMPLATE_NAME` / `WHATSAPP_TEMPLATE_LANG` maattuka.

## 5. Permanent token (24 hour token use cheyyaruthu)
1. business.facebook.com → **Settings → Users → System users → Add** → name `thaal-server`, role **Admin**.
2. **Assign assets**: Apps → `Thaal Login` (Full control); WhatsApp accounts → ningalude WABA (Full control).
3. **Generate new token** → app `Thaal Login` → expiry **Never** → permissions:
   `whatsapp_business_messaging`, `whatsapp_business_management` → Generate.
4. Token **orikkal mathrame kaanikkoo**. Nere Vercel-il paste cheyyuka (step 7). Evideyum save cheythu vekkaruthu.

## 6. Payment method
WhatsApp Manager → **Payment methods / Billing** → card add cheyyuka.
Authentication message India-il ekadesham **₹0.10–0.15 per message** (approx; Meta pricing page-il current rate nokkuka).
Rate limit kaaranam oru number-nu divasam max 10 codes, athukondu chilavu control-il nilkkum.

## 7. Vercel env vars
Vercel → Project → **Settings → Environment Variables** (Production + Preview):

| Name | Value |
|---|---|
| `WHATSAPP_TOKEN` | Step 5 token |
| `WHATSAPP_PHONE_NUMBER_ID` | Step 3 (testing-nu test number-nte ID) |
| `WHATSAPP_TEMPLATE_NAME` | `thaal_otp` |
| `WHATSAPP_TEMPLATE_LANG` | `en` |
| `SEND_SMS_HOOK_SECRET` | Step 8-il Supabase tharunnath (`v1,whsec_...`) |
| `NEXT_PUBLIC_PHONE_LOGIN` | `0` ippo; step 9-il `1` |

Env maattiyaal **Redeploy** cheyyanam (Deployments → ⋯ → Redeploy).

## 8. Supabase
1. Authentication → **Sign In / Providers → Phone → Enable**. SMS provider onnum select cheyyenda (hook aanu ayakkunnath).
2. Authentication → **Auth Hooks → Add hook → Send SMS hook** → type **HTTPS** →
   URL: `https://<domain>/api/auth/sms-hook` → **Generate secret** → secret copy cheythu Vercel-il
   `SEND_SMS_HOOK_SECRET` aayi idunnu → hook **Enable** → Save.
3. Authentication → **Rate Limits**: "SMS messages" limit nokkuka (project total per hour). Launch-nu munpu
   pratheekshikkunna logins anusarichu koottuka. Nammude per-number limit (3 / 10 min) athinu purame aanu.

## 9. On aakkal + test
1. Vercel-il `NEXT_PUBLIC_PHONE_LOGIN=1` → Redeploy.
2. `/login` → ningalude number → WhatsApp-il code varanam → login.
3. Oru number-il 4 thavana "Send code" → 4-aamath "Too many codes" ennu varanam.
4. Vercel → Logs-il `/api/auth/sms-hook` nokkuka. Code-um full number-um log-il **undaakaruthu** (last 4 digits mathram).

## Prashnangal vannaal
| Kaanunnath | Karanam |
|---|---|
| "WhatsApp login is not available right now" | 0002 migration run cheythittilla, allenkil Supabase down |
| "Could not send the WhatsApp code" | Token / phone number ID / template name thettu, allenkil billing illa. Vercel logs-il `meta_<status>` nokkuka |
| Supabase "Invalid signature" / hook error | `SEND_SMS_HOOK_SECRET` Supabase-ile secret-um Vercel-ile value-um match alla, allenkil redeploy cheythilla |
| Test number-il message varunnilla | "To" list-il ningalude number add cheythu verify cheythittilla |

Plain SMS ippo illa (India-il DLT registration venam). WhatsApp illaathavarkku email login und.
