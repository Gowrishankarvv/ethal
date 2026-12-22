# Overnight report (22–23 Dec 2026)

Ellaam localhost-il maathram. **Push cheythittilla, SQL run cheythittilla, data delete/maattiyittilla, real payment illa.**
Demo accounts (`@thaal.invalid`) maathram use cheythu. Oro fix-num kazhinju: `tsc` + `npm run build` + demotest (36/36) → commit.

Screenshots: `docs/design/after/p6/` (role folders). Test logs: `docs/design/after/p6/logs/`.
Commit cheythittilla (munpathe pole ningal nokkanam).

---

## 1. Fixes cheythathu (commits)

| Commit | Enthu |
|---|---|
| `40d0033` | **A1** Reader "Aa": colour maattiyittu theme/size maattumbol colour "Ithal"-ilekku thirichu pokunnathu fix. Panel ippol oro maattathinum saved prefs-il ninnu merge cheyyunnu. Colour = buttons, links, margin vara maathram (background maarunnilla: 9 theme × accent combos check cheythu). Colour-inu thaazhe oru hint line (ml + en). |
| `40d0033` | **A2** Logo / "Aa" click cheyyumbol dark box: mouse/touch-inu focus ring illa, Tab/arrow keys-inu maathram. Tap highlight-um maatti. (Keyboard-il ring undu: test cheythu.) |
| `40d0033` | **A3** Mobile banner design pole: text idathu, cheriya cover valathu, uyaram 464 → 280px. 375px first screen-il banner + chips + moods title kaanam. Mobile-il arrows illa (swipe + dots). |
| `40d0033` | **A4** Mobile Top 10: 5 ennam + "എല്ലാം കാണുക". Desktop 10. |
| `3dca4ff` | **A5** `supabase/migrations/0012_avatars.sql` (**run cheythittilla**) + writer profile picture: desk-il upload, square crop (drag + zoom) → 400×400 webp, remove. Admin → Writers-il "Remove photo". Kaanikkunnathu: writer cards, writer page, story byline, home spotlight (ellaam `Avatar` component). PGlite 0001→0012: **41/41 PASS**. |
| `9fac291` | `/stories?genre=romance` heading "പ്രണയം · 2" (munpu "എല്ലാ കഥകളും"); `?page=99` pole range-inu purathulla page → page 1. Aa panel cheriya phone-il ullil scroll aakum. |
| `b1aea41` | Membership pay button error ippol reader-inte bhaashayil (demo refusal, payments off; login illenkil login-ilekku). Munpu English maathram. |
| `dfc08b2` | Demo writer-inu desk-il picture upload button-nu pakaram "Demo account" note (storage-ilekku call pokilla). |
| `f8a2079` | Keyboard users-inu "ഉള്ളടക്കത്തിലേക്ക് പോകൂ / Skip to content" link. |
| `c11ec88` | Chapter page-ile "next chapter" title-inu `translate="no"` (prev-inu undaayirunnu, next-inu illaayirunnu). |
| `0dacf06` | **Mobile header**: 375px ml-il palette icon right edge-il murinju pokunnundaayirunnu (visitor). Ippol 320/360/375 × ml/en × visitor/reader/writer ellaam othungunnu (18/18). 340px-il thaazhe palette `/account`-il maathram. PWA card 400px-il thaazhe icon illaathe (text-inu sthalam). |

---

## 2. Role-wise

### Puthiya visitor (login illa)
Screenshots: `p6/visitor/` (375 ml paper, 1280 en night, 375 en sepia, 1280 ml paper)

**Nannaayi:**
- Home → "വായിച്ചു തുടങ്ങൂ" → story page → chapter 1 → 2 → chapter 3 lock: ellaam 2 click-il.
- Lock text clear aanu: "ഈ അധ്യായം അംഗങ്ങൾക്ക് മാത്രം · മാസം ₹49… നിങ്ങളുടെ വായന എഴുത്തുകാർക്ക് വരുമാനമാകും", pinne "₹49-ന് അംഗമാകൂ", "അംഗമാണോ? ലോഗിൻ".
- Join → `/membership?next=…` (free vs member table, "70% എഴുത്തുകാർക്ക്", "ഓട്ടോ-റിന്യൂ ഇല്ല") → "ചേരാൻ ലോഗിൻ ചെയ്യൂ" → `/login?next=…`. Back to the same chapter after login. Evideyum kudungunnilla.
- Console errors illa, overflow illa.

