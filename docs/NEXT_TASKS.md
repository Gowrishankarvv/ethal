# Next tasks (from owner + UI review, 21 Dec 2026)

Rules for every task: show plan first and get the owner's OK. Schema changes as new idempotent SQL files
(0002_*, 0003_*...) that the owner runs in the Supabase SQL Editor. All money rules/rates/thresholds are admin
settings. Test desktop + mobile (360/375/390/440px), show screenshots. Reply in Manglish. Tick items in PLAN.md.

Order: 1 → 2 → 3 → 4 → 5 → 6 → 7 (launch blockers from PLAN.md continue in parallel where they overlap).

## 1. Mobile bug (first)
- Chapter page scrolls sideways at 375–440px: long Malayalam title + reading box overflow.
  Fix: headings overflow-wrap:anywhere + text-wrap:balance, min-w-0, html/body overflow-x:clip, reading box width 100%.
- Check every page at 360/375/390/440px for horizontal scroll.

## 2. UI review fixes
Reader side
- Hero: Malayalam headline aligned with ruled lines (or remove lines from hero). Malayalam main, English small sub-label.
  "Become a writer" second CTA.
- Summary text ≥16px, higher contrast.
- Writers section: avatar + pen name + follower count cards, horizontal scroll on mobile.
- Branded not-found + error pages.
- Mobile header: logo + Join/Account in one row; nav in hamburger or bottom bar.
- Story page: cover, writer card with follow button, "ഈ കഥ പുസ്തകമായി വാങ്ങാം" card when a linked book exists.
Writer desk (/write)
- Writer's own desk only: stats cards (reads this month, earnings, followers, monetization progress),
  "New story" primary button, own story cover cards (status + reads). Avatar + followers + Monetized badge, no /w/slug text.
Admin
- Remove all-stories list from /write. New /admin/content: search, filters (genre, status, reported, monetized),
  sort (newest, most reads), pagination 25, table with actions (view, edit, unpublish, feature on home).
- "View as writer". Admin side nav: Overview, Content, Writers, Applications, Reports, Orders, Payouts, Settings.
- Headings Malayalam-first, English sub-label, consistent everywhere.

## 3. Pratilipi-style home (reference malayalam.pratilipi.com, but our notebook design, WITH covers and search)
- "ട്രെൻഡിങ്" numbered top-10 (rank, cover, title, writer, chapters, reading time, reads, rating).
- "പുതിയ ഭാഗങ്ങൾ" recently updated series.
- Genre chips → /genre/[slug] with filters. Cover card grid (generated notebook-style cover when none).
- Chapter end: 1–5 star rating + big "next chapter". Average rating + reads on cards. Reading time = words/200.
- Search (title, writer, genre), Malayalam + Manglish. Pagination / load more.

## 4. Reader settings (free for everyone; it is accessibility)
- "Aa" button on chapter page: A−/A+ (5 steps), theme Paper / Sepia / Night (night = dark background, dim rules),
  line spacing normal/wide, font Noto Serif Malayalam / Manjari. Save in localStorage (try/catch) and in profile
  when logged in. Follow prefers-color-scheme. Reading progress bar + "continue reading".

## 5. Premium features (members)
- premium_features flags/settings. Now: early access (writer option "members first for N days"),
  extra themes + fonts for members. Later (Stage E): offline download (PWA cache), audio (writer upload / TTS),
  highlights + notes sync, reading stats/streak, member badge, writer Q&A priority.
- Membership page: free vs premium comparison table.

## 6. PWA (use like an app on the phone)
- manifest (name, Malayalam short name, icons 192/512 + maskable, theme colour, display standalone),
  service worker (offline fallback page, static asset cache; never cache premium text until offline feature),
  Android install prompt + iOS "Add to Home Screen" help, safe-area insets, bottom nav, 44px tap targets, no hover-only actions.
- docs/MOBILE_QA.md: every page at 360/375/390/440 + landscape, Android Chrome + iOS Safari, keyboard-open forms,
  night mode. Run before every release.

## 7. Book store = MARKETPLACE (writer ships, Ithal takes a platform fee) — schema 0003_store.sql
1. Writer "Sell a book": title, cover, description, sample pages, price, stock, format (paperback/hardcover/ebook),
   shipping charge (flat/free), dispatch time (e.g. 3 days), return policy (Ithal default), optional linked story.
   Admin approves before the listing goes live.
2. Fulfilment by writer only. New order → writer mail + WhatsApp + "New order" on desk. Writer sees the shipping
   address for that order only. Packed → Shipped (courier + tracking number required) → buyer gets tracking mail.
3. Payment via Ithal (Razorpay, test mode). Writer is not paid immediately: releasable 7 days after delivered
   (or shipped + 10 days with no complaint). Writer net = price + shipping − platform fee − refunds.
   "Book sales" line in month_report and payouts (same payout system).
4. Platform fee settings: book_platform_fee_percent (default 10), book_platform_fee_min (e.g. ₹20).
   Live "you receive ₹X" while the writer sets the price.
5. Not dispatched in time: reminder to writer; after 7 days admin alert; buyer can cancel with full refund.
6. Cancel/return/refund: buyer request → writer/admin approve → Razorpay refund API (test) → earnings adjusted.
   Damaged / not received complaints to admin.
7. Writer store dashboard: listings, stock, orders (status filter), earnings pending / releasable / paid.
8. Admin: all orders, disputes, writer shipping performance (late %), suspend seller.
9. Buyer: /store, /store/[slug] (cover gallery, sample pages, price, delivery info, writer card), checkout
   (address, PIN code validation, phone), "My orders" with status timeline + tracking, ebook in "My library"
   (signed URL, watermark with buyer email, 5 downloads).
10. Stock decreases on payment success (race-safe); 0 → "Out of stock / Notify me".
11. Tax: GST/TCS may apply to a marketplace. Store GSTIN / TCS % fields in settings only; logic after the CA confirms.
    PAN required for writers who sell books.
12. Bottom nav "Store" tab; refund policy page covers books.

## 8. Colour switch + language switch (owner request, 21 Dec evening)
- Keep the current notebook colours as the DEFAULT ("ഇതൾ" theme). Do not change the default look.
- Add a site-wide colour switcher with 5 accent sets (only the accent + CTA + margin line change; paper/ink stay
  readable): ഇതൾ (current red), മഷി (royal blue #2f5bd3), പച്ച (Kerala green #2f7a5a), പ്ലം (plum #6b2d5c + gold),
  കടൽ (teal #0f766e). Each must pass 4.5:1 contrast for text/buttons in light AND night mode.
- Language switch: മലയാളം / English for the interface (nav, buttons, labels, forms, emails later). Stories stay as written.
  Default Malayalam. Simple dictionary file (lib/i18n/ml.ts, en.ts), no heavy i18n library needed; html lang updates.
- Both switches: in header (desktop: small menu next to Account; mobile: in "ഞാൻ"/Account tab + reader "Aa" panel shows
  colour too). Save in localStorage (try/catch) + profile reader_prefs when logged in; apply before paint (no flash).
- Admin console can stay English.
- Test all 5 colours × light/night × ml/en at 375px and 1280px, screenshots.
