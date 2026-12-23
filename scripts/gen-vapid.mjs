// Makes the Web Push (VAPID) keys once and adds them to .env.local if they are not there yet.
// Run: node scripts/gen-vapid.mjs   — then copy the three lines it prints into Vercel → Settings → Environment Variables.
import crypto from "node:crypto";
import { existsSync, readFileSync, appendFileSync } from "node:fs";
const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
if (/^NEXT_PUBLIC_VAPID_PUBLIC_KEY=/m.test(env)) { console.log("VAPID keys are already in .env.local. Nothing changed."); process.exit(0); }
const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const j = privateKey.export({ format: "jwk" });
const pub = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url");
const lines = `NEXT_PUBLIC_VAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${j.d}\nVAPID_SUBJECT=mailto:ethaladmin@gmail.com\n`;
appendFileSync(".env.local", `\n# Web Push (scripts/gen-vapid.mjs)\n${lines}`);
console.log("Added to .env.local. Now add these 3 to Vercel (Production + Preview), then redeploy:\n");
console.log(lines);
