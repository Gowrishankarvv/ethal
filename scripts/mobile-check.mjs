/**
 * Layout QA with the installed Google Chrome (no extra packages; Node 22+ WebSocket + Chrome DevTools Protocol).
 * Run: node scripts/mobile-check.mjs [outDir] [--stress] [--dark] [--cookie-file path] [path ...]
 *   widths: 360, 375, 390, 440 (phone) and 1280 (desktop); override with WIDTHS=375,1280
 *   --stress  also puts a very long Malayalam word into every heading before measuring
 *   --dark    emulates prefers-color-scheme: dark
 *   --light   emulates prefers-color-scheme: light (the Mac may be in dark mode)
 *   --full    full-page screenshots (up to 5000px tall)
 * Reports per page/width: sideways scroll (measured with the overflow-x: clip safety net switched OFF),
 * the elements that stick out, console errors / uncaught exceptions, and tap targets under 44px (phones).
 * Saves screenshots at 375 and 1280.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const cookieIdx = args.indexOf("--cookie-file");
const cookieFile = cookieIdx >= 0 ? args[cookieIdx + 1] : null;
const rest = args.filter((a, i) => !a.startsWith("--") && (cookieIdx < 0 || i !== cookieIdx + 1));
const outDir = rest[0] || path.join(os.tmpdir(), "thaal-mobile");
const BASE = process.env.BASE_URL || "http://localhost:3000";
const PATHS = rest.length > 1 ? rest.slice(1) : ["/", "/writers", "/search?q=മഴ", "/membership", "/login", "/become-a-writer", "/s/demo-1-velli-meghangal", "/s/demo-1-velli-meghangal/1", "/s/test-mazha/2", "/w/demo-1", "/no-such-page"];
const WIDTHS = (process.env.WIDTHS || "360,375,390,440,1280").split(",").map(Number);
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const LONG = "നോട്ടുപുസ്തകത്തിന്റെഅവസാനതാളിലെഒരിക്കലുംപറയാതെപോയരഹസ്യങ്ങളുടെനീണ്ടകഥ";

fs.mkdirSync(outDir, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "thaal-chrome-"));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wsUrl() {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/list`); const t = (await r.json()).find((x) => x.type === "page"); if (t) return t.webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}

const ws = new WebSocket(await wsUrl());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const waiting = new Map();
const events = [];
const errors = [];
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); return; }
  if (!d.method) return;
  events.push(d.method);
  const p = d.params;
  if (d.method === "Runtime.exceptionThrown") errors.push("exception: " + String(p.exceptionDetails.exception?.description || p.exceptionDetails.text).split("\n")[0]);
  if (d.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push("console.error: " + p.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 160));
  if (d.method === "Log.entryAdded" && p.entry.level === "error" && !(p.entry.text.includes("status of 404") && p.entry.url?.includes("no-such-page"))) errors.push("log: " + p.entry.text.slice(0, 160) + (p.entry.url ? " " + p.entry.url : ""));
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  waiting.set(id, (d) => (d.error ? rej(new Error(`${method}: ${d.error.message}`)) : res(d.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
async function load(url) {
  events.length = 0;
  await send("Page.navigate", { url });
  for (let i = 0; i < 150 && !events.includes("Page.loadEventFired"); i++) await sleep(100);
  await sleep(500); // fonts + hydration
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
if (flag("--dark") || flag("--light")) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: flag("--dark") ? "dark" : "light" }] });
if (cookieFile) {
  const host = new URL(BASE).hostname;
  for (const pair of fs.readFileSync(cookieFile, "utf8").split("; ")) {
    const i = pair.indexOf("=");
    await send("Network.setCookie", { name: pair.slice(0, i), value: pair.slice(i + 1), domain: host, path: "/" });
  }
}

const MEASURE = (stress, phone) => `(() => {
  ${stress ? `document.querySelectorAll("main h1, main h2, main h3").forEach(h => h.textContent = ${JSON.stringify(LONG)});` : ""}
  const iw = innerWidth; // phones: a page wider than the screen makes Chrome zoom out / scroll, even with overflow clip
  const st = document.createElement("style"); st.textContent = "html,body{overflow-x:visible!important}"; document.head.appendChild(st);
  const de = document.documentElement, vw = de.clientWidth;
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\\s+/).slice(0, 3).join(".") : "");
  const off = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > vw + 1 || r.left < -1) && !el.closest("nav.fixed, [data-nextjs-toast], nextjs-portal")) {
      // ignore children of horizontal scrollers (they are meant to scroll inside their box)
      let p = el.parentElement, inScroller = false;
      while (p && p !== document.body) { const s = getComputedStyle(p); if (s.overflowX === "auto" || s.overflowX === "scroll" || s.overflowX === "hidden" || s.overflowX === "clip") { inScroller = true; break; } p = p.parentElement; }
      if (!inScroller) off.push(name(el) + " right=" + Math.round(r.right));
    }
  }
  const small = [];
  if (${phone}) for (const el of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, [role=tab]")) {
    const r = el.getBoundingClientRect();
    if (!r.width || getComputedStyle(el).visibility === "hidden") continue;
    if (el.closest("p, li.inline, td") && el.tagName === "A" && !el.className) continue; // inline text links
    if (r.height < 43.5 && r.width < 43.5) small.push(name(el) + " " + Math.round(r.width) + "x" + Math.round(r.height));
    else if (r.height < 43.5 && !el.closest("p")) small.push(name(el) + " h=" + Math.round(r.height));
  }
  st.remove();
  return JSON.stringify({ vw, sw: Math.max(de.scrollWidth, document.body.scrollWidth, iw), off: off.slice(0, 6), small: [...new Set(small)].slice(0, 6) });
})()`;

let bad = 0;
const smallSeen = new Map();
for (const p of PATHS) {
  for (const w of WIDTHS) {
    const phone = w <= 800;
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: phone ? 860 : 900, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
    errors.length = 0;
    await load(BASE + p);
    if (errors.length) { bad++; console.log(`ERRORS ${w} ${p}: ${[...new Set(errors)].join(" | ")}`); }
    for (const stress of flag("--stress") ? [false, true] : [false]) {
      if (stress) await load(BASE + p);
      const { result } = await send("Runtime.evaluate", { expression: MEASURE(stress, phone && !stress), returnByValue: true });
      const m = JSON.parse(result.value);
      const scrolls = m.sw > m.vw;
      if (scrolls) bad++;
      console.log(`${scrolls ? "SCROLL" : "ok    "} ${String(w).padEnd(4)} ${stress ? "stress " : ""}${p}${scrolls ? `  (page ${m.sw}px > ${m.vw}px) ${m.off.join(" | ")}` : ""}`);
      if (m.small?.length) smallSeen.set(p, m.small);
      if (!stress && (w === 375 || w === 1280)) {
        const full = flag("--full") ? await send("Runtime.evaluate", { expression: "Math.min(document.documentElement.scrollHeight, 5000)", returnByValue: true }) : null;
        const shot = await send("Page.captureScreenshot", full
          ? { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: full.result.value, scale: 1 } }
          : { format: "png", captureBeyondViewport: false });
        fs.writeFileSync(path.join(outDir, `${p.replace(/\W+/g, "_").replace(/^_|_$/g, "") || "home"}${flag("--dark") ? "_dark" : flag("--light") ? "_light" : ""}_${w}.png`), Buffer.from(shot.data, "base64"));
      }
    }
  }
}
ws.close();
await new Promise((r) => { chrome.once("exit", r); chrome.kill(); setTimeout(r, 3000); });
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {}
if (smallSeen.size) {
  console.log("\nTap targets under 44px (phones):");
  for (const [p, list] of smallSeen) console.log(`  ${p}: ${list.join(" | ")}`);
}
console.log(bad ? `\n${bad} problems (sideways scroll or console errors).` : "\nNo horizontal scroll, no console errors.");
console.log(`Screenshots: ${outDir}`);
process.exit(bad ? 1 : 0);
