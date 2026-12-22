/**
 * Indian mobile numbers for phone login. Only E.164 (+91 + 10 digits starting 6-9) ever leaves the browser.
 * Never log, put in a URL or show a full number: use maskPhone() for anything a person sees.
 */

/** The national number a reader typed, whatever they wrapped it in: spaces, dashes, a leading 0, +91 or 91. */
export function nationalDigits(input: string): string {
  const d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  return d;
}

/** True for a 10-digit Indian mobile number (starts 6, 7, 8 or 9). */
export const isValidIN = (digits: string) => /^[6-9]\d{9}$/.test(digits);

/** "+91XXXXXXXXXX" from typed text, or null when it is not a valid Indian mobile number. */
export function toE164(input: string): string | null {
  const d = nationalDigits(input);
  return isValidIN(d) ? `+91${d}` : null;
}

/** Shown while typing: "98765 43210". */
export const groupDigits = (digits: string) => (digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);

/** "+91 98•••••210" from "+919876543210" or "919876543210" (Supabase stores phones without the +). */
export function maskPhone(phone: string | null | undefined): string {
  const d = String(phone ?? "").replace(/\D/g, "");
  if (d.length < 6) return "";
  const cc = d.length > 10 ? d.slice(0, d.length - 10) : "91";
  const n = d.slice(-10);
  return `+${cc} ${n.slice(0, 2)}•••••${n.slice(-3)}`;
}
