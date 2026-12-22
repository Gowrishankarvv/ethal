/** Contact email (receipts, notices). A format check only: no mail is sent to confirm it. Same rule as 0013's check. */
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const cleanEmail = (raw: string) => String(raw ?? "").trim().toLowerCase();
export const isEmail = (raw: string) => { const e = cleanEmail(raw); return e.length <= 254 && EMAIL_RE.test(e); };
