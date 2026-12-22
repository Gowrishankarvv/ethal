"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Flag, Gift, MessageCircle, Trash2 } from "lucide-react";
import { reactToChapter, addComment, loadComments, removeComment, reportComment, type CommentRow } from "@/app/actions";

const KINDS = [["love", "❤️"], ["sad", "😢"], ["wow", "😮"], ["laugh", "😂"]] as const;
type Kind = (typeof KINDS)[number][0];

/**
 * The end of an open chapter (0016): reactions, WhatsApp share, comments, invite a friend.
 * The writer card + follow and the next-chapter button are rendered by the page around this.
 */
export default function ChapterEnd({ chapterId, en, loggedIn, loginHref, counts, mine: mine0, comments: first, commentCount, invite, shareText, sharePath }: {
  chapterId: number; en: boolean; loggedIn: boolean; loginHref: string; counts: Record<string, number>; mine: Kind | null;
  comments: CommentRow[]; commentCount: number; invite: string | null; shareText: string; sharePath: string;
}) {
  const p = (ml: string, e: string) => (en ? e : ml);
  const [mine, setMine] = useState<Kind | null>(mine0);
  const [n, setN] = useState<Record<string, number>>(counts);
  const [list, setList] = useState<CommentRow[]>(first);
  const [total, setTotal] = useState(commentCount);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  const [more, setMore] = useState(first.length >= 20);

  function react(k: Kind) {
    if (!loggedIn) { window.location.href = loginHref; return; }
    const next = mine === k ? null : k;
    const before = { mine, n };
    const m = { ...n };
    if (mine) m[mine] = Math.max(0, (m[mine] ?? 0) - 1);
    if (next) m[next] = (m[next] ?? 0) + 1;
    setMine(next); setN(m);
    start(async () => { const r = await reactToChapter(chapterId, next); if (!r.ok) { setMine(before.mine); setN(before.n); setMsg(r.error ?? null); } });
  }
  function post() {
    if (!loggedIn) { window.location.href = loginHref; return; }
    start(async () => {
      const r = await addComment(chapterId, text);
      if (r.ok && r.row) { setList([r.row, ...list]); setTotal(total + 1); setText(""); setMsg(null); } else setMsg(r.error ?? null);
    });
  }
  const url = () => `${window.location.origin}${sharePath}`;
  const wa = () => `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url()}`)}`;
  async function copyInvite() {
    if (!invite) { window.location.href = loginHref; return; }
    const link = `${window.location.origin}/i/${invite}`;
    const say = p("ഇതളിൽ മലയാളം കഥകൾ വായിക്കാം. ഈ ലിങ്ക് വഴി ചേർന്നാൽ നമുക്ക് രണ്ടുപേർക്കും 7 ദിവസം ഫ്രീ:", "Read Malayalam stories on Ithal. Join with this link and we both get 7 days free:");
    if (navigator.share) { try { await navigator.share({ text: say, url: link }); return; } catch { /* closed */ } }
    try { await navigator.clipboard.writeText(`${say} ${link}`); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* no clipboard */ }
  }

  const glass = "rounded-[16px] bg-sheet/70 p-4 ring-1 ring-rule backdrop-blur";
  return (
    <section aria-label={p("അധ്യായത്തിന്റെ അവസാനം", "End of chapter")} className="mt-8 grid gap-3">
      <div className={glass}>
        <p className="mb-2 font-semibold">{p("ഈ അധ്യായം എങ്ങനെ തോന്നി?", "How did this chapter feel?")}</p>
        <div className="grid grid-cols-4 gap-2">
          {KINDS.map(([k, e]) => (
            <button key={k} type="button" aria-pressed={mine === k} disabled={busy} onClick={() => react(k)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-[12px] ring-1 transition active:scale-95 ${mine === k ? "bg-accent/15 ring-accent" : "bg-wash ring-rule hover:ring-ink"}`}>
              <span aria-hidden className="text-xl leading-none">{e}</span>
              <span className="mt-1 text-xs tabular-nums text-mute">{n[k] ?? 0}<span className="sr-only"> {k}</span></span>
            </button>
          ))}
        </div>
      </div>

      <a href="#" onClick={(e) => { e.preventDefault(); window.open(wa(), "_blank", "noopener"); }}
        className="btn min-h-12 w-full bg-[#25d366] font-semibold text-[#08311a] hover:bg-[#1fbf5b]">
        {p("WhatsApp-ൽ ഷെയർ ചെയ്യാം", "Share on WhatsApp")}
      </a>

      <div className={glass}>
        <p className="mb-3 flex items-center gap-2 font-semibold"><MessageCircle size={18} aria-hidden /> {p(`അഭിപ്രായങ്ങൾ · ${total}`, `Comments · ${total}`)}</p>
        <form onSubmit={(e) => { e.preventDefault(); post(); }} className="mb-3 grid gap-2">
          <label className="sr-only" htmlFor={`c-${chapterId}`}>{p("അഭിപ്രായം", "Comment")}</label>
          <textarea id={`c-${chapterId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2}
            onFocus={() => { if (!loggedIn) window.location.href = loginHref; }}
            placeholder={loggedIn ? p("ഒരു അഭിപ്രായം എഴുതൂ…", "Write a comment…") : p("അഭിപ്രായം എഴുതാൻ ലോഗിൻ ചെയ്യൂ", "Log in to comment")} className="field ml" />
          {text.trim() && <button disabled={busy} className="btn btn-ink min-h-10 justify-self-end px-4">{p("അയയ്ക്കുക", "Post")}</button>}
        </form>
        <p role="status" aria-live="polite" className="text-sm font-semibold text-danger">{msg}</p>
        <ul className="grid gap-3">
          {list.map((c) => (
            <li key={c.id} className="rounded-[12px] bg-wash p-3">
              <p className="text-sm"><b translate="no" className="ml">{c.name}</b> <span className="text-mute">· {new Date(c.created_at).toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "short" })}</span></p>
              <p translate="no" className="ml mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{c.body}</p>
              <div className="mt-1 flex gap-3 text-xs text-mute">
                {(c.mine || c.can_hide) && <button type="button" className="inline-flex items-center gap-1 underline" onClick={() => start(async () => { if ((await removeComment(c.id)).ok) { setList(list.filter((x) => x.id !== c.id)); setTotal(Math.max(0, total - 1)); } })}><Trash2 size={12} aria-hidden /> {c.mine ? p("മായ്ക്കുക", "Delete") : p("മറയ്ക്കുക", "Hide")}</button>}
                {!c.mine && loggedIn && <button type="button" className="inline-flex items-center gap-1 underline" onClick={() => start(async () => { await reportComment(c.id); setMsg(p("റിപ്പോർട്ട് ചെയ്തു. നന്ദി.", "Reported. Thank you.")); })}><Flag size={12} aria-hidden /> {p("റിപ്പോർട്ട്", "Report")}</button>}
              </div>
            </li>
          ))}
        </ul>
        {more && <button type="button" disabled={busy} className="btn btn-line mt-3 min-h-10 w-full" onClick={() => start(async () => { const r = await loadComments(chapterId, list[list.length - 1]?.id ?? null); setList([...list, ...r]); setMore(r.length >= 20); })}>{p("കൂടുതൽ", "Show more")}</button>}
      </div>

      <div className={`${glass} bg-gradient-to-br from-[#c2872f]/15 to-transparent ring-[#c2872f]/40`}>
        <p className="flex items-center gap-2 font-semibold"><Gift size={18} aria-hidden /> {p("ഒരു കൂട്ടുകാരിയെ ക്ഷണിക്കൂ", "Invite a friend")}</p>
        <p className="mt-1 text-sm text-mute">{p("അവർ ലിങ്ക് വഴി ചേർന്നാൽ നിങ്ങൾക്കും അവർക്കും 7 ദിവസം ഫ്രീ അംഗത്വം.", "When they join with your link, you both get 7 days of membership free.")}</p>
        <button type="button" onClick={copyInvite} className="btn btn-line mt-3 min-h-11 w-full">{copied ? p("ലിങ്ക് കോപ്പി ആയി ✓", "Link copied ✓") : invite ? p("ലിങ്ക് അയയ്ക്കാം", "Send the link") : p("ലോഗിൻ ചെയ്ത് ലിങ്ക് എടുക്കാം", "Log in to get your link")}</button>
      </div>
      {!loggedIn && <p className="text-center text-sm text-mute"><Link className="underline" href={loginHref}>{p("ലോഗിൻ ചെയ്യൂ", "Log in")}</Link> {p("പ്രതികരിക്കാനും അഭിപ്രായം എഴുതാനും.", "to react and comment.")}</p>}
    </section>
  );
}
