/**
 * Sets the password of an ADMIN account for /admin/login. The password is typed hidden (nothing shows on screen),
 * asked twice, at least 12 characters, and never printed or logged.
 *   npx tsx --env-file=.env.local scripts/set-admin-password.ts <admin email>
 */
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let muted = false;
    out._writeToOutput = (s: string) => { if (!muted) out.output.write(s); };
    rl.question(question, (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer); });
    muted = true;
  });
}

async function main() {
  const email = (process.argv[2] ?? "").trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Usage: set-admin-password.ts <admin email>");
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal (the password is typed hidden).");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing. Run with --env-file=.env.local");
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  let id: string | null = null;
  for (let page = 1; page < 50 && !id; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    id = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (!id) throw new Error("No account with that email.");
  const { data: prof } = await sb.from("profiles").select("role").eq("id", id).single();
  if (prof?.role !== "admin") throw new Error("That account is not an admin. Nothing changed.");

  const p1 = await askHidden("New admin password (hidden, min 12 characters): ");
  if (p1.length < 12) throw new Error("Too short: use at least 12 characters. Nothing changed.");
  if (p1.trim() !== p1) throw new Error("No spaces at the start or end, please. Nothing changed.");
  const p2 = await askHidden("Type it again: ");
  if (p1 !== p2) throw new Error("The two passwords are different. Nothing changed.");

  const { error } = await sb.auth.admin.updateUserById(id, { password: p1 });
  if (error) throw new Error(`Could not set the password: ${error.message}`);
  console.log("Admin password set. Log in at /admin/login (password, then the authenticator code).");
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