**Prashnam:**
- Lock page-il "next chapter" valiya dark button-um undu, athum locked aakaam. Cheriya confusion. Design decision, list-il ezhuthi.

### Reader (demo login)
Screenshots: `p6/reader/`

**Nannaayi:**
- Login page: 6-digit code + demo buttons clear. Thettaaya email browser thanne thadayunnu.
- Demo reader login → home.
- Aa panel: sepia + plum + manjari + size orumichu nilkkunnu (fix-inu shesham), Esc-il close aakum, reload-inu shesham nilkkunnu.
- Continue reading home-il varunnu.
- Follow amarthumbol ml/en-il "Demo account" message.
- Search "മഴ" → 2 kathakal; result illenkil "…ഒന്നും കിട്ടിയില്ല ← എല്ലാ കഥകളും".
- `/stories` tabs + genre + pages shari.

**Test cheyyaan pattaathathu (design kaaranam):**
- Streak: demo accounts count cheyyilla (0011 rule), athukondu 0 → hidden.
- Real follow: demo-kku refuse.
- Real OTP mail: puthiya aal-inu mail pokum, athukondu cheythilla.
- Ithellaam ningalude sontham account-il raavile 2 minute-il nokkaam (section 5).

### Member (demo)
Screenshots: `p6/member/`

**Nannaayi:**
- Member-inu header-il Join illa, membership slide illa, membership band illa (3/3).
- Premium chapter open aakum. Aa panel-il lock illa.
- `/membership` page: "നിങ്ങൾ അംഗമാണ്, … 2027 ജനുവരി 20 വരെ" + "₹49-ന് 30 ദിവസം കൂടി". `/account` validity kaanikkunnu.
- Demo reader "pay" amarthiyaal: ippol ml-il "ഡെമോ അക്കൗണ്ടിൽ പണമടയ്ക്കൽ ഇല്ല…". Razorpay order undaakkunnilla.

**Test cheyyaan pattaathathu:**
- Razorpay test checkout + success: demo account-inu payment off aanu (by design). Sontham account-il test card vechu cheyyanam (section 5).

### Writer (demo)
Screenshots: `p6/writer/`

**Nannaayi:**
- `/become-a-writer` 3 steps clear.
- Demo writer → `/write` desk: stats, monetization progress bars (0/100 followers, 5/5 chapters, 1/30 days).
- Story editor-um chapter editor-um overflow illa.
- Cover maker (demo-kku PNG download maathram).
- New story / save → ml/en "Demo account" message.
- Avatar: photo pick → round crop canvas (drag + zoom) kaanunnu (`04_avatar_crop`). Ippol demo-kku upload button-inu pakaram note.

**Prashnam:**
- `story_read_counts` (0011) UI-il evideyum illa: writer-inu per-story daily readers graph illa. Desk-il "ee maasathe premium reads" maathram.
- Monetization "Apply" button illa ("അപേക്ഷ ഉടൻ വരും").
- Become-a-writer: "invite maathram, login cheyyoo" ennu parayunnu, pakshe login cheythaal pinne onnum sambhavikkunnilla (contact / apply form illa).
- Cover maker preview pazhaya canvas design aanu; upload illaathavarkku vaayanakkar kaanunnathu puthiya painted scene. Randum vere vere.

### Admin (live login illa, code + PGlite maathram)
Logs: `p6/logs/admin_http.log`, `pglite_admin.log`, `pglite_0012.log`. Screenshots: `p6/admin/kept_out_*`

- **Code:** ella admin page-um server action-um `requireRole(["admin"])` vechu thudangunnu (script vechu ellaam check cheythu, missing 0). Banner writes admin-inte sontham session vazhi (RLS-um check cheyyum).
- **HTTP (44/44 PASS):**
  - Login illaathe 11 admin URL-um → `/admin/login`.
  - Demo reader / member / writer → home-ilekku thirichu vidunnu, admin content onnum kaanilla.
