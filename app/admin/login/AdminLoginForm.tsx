"use client";
import { useEffect, useState, useTransition } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { adminPassword, adminSecondStep, adminVerify, type AdminLoginState } from "./actions";

/** Password → (first time: scan QR) → 6-digit code. All checks and logging happen in the server actions. */
export default function AdminLoginForm({ start, next }: { start: "password" | "second"; next: string }) {
  const [st, setSt] = useState<AdminLoginState>({ step: "password" });
  const [pending, run] = useTransition();
  const [booting, setBooting] = useState(start === "second");

  useEffect(() => {
    if (start !== "second") return;
    adminSecondStep().then((s) => { setSt(s); setBooting(false); });
  }, [start]);

  const submit = (fn: (p: AdminLoginState, fd: FormData) => Promise<AdminLoginState>) => (fd: FormData) =>
    run(async () => { const next = await fn(st, fd); setSt((p) => ({ ...p, ...next, error: next.error })); });

  if (booting) return <p className="mt-6 text-mute">Checking your 2-step set-up…</p>;
  const err = st.error && <p role="alert" className="mt-4 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{st.error}</p>;

  if (st.step === "password") return (
    <form action={submit(adminPassword)} className="mt-6 grid gap-3">
      {err}
      <label><span className="lbl">Email</span><input name="email" type="email" autoComplete="username" required className="field" /></label>
      <label><span className="lbl">Password</span><input name="password" type="password" autoComplete="current-password" required minLength={12} className="field" /></label>
      <button disabled={pending} className="btn btn-ink min-h-11"><KeyRound size={18} aria-hidden />{pending ? "Checking…" : "Continue"}</button>
    </form>
  );

  return (
    <form action={submit(adminVerify)} className="mt-6 grid gap-3">
      <input type="hidden" name="next" value={next} />
      {err}
      {st.step === "enroll" ? (
        <div className="rounded-md border border-rule p-4">
          <h2 className="text-xl">Set up 2-step login</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px]">
            <li>Open Google Authenticator or Authy on your phone.</li>
            <li>Add an account and scan this QR code.</li>
            <li>Type the 6-digit code it shows.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {st.qr && <img src={st.qr} alt="QR code for your authenticator app" width={200} height={200} className="mt-3 rounded bg-white p-2" />}
          {st.secret && <p className="mt-2 text-sm text-mute">Can't scan? Type this key: <code className="break-all font-mono text-ink">{st.secret}</code></p>}
        </div>
      ) : (
        <p className="text-[15px]">Type the 6-digit code from your authenticator app.</p>
      )}
      <input type="hidden" name="factorId" value={st.factorId ?? ""} />
      <label><span className="lbl">6-digit code</span>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className="field tracking-[0.3em]" /></label>
      <button disabled={pending} className="btn btn-ink min-h-11"><ShieldCheck size={18} aria-hidden />{pending ? "Checking…" : "Verify"}</button>
    </form>
  );
}
