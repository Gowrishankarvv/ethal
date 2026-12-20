# Mobile QA checklist (run before every release)

Most readers use cheap Android phones. Run this before each deploy; write the date and result at the bottom.

## 1. Automatic check (5 minutes)
Dev server running (`npm run dev`), then:

```bash
node scripts/mobile-check.mjs /tmp/qa --stress          # reader pages, 360/375/390/440/1280px
node scripts/mobile-check.mjs /tmp/qa-dark --dark       # same in night mode
# logged-in pages: make a temporary session (logged out again at the end)
npx tsx --env-file=.env.local scripts/test-session.ts login admin /tmp/admin.cookie
node scripts/mobile-check.mjs /tmp/qa-admin --cookie-file /tmp/admin.cookie /admin /admin/content /admin/writers /write /account
npx tsx --env-file=.env.local scripts/test-session.ts logout /tmp/admin.cookie
```
It must end with **"No horizontal scroll, no console errors."** It also lists tap targets under 44px.
Screenshots (375 and 1280) are in the folder you gave; add `--full` for whole pages.

## 2. By hand on real phones
Use one Android phone (Chrome) and one iPhone (Safari) if possible. For each page below:

| Page | Check |
|---|---|
| Home `/` | hero, tabs New/Popular, genre chips scroll sideways, cards, "More" pages, writers strip scrolls |
| Search `/search` | type Malayalam and English; keyboard does not cover the field; results + pages |
| Writers `/writers` | cards, story counts (1 കഥ / 2 കഥകൾ), pages |
| Story `/s/…` | cover, writer card, Follow (logged out → login → back), contents, locked chapters marked |
| Chapter free `/s/…/1` | ruled lines line up with text, Aa panel: size −/+, Paper/Sepia/Night/Auto, spacing, font, progress line, prev/next |
| Chapter locked | "members only" box, Join button, Log in button when logged out |
| Membership | price matches /admin/settings, pay flow in test mode |
| Login | email code arrives, keyboard-open form still usable, error messages readable |
| Account | ways to log in, Log out |
| Writer desk `/write` | stats, progress bars, story cards, new story form with keyboard open |
| Admin (phone) | side nav becomes a tab row, tables scroll inside their box, buttons ≥ 44px |
| 404 `/no-such-page` | branded page, buttons work |
| Offline | turn on flight mode, open a new page → "ഇന്റർനെറ്റ് ഇല്ല" page; turn off → Try again works |

Also check:
- **Landscape** on one phone (home, chapter).
- **Night mode**: phone in dark mode with theme Auto, and theme Night chosen by hand. All text readable.
- **Big text**: phone font size at largest; Aa at the biggest step. Nothing cut, nothing overlapping.
- **Install**: Android Chrome shows the install card on home → Install → opens full screen with the താ icon.
  iPhone Safari shows "Share → Add to Home Screen" help.
- **Slow network**: Chrome DevTools "Slow 4G": home first paint under ~3 s.

## 3. Rules the pages must keep
- No sideways scroll at 360px. Long Malayalam words wrap.
- Tap targets at least 44×44px. No action that needs hover.
- Malayalam text at least 15px, never letter-spaced, contrast at least 4.5:1 (also in Sepia and Night).
- The reading page stays clean: no bottom bar, no install card, no pop-ups over the text.
- Premium chapter text is never stored by the service worker (it caches only `/_next/static`, icons, fonts, `/offline`).

## Log
| Date | Who | Result |
|---|---|---|
| 2026-12-21 | Claude (automatic + headless Chrome) | pass: 0 sideways scroll, 0 console errors, light + dark, reader + admin + writer pages; offline fallback tested |