- **PGlite (0001→0012), 34 checks, ellaam PASS:**
  - settings: reader-um 2FA illaatha admin-um maattaan pattilla.
  - payouts: writer sontham maathram kaanum; reader-inu onnum illa; add cheyyaan 2FA admin maathram.
  - payments: sontham maathram.
  - month_report: reader 0 rows, writer sontham row maathram, anon refused.
  - banners: anon live maathram kaanum. `//evil.com`, `javascript:`, `http://` links refuse cheyyum. writer / anon / 2FA illaatha admin-inu add, edit, delete pattilla.
  - Role escalation pattilla; `payout_upi` vaayikkaan pattilla.
- Admin UI screenshots ningal raavile edukkanam (banners, settings home page, writers "Remove photo").

### Tester
Logs: `p6/logs/crawl.log`, `matrix.out`, `behave.log`, `prod.log2`. Screenshots: `p6/tester/`, `p6/tester/matrix/`

**Nannaayi:**
- **Broken links:** 76 pages crawl cheythu, broken onnumilla.
- **Overflow:** 17 pages × 7 combos (360/375/390/440/1280 × ml/en × paper/night/sepia), onnumilla.
- **Header:** 18/18 (fix-inu shesham).
- **Back / refresh:** back button chapter → story shari; scroll position ~thirichu varunnu; refresh-il error illa.
- **Keyboard:** ella stop-ilum focus ring undu; hidden slide-il focus pokilla; slider Next Enter-il work cheyyum. Skip link puthiyathaayi cherthu.
- **Slow 3G (production build):** chapter text ~2.6s-il, home ~4.8s-il.
- **Offline (production):** nammude offline/cache page varum; munpu vaayicha chapter offline-ilum vaayikkaam.
- **translate="no":** story titles, pen names, chapter text ellaam shari. Next-chapter title fix cheythu.
- **Empty states:** 404, `/w/nobody-here`, `/genre/kids` (0), `/store`, search no result: ellaam friendly text + link.

**Console errors:** 404 page-il maathram dev-mode React warning ("Encountered a script tag…", theme script kaaranam). Page shariyaayi work cheyyum; production-il ee warning illa.

---

## 3. Fix cheyyaatha bugs / karyangal

| Priority | Enthu | Evide |
|---|---|---|
| **High** | Terms, Privacy, Refund & Cancellation, Contact pages illa. Razorpay live activation-inu venam; trust-inum. (Stage 5) | footer / routes |
| **High** | `robots.txt` + `sitemap.xml` illa (404). Launch-inu munpu venam. (Stage 6) | `/robots.txt` |
| Medium | Story/page maarumbol loading feedback illa (`loading.tsx` illa). Slow network-il pazhaya page nilkkum. Phase 6-il plan cheythathu. | ella routes |
| Medium | Writer-inu per-story daily readers graph illa. `story_read_counts` (0011) ready aanu, UI maathram venam. | `/write/[id]` |
| Medium | Monetization "Apply" flow illa ("ഉടൻ വരും"). CLAUDE.md-il plan undu. | writer desk |
| Medium | Become-a-writer: login-inu shesham next step illa (invite request / contact form illa). Puthiya writers vazhi kaanilla. | `/become-a-writer` |
| Medium | Banner picture upload cheythittu save cheythillenkil file `covers/banners/`-il baakki kidakkum. | admin banners |
| Low | Lock page-il next (locked) chapter-inu valiya dark button. Lock-inu shesham "അടുത്ത സൗജന്യ കഥ" pole vere vazhi aakaam. | `/s/…/[n]` locked |
| Low | 404-il dev-only React "script tag" warning (theme no-flash script). Production-il illa. | `app/layout.tsx` |
| Low | Cover maker preview (pazhaya canvas style) vs puthiya painted scenes: randum orupole alla. | `/write/[id]` |
| Low | Genre empty state ("ഇവിടെ കഥകളൊന്നുമില്ല") mattu genres-ilekku link kodukkunnilla. | `/genre/[slug]` |
| Low | 320–340px phones-il header-il palette illa (`/account`-il undu). | header |
| Info | Streak, real follow, real payment, real OTP: demo accounts-il design kaaranam test cheyyaan pattilla. | – |

