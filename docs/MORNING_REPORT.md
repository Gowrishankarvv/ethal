# Morning report: 2026-12-21 (night work)

Good morning Gowrishankar. Ningal paranja order-il (1 → 2 → 4 → 6 → 3) ellaa sections-um theernnu. Oro section-um:
- `npx tsc --noEmit` + `npm run build` pass aayi.
- 360/375/390/440/1280px-il check cheythu. Sideways scroll 0, console errors 0, light + night.
- Oro section-inum oru git commit undu. Push cheythittilla.

## ⚠️ Aadyam ithu vaayikku: scale test data
"700 fake writers create cheyyaruthu" enna ningalude rathri message ethunnathinu **munpu thanne** njan athu create cheythirunnu. Athinu kaaranam, ningalude munpathe Section 2 approval-il "Scale test venam: 700 fake writers + 1,200 stories" ennu undaayirunnu.

Ippol DB-il ullath:
- 700 writers (`demo.scale001…700@thaal.invalid`)
- 1,200 stories, 4,800 chapters (ellaam "(മാതൃക അധ്യായം)" mark ulla demo text)
- 3 demo readers-inte 410 premium reads

**Prashnam:** ee 410 reads December revenue split-il koodi kanakkaakkunnu. Athukondu ningalude yathaartha writers-inte "share" ippol /admin-ilum writer desk-ilum kuravaayi kaanikkunnu (udaa: ശ്രീനില ₹3.71). Delete cheythaal athu shariyaakum. Njan onnum delete cheythittilla.

**Clear cheyyunnathinu munpu oru fix venam.** `scripts/clear-demo.ts` 700+ ids orumichu `.in(...)`-il ayakkunnu. Athu URL limit kadannu fail aakaam. Ningal "clear-demo thodaruthu" ennu paranjathu kondu njan athu maattiyilla. Ningal OK paranjaal athu 100 ids veetham chunks-il ayakkunna reethiyil fix cheyyaam. Pinne `--dry-run` list kaanichu, ningalude "yes"-inu shesham mathram delete.

## Section-wise enthokke cheythu

### Section 1: Mobile bug (commit `930e4e3`, baseline-inte koode)
- Chapter/story page sideways scroll munpe fix aayirunnu.
- Ippol checker-um sharpen cheythu:
  - 1280px desktop width
  - console errors
  - `innerWidth` check (phone zoom-out pidikkaan)
  - 44px tap targets
  - `--dark`, `--full` screenshots

### Section 2: UI review fixes (commit `930e4e3`)
- **Reader:**
  - Hero: Malayalam main + English sub, "എഴുത്തുകാരാകാം" CTA.
  - Summary 17px, ink/85 contrast.
  - Generated notebook covers: genre anusarichu 5 layouts.
  - Cover grid with New/Popular tabs, genre chips, search, pagination (24/page).
  - Writers strip, /writers cards: avatar, followers, "2 കഥകൾ · 2 stories", pages.
  - Story page: cover, writer card, **Follow work aakunnu**.
  - Writer page, /become-a-writer, branded 404 + error page.
- **Mobile header:** logo + Join + account oru row-il; thaazhe tab bar (കഥകൾ / എഴുത്തുകാർ / തിരയുക / എഴുതുക / ഞാൻ).
- **Writer desk:**
  - Sontham desk mathram.
  - 4 stat cards: reads, share, followers, chapters.
  - Monetization progress bars (100 followers / 5 chapters / 30 days).
  - Cover cards: status, chapters, reads.
- **Admin Console:**
  - Side nav: Overview, Content, Writers, Applications, Reports, Orders, Payouts, Settings.
  - /admin/content: search, genre/status/monetized filters, sort, 25/page; view / edit / publish-unpublish / feature buttons.
  - /admin/writers + **"View as writer"** (read-only, UPI kaanikkilla).
  - Orders, Settings.
  - Applications/Reports/Payouts-il empty states.
  - /write-ile admin "all stories" list maattiyittundu.

### Section 4: Reader settings (commit `5265812`)
- Chapter page-il **"Aa"** button:
  - Text size 5 steps (ruled line gap-um koode valuthaakum).
  - Theme: ഫോൺ പോലെ (Auto) / താൾ / പഴയ താൾ (Sepia) / രാത്രി (Night).
  - Line spacing.
  - Font: Noto Serif / മഞ്ജരി.
- Settings `localStorage`-il save aakum. Paint-inu munpe apply aakunnathu kondu flash illa. Night mode site muzhuvanum varum.
- Reading progress line, "തുടർന്ന് വായിക്കാം" (home strip + story page button).
- Chapter page-il bottom bar hide cheythu (reading page clean aayirikkanam).
- Profile-il save cheyyaan `0005_reader.sql` venam (thaazhe).

