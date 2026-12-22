"use client";
import { useEffect, useRef } from "react";

/**
 * Six one-digit boxes for a login code. Typing moves on, Backspace moves back, arrows move.
 * Paste (anywhere) and the phone's SMS autofill (iOS and Android fill the first box with all six digits,
 * autocomplete="one-time-code") spread the digits over the boxes. onComplete fires once six digits are in.
 */
export default function OtpBoxes({ value, onChange, onComplete, disabled, invalid, label, autoFocus = true }: {
  value: string; onChange: (v: string) => void; onComplete?: (v: string) => void;
  disabled?: boolean; invalid?: boolean; label: string; autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");
  const focus = (i: number) => refs.current[Math.max(0, Math.min(5, i))]?.focus();

  useEffect(() => { if (autoFocus) focus(value.length >= 6 ? 5 : value.length); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // a wrong code clears the boxes: put the cursor back in the first one, ready for the next try
  useEffect(() => { if (invalid && !disabled) focus(0); }, [invalid, disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (next: string, at: number) => {
    const v = next.replace(/\D/g, "").slice(0, 6);
    onChange(v);
    focus(Math.min(at, 5));
    if (v.length === 6) onComplete?.(v);
  };

  /** Several digits at once (paste, autofill): they start at box i, or at box 0 when a whole code arrives. */
  const put = (i: number, text: string) => {
    const d = text.replace(/\D/g, "");
    if (!d) return;
    if (d.length >= 6) return set(d.slice(0, 6), 5);
    const arr = digits.slice(0, i).join("") + d;
    set(arr + value.slice(arr.length), arr.length);
  };

  return (
    <div role="group" aria-label={label} className="flex justify-between gap-2" translate="no">
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }}
          value={d} disabled={disabled}
          inputMode="numeric" pattern="[0-9]*" autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`${label} ${i + 1}/6`} aria-invalid={invalid || undefined}
          className={`field h-14 w-full min-w-0 max-w-14 px-0 text-center text-2xl font-bold ${invalid ? "!border-danger" : ""}`}
          onFocus={(e) => e.currentTarget.select()}
          onPaste={(e) => { e.preventDefault(); put(i, e.clipboardData.getData("text")); }}
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, "");
            if (t.length > 1) return put(i, t.length === 2 && d ? t.replace(d, "") || t : t);
            const arr = digits.slice(); arr[i] = t;
            const joined = arr.join("");
            // keep the boxes packed from the left: a digit typed past the end lands in the first empty box
            set(joined, t ? Math.min(joined.length, 5) : i);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) { e.preventDefault(); const arr = digits.slice(); arr[i - 1] = ""; onChange(arr.join("")); focus(i - 1); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); focus(i - 1); }
            else if (e.key === "ArrowRight") { e.preventDefault(); focus(i + 1); }
          }}
        />
      ))}
    </div>
  );
}