---

## 4. CEO view (suggestions maathram, text maattiyittilla)

**10 second test: "ithu enthaanu, enthinu ₹49?"**
- Home first screen (mobile): logo, "അംഗമാകൂ ₹49", oru kathayude slide. Pakshe "**Malayalam kathakal vaayikkaanulla sthalam**" ennu parayunna oru line first screen-il illa. Tagline footer-il maathram aanu.
  - **Suggestion:** logout aaya puthiya visitor-inu first slide aayi oru intro slide: "പുതിയ മലയാളം കഥകൾ. ആദ്യ അധ്യായങ്ങൾ സൗജന്യം. മാസം ₹49-ന് എല്ലാം." Allenkil header-inu thaazhe oru cheriya line.
- **₹49 enthinu:**
  - Lock page-um membership page-um clear aanu (free vs member table, auto-renew illa).
  - Pakshe home-il membership slide 2-aamathaanu (6s kazhinju), band page-inte thaazhe aanu.
- **Trust (writers-inu panam kittunnu):**
  - "70% എഴുത്തുകാർക്ക്" membership page-il maathram undu.
  - Home band-il "എഴുത്തുകാർക്ക് നേരിട്ട് വരുമാനം" ennu maathram, % illa.
  - **Suggestion:** home band-ilum lock page-ilum "₹49-ൽ ₹34 എഴുത്തുകാർക്ക്" pole oru concrete number.
  - Writer mukhangal (photos, 0012-inu shesham) home-il kaanikkunnathu trust koottum.
- **Trust pages:** Contact / Refund / Privacy illaathathu puthiya aal pay cheyyaan madikkum. Launch-inu munpu venam.
- **Vila wording orupole aakkanam:**
  - "മാസം ₹49" (home) vs "₹49 / 30 ദിവസം" (membership).
  - Randum shariyaanu, pakshe "30 ദിവസം, ഓട്ടോ-റിന്യൂ ഇല്ല" ennathu home band-il koodi undenkil "subscription trap" pedi maarum.
- **Writers-inu:**
  - "എഴുതുക" tab → become-a-writer → "invite maathram". Ippol puthiya writers-ine kittaan vazhi illa.
  - **Suggestion:** oru simple "interest form" (pen name, sample link, WhatsApp/email). Admin-il list.

---

## 5. Njan (Gowrishankar) raavile cheyyendathu

1. **0012 run cheyyuka:** `supabase/migrations/0012_avatars.sql` Supabase SQL Editor-il.
   - Idempotent aanu, randu thavana run cheythaalum prashnamilla. PGlite-il 41/41 PASS.
   - Run cheyyunnathu: `avatars` bucket (1 MB, webp/png/jpeg), writer-inte sontham folder rules, `avatar_url` guard.
   - "Success. No rows returned" ennu kaanum.
2. **Admin live test** (ningalude admin login vechu), screenshots ayakkuka:
   - Banners: picture-ode oru test banner add cheythu "Show on home" → home nokkuka → off / delete cheyyuka.
   - Settings → Home page: oru mood maattuka + writer of the week select cheyyuka → home.
   - Writers: (0012-inu shesham) ningalude writer account-il desk-il photo idu → writers page / story page / home spotlight-il kaanunnundo → Admin → Writers → "Remove photo".
3. **Sontham account-il 5 minute test** (demo-kku pattaathathu):
   - Oru katha vaayikkuka → naale streak 1 kaanum.
   - Follow cheyyuka.
   - `/membership` → Razorpay **test** card (TEST mode maathram) → member aakunnundo, slide / band hide aakunnundo.
4. **Nokkuka:** screenshots `docs/design/after/p6/`. Commit venamenkil parayuka (ippol untracked).
5. **Push:** ellaam OK aanenkil "push cheyyu" ennu parayuka.
   - 22 local commits undu (Phase 3–5 + ee raathri), origin/main-inu munpe.
   - Push-inu munpu secrets check njan veendum cheyyum.
6. **Decide:** section 3 / 4-ile Medium items-il ethu aadyam (njan suggest cheyyunnathu: trust pages + loading skeletons + writer interest form).