### Section 6: PWA (commits `7439894`, `9324730`)
- Manifest: short name "താൾ", standalone. താ icon (192/512/maskable/Apple) undu.
- Service worker:
  - Static files mathram cache cheyyum.
  - **Pages / premium text orikkalum cache cheyyilla.** Test cheythu: cache-il `/offline` + icon mathram.
  - Offline aayaal "ഇന്റർനെറ്റ് ഇല്ല" page. Server off cheythu test cheythu.
- Install card:
  - Android-il install button, iPhone-il "Add to Home Screen" help.
  - Reader oru chapter vaayichathinu shesham mathram varum. Dismiss cheythaal 30 divasam kaanikkilla.
- `docs/MOBILE_QA.md`: release-inu munpulla checklist.

### Section 3: Pratilipi-style home (commit `246c6e9`)
- **ട്രെൻഡിങ്** top 10: rank, cover, title, writer, ഭാഗം, min, reads.
- **പുതിയ ഭാഗങ്ങൾ** strip ("ഭാഗം 4 · 2 ദിവസം മുമ്പ്").
- `/genre/[slug]` pages.
- Search ippol English web address ("velli") koodi match cheyyum.
- Chapter page:
  - Reading time.
  - Valiya "അടുത്ത ഭാഗം →" button.
  - Stars (ratings) flag-inu pinnil.
- Home sections 60 sec cache. Admin feature/unpublish cheythaal udane maarum. Home 1.45 s → 0.6 s.

## Ningalude CEO QA list (5 items): status
| # | Item | Status |
|---|---|---|
| 1 | Search icon placeholder overlap | ✅ Fixed. Root cause: `.field/.btn` CSS layer-inu purathaayirunnu, athukondu `pl-9` work aayilla. `@layer components`-il aakki. 360px-ilum check cheythu |
| 2 | /writers story count thettu + "1 stories" + redesign | ✅ DB-il ninnu correct count, "1 കഥ · 1 story" / "2 കഥകൾ · 2 stories", avatar + followers + count cards, pagination |
| 3 | Story page: cover, writer card, Follow | ✅ Browser-il click test: Follow → 1 follower → reload-inu shesham undu → Unfollow → 0 |
| 4 | Cover: title repeat venda, writer peru murinju pokaruthu, 4-5 layouts | ✅ Title + writer cover-il mathram, card-il genre/reads mathram. Vaakku naduvil break illa. 5 layouts: label, stripes, page, grid, band |
| 5 | NEXT_TASKS order thudaru + report | ✅ (ee report) |

## Tester aayi kandethiya bugs, fix cheythathu
1. Search icon overlap. Root cause CSS layer order. Ithe bug kondu `btn` padding utilities-um work aayirunnilla. Ellaam fix aayi.
2. Story page writer card-il peru "ശ്രീ…" aayi murinju, "Write r" pottal. Fixed.
3. Cover title vaakku naduvil murinju ("വെള്ളിമേ / ഘങ്ങളുടെ"). Fixed.
4. **/admin/content phone-il 637px wide aayi, page zoom-out aayi.** Table-ile `sr-only` labels scroll box-inu purathu chaadiyathu kondaanu. Pazhaya checker ithu pidichilla. Fixed. Checker-il `innerWidth` check add cheythu.
5. `month_report` admin session illaathe empty aanu (`is_admin()` check). "View as writer"-il admin session upayogikkunnu.
6. Night mode-il Join button contrast 3.3:1. Irunda red vechu 5.17:1 aakki. Ellaa themes-um ≥4.5:1 check cheythu.
7. Trending-il rank "10" randu varikalaayi murinju. Cheriya cover-il text kashanangal aayi. Fixed (thumbnail pattern mathram).
8. Install card aadyathe visit-il thanne content moodi. Ippol vaayichathinu shesham mathram.
9. favicon.ico 404 console-il. Fixed.
10. Tap targets <44px: logo, admin buttons, payout inputs, Log out. Fixed.
11. Reader settings-nu vendi admin nav `text-white` theme-aware aakki (`text-on-ink`).
12. Popular tab-ile 2 queries onninu pirake onnaayi odiyirunnu, ippol parallel.
13. Trending reading time-nu chapters-inte muzhuvan text fetch cheythirunnu (valiya novels-il MBs). `0005`-il `words` column. Athu varunnathu vare old way.

