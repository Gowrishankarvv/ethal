/**
 * Test-only: make a temporary login session and write it as a cookie header file (mode 600).
 *   npx tsx --env-file=.env.local <this> login  <admin|email> <outfile>
 *   npx tsx --env-file=.env.local <this> logout <outfile>
 * "admin" picks the first admin account without printing its email. Logout revokes only this session.
 */
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ref = new URL(URL_).hostname.split(".")[0];
const name = `sb-${ref}-auth-token`;
const svc = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const [cmd, who, out] = process.argv.slice(2);

async function login() {
  let email = who;
  if (who === "admin") {
    const { data } = await svc.from("profiles").select("id").eq("role", "admin").limit(1).single();
    const { data: u } = await svc.auth.admin.getUserById(data!.id);
    email = u.user!.email!;
  }
  const { data: link, error } = await svc.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const anon = createClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data, error: e2 } = await anon.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (e2 || !data.session) throw e2 ?? new Error("no session");
  const value = "base64-" + Buffer.from(JSON.stringify(data.session)).toString("base64url");
  const parts: string[] = [];
  for (let i = 0, k = 0; i < value.length; i += 3180, k++) parts.push(`${name}.${k}=${value.slice(i, i + 3180)}`);
  fs.writeFileSync(out, parts.length === 1 ? `${name}=${value}` : parts.join("; "), { mode: 0o600 });
  fs.writeFileSync(out + ".at", data.session.access_token, { mode: 0o600 });
  console.log("session ready for", who === "admin" ? "admin account" : who);
}

async function logout() {
  const at = fs.readFileSync(who + ".at", "utf8");
  const r = await fetch(`${URL_}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${at}` } });
  fs.rmSync(who, { force: true }); fs.rmSync(who + ".at", { force: true });
  console.log("logout", r.status);
}

(cmd === "login" ? login() : logout()).catch((e) => { console.error(e.message); process.exit(1); });