## Fix cheyyaan pattaathathu / maatti vechathu + kaaranam
- **Ratings (stars):** code ready, pakshe `ratings` table venam → `0005_reader.sql` run cheyyanam + `NEXT_PUBLIC_RATINGS=1`.
- **Reader settings profile sync:** `0005` venam. Ippol device-il mathram.
- **Real Manglish search** ("mazha" → മഴ): transliteration venam. Ippol English web address + genre peru mathram.
- **/admin/content "reported" filter:** reports table illa (Stage 4, comments-inte koode).
- **Story page "പുസ്തകമായി വാങ്ങാം" card:** Section 7 (store). Ningal ippol thudangaruthu ennu paranju.
- **Per-chapter writer stats:** desk-il per story reads mathram. Per chapter pinne.
- **Load times from this Mac:** oro Supabase round trip ~300 ms. Production build numbers:

  | Page | Time |
  |---|---|
  | Story | 0.6 s |
  | Genre | 0.6 s |
  | /writers | 0.6 s |
  | Home (warm) | 0.6 s |
  | Search | 0.9 s |
  | /admin/content | 1.2 s (DB query ~300 ms) |

  Vercel bom1 Supabase-inu aduthaanu, avide ithellaam kooduthal vegam aakum. Deploy kazhinju veendum alakkaam.
- 3 thavana fail aaya step onnum illa.

## Ningalude theerumaanam venda chodyangal
1. **Scale data clear cheyyatte?** (700 writers + 1,200 stories + 410 reads). Clear-demo-yile chunking fix-inu OK? Fix kazhinju dry-run list kaanikkaam, ningalude "yes"-inu shesham mathram delete.
2. **`0005_reader.sql` run cheyyaamo?** Ratings + profile settings + reading time-nu. Run kazhinju `NEXT_PUBLIC_RATINGS=1` vekkatte?
3. **Ratings aarkkokke?** Ippol plan: email/phone confirm cheytha ethu logged-in reader-um (member aakanam ennilla), sontham kathaykku illa. Members mathram mathiyo?
4. **Default theme "Auto"** (phone dark mode-il site-um dark aakum). Ok, alle default "താൾ" (light) mathi?
5. **Admin Console English-il mathi?** (Reader + writer pages Malayalam-first aanu.)
6. **Monetization goals** 100 followers / 5 chapters / 30 days. Ithu shari aano? /admin/settings-il edit cheyyaan ulla UI Stage 2b-yil.
7. **Section 5 (premium features)-um Section 7 (store)-um** inale raathriyile list-il illaayirunnu, njan thudangiyittilla. Adutha step aayi Section 5 plan kaanikkatte?
8. **Manglish search** (transliteration) ippol venamo, launch-inu shesham mathiyo?

## Run cheyyaanulla SQL
- `supabase/migrations/0005_reader.sql` (**puthiyath, run cheythittilla**). SQL Editor-il copy-paste cheythu run cheyyuka. Idempotent aanu (randu thavana run cheythaalum prashnamilla). Ithil:
  - `profiles.reader_prefs` (jsonb, 1 KB limit)
  - `ratings` table + RLS: own row, confirmed account, sontham kathaykku illa
  - `story_rating_stats()` (server mathram)
  - `chapters.words` generated column (reading time-nu)
- `0004` number store-nu (Section 7) maatti vechittundu.
- 0002 + 0003 ningal run cheythathu njan check cheythu:
  - Rate limit test: send 4 → 429 ✅
  - Writer guard, follow: ✅

## Ningal arinjirikkendath
- ✅ Ningalude Stage 1 ₹49 test payment success aayi. /admin-il 3 demo + 1 real paid order.
- Git: project-il `git init` cheythu (local mathram, remote illa, push illa). `.env*` files ignore cheythittundu, commits-il keys illa. 5 commits.
- Puthiya scripts:
  - `scripts/seed-scale.ts`
  - `scripts/test-session.ts`: local testing-nu temporary login undaakkum, pinne logout cheyyum. Session files scratchpad-il aayirunnu, delete cheythu.
- Dev server ippol `localhost:3000`-il odunnundu (njan restart cheythathu). Production test server stop cheythu.

## Screenshots
`/Users/macbookpro/Desktop/home/thaal/qa-screens/2026-12-21/` (git-il illa):
- `0-before-section1`: munpu
- `1-before-section2-fixes`: Section 2 fixes-inu munpu
- `2-section2-reader`, `2-section2-admin`, `2-section2-writer-desk`, `2-section2-fullpage`
- `3-home-fullpage`, `3-section3-final`, `3-section3-after-thumb-fix`
- `4-reader-settings` (Aa panel, Night + valiya text), `4-night-mode`, `4-night-mode-admin`

Ella folders-ilum 375px + 1280px.
