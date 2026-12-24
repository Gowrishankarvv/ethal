"use client";
import { useState, useTransition, type ReactNode } from "react";
import Link from "@/components/Link";
import { Flag, Gift, Heart, MessageCircle, Share2, Trash2 } from "lucide-react";
import { reactToChapter, addComment, loadComments, removeComment, reportComment, type CommentRow } from "@/app/actions";

type Kind = "love" | "sad" | "wow" | "laugh";

/**
 * The end of an open chapter, kept quiet: one row (heart, comments, share, writer + follow).
 * Comments open only when asked for. The invite card shows only when the whole story is finished.
 */
export default function ChapterEnd({ chapterId, en, loggedIn, loginHref, counts, mine: mine0, comments: first, commentCount, invite, shareText, sharePath, writer, storyDone }: {
  chapterId: number; en: boolean; loggedIn: boolean; loginHref: string; counts: Record<string, number>; mine: Kind | null;
  comments: CommentRow[]; commentCount: number; invite: string | null; shareText: string; sharePath: string;
  writer: ReactNode; storyDone: boolean;
}) {
  const p = (ml: string, e: string) => (en ? e : ml);
  const total0 = Object.values(counts).reduce((a, b) => a + b, 0);
  const [liked, setLiked] = useState(mine0 !== null);
  const [hearts, setHearts] = useState(total0);
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<CommentRow[]>(first);
  const [total, setTotal] = useState(commentCount);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<"share" | "invite" | null>(null);
  const [busy, start] = useTransition();
  const [more, setMore] = useState(first.length >= 20);

  function heart() {
    if (!loggedIn) { window.location.href = loginHref; return; }
    const next = !liked;
    setLiked(next); setHearts((h) => Math.max(0, h + (next ? 1 : -1)));
    start(async () => { const r = await reactToChapter(chapterId, next ? "love" : null); if (!r.ok) { setLiked(!next); setHearts((h) => Math.max(0, h + (next ? -1 : 1))); setMsg(r.error ?? null); } });
  }
  function post() {
    if (!loggedIn) { window.location.href = loginHref; return; }
    start(async () => {
      const r = await addComment(chapterId, text);
      if (r.ok && r.row) { setList([r.row, ...list]); setTotal(total + 1); setText(""); setMsg(null); } else setMsg(r.error ?? null);
    });
  }
  const flash = (k: "share" | "invite") => { setCopied(k); setTimeout(() => setCopied(null), 2500); };
  async function share() {
    const url = `${window.location.origin}${sharePath}`;
    if (navigator.share) { try { await navigator.share({ text: shareText, url }); return; } catch { return; } }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`, "_blank", "noopener");
    flash("share");
  }
  async function sendInvite() {
    if (!invite) { window.location.href = loginHref; return; }
    const link = `${window.location.origin}/i/${invite}`;
    const say = p("ഇതളിൽ മലയാളം കഥകൾ വായിക്കാം. ഈ ലിങ്ക് വഴി ചേർന്നാൽ നമുക്ക് രണ്ടുപേർക്കും 7 ദിവസം ഫ്രീ:", "Read Malayalam stories on Ithaal. Join with this link and we both get 7 days free:");
    if (navigator.share) { try { await navigator.share({ text: say, url: link }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(`${say} ${link}`); flash("invite"); } catch { /* no clipboard */ }
  }

  const icon = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-sm text-mute transition hover:text-ink active:scale-95";
  return (
    <section aria-label={p("അധ്യായത്തിന്റെ അവസാനം", "End of chapter")} className="mt-4">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-y border-rule py-1.5">
        <button type="button" onClick={heart} disabled={busy} aria-pressed={liked} aria-label={p("ഇഷ്ടമായി", "Loved it")} className={`${icon} ${liked ? "text-margin" : ""}`}>
          <Heart size={20} aria-hidden fill={liked ? "currentColor" : "none"} /> {hearts > 0 && <span className="tabular-nums">{hearts}</span>}
        </button>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={`cm-${chapterId}`} aria-label={p("അഭിപ്രായങ്ങൾ", "Comments")} className={`${icon} ${open ? "text-ink" : ""}`}>
          <MessageCircle size={20} aria-hidden /> {total > 0 && <span className="tabular-nums">{total}</span>}
        </button>
        <button type="button" onClick={share} aria-label={p("ഷെയർ ചെയ്യാം", "Share")} className={icon}>
          <Share2 size={19} aria-hidden />{copied === "share" && <span>✓</span>}
        </button>
        <div className="ml-auto min-w-0">{writer}</div>
      </div>
      <p role="status" aria-live="polite" className="text-sm font-semibold text-danger">{msg}</p>

      {open && (
        <div id={`cm-${chapterId}`} className="mt-3 rounded-[16px] bg-sheet/70 p-4 ring-1 ring-rule">
          <form onSubmit={(e) => { e.preventDefault(); post(); }} className="mb-3 grid gap-2">
            <label className="sr-only" htmlFor={`c-${chapterId}`}>{p("അഭിപ്രായം", "Comment")}</label>
            <textarea id={`c-${chapterId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} autoFocus={loggedIn}
              onFocus={() => { if (!loggedIn) window.location.href = loginHref; }}
              placeholder={loggedIn ? p("ഒരു അഭിപ്രായം എഴുതൂ…", "Write a comment…") : p("അഭിപ്രായം എഴുതാൻ ലോഗിൻ ചെയ്യൂ", "Log in to comment")} className="field ml" />
            {text.trim() && <button disabled={busy} className="btn btn-ink min-h-10 justify-self-end px-4">{p("അയയ്ക്കുക", "Post")}</button>}
          </form>
          {!list.length && <p className="text-sm text-mute">{p("ആദ്യ അഭിപ്രായം നിങ്ങളുടേതാകട്ടെ.", "Be the first to say something.")}</p>}
          <ul className="grid gap-3">
            {list.map((c) => (
              <li key={c.id} className="border-t border-rule pt-3 first:border-0 first:pt-0">
                <p className="text-sm"><b translate="no" className="ml">{c.name}</b> <span className="text-mute">· {new Date(c.created_at).toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "short" })}</span></p>
                <p translate="no" className="ml mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{c.body}</p>
                <div className="mt-1 flex gap-3 text-xs text-mute">
                  {(c.mine || c.can_hide) && <button type="button" className="inline-flex min-h-8 items-center gap-1 underline" onClick={() => start(async () => { if ((await removeComment(c.id)).ok) { setList(list.filter((x) => x.id !== c.id)); setTotal(Math.max(0, total - 1)); } })}><Trash2 size={12} aria-hidden /> {c.mine ? p("മായ്ക്കുക", "Delete") : p("മറയ്ക്കുക", "Hide")}</button>}
                  {!c.mine && loggedIn && <button type="button" className="inline-flex min-h-8 items-center gap-1 underline" onClick={() => start(async () => { await reportComment(c.id); setMsg(p("റിപ്പോർട്ട് ചെയ്തു. നന്ദി.", "Reported. Thank you.")); })}><Flag size={12} aria-hidden /> {p("റിപ്പോർട്ട്", "Report")}</button>}
                </div>
              </li>
            ))}
          </ul>
          {more && <button type="button" disabled={busy} className="btn btn-line mt-3 min-h-10 w-full" onClick={() => start(async () => { const r = await loadComments(chapterId, list[list.length - 1]?.id ?? null); setList([...list, ...r]); setMore(r.length >= 20); })}>{p("കൂടുതൽ", "Show more")}</button>}
        </div>
      )}

      {storyDone && (
        <div className="mt-6 rounded-[16px] bg-sheet/70 p-4 ring-1 ring-rule">
          <p className="flex items-center gap-2 font-semibold"><Gift size={18} aria-hidden /> {p("ഈ കഥ ഒരു കൂട്ടുകാരിക്ക് കൊടുക്കാം", "Give this story to a friend")}</p>
          <p className="mt-1 text-sm text-mute">{p("നിങ്ങളുടെ ലിങ്ക് വഴി ചേർന്നാൽ രണ്ടുപേർക്കും 7 ദിവസം ഫ്രീ.", "If they join with your link, you both get 7 days free.")}</p>
          <button type="button" onClick={sendInvite} className="btn btn-line mt-3 min-h-11 w-full">{copied === "invite" ? p("ലിങ്ക് കോപ്പി ആയി ✓", "Link copied ✓") : invite ? p("ലിങ്ക് അയയ്ക്കാം", "Send the link") : p("ലോഗിൻ ചെയ്ത് ലിങ്ക് എടുക്കാം", "Log in to get your link")}</button>
        </div>
      )}
      {!loggedIn && <p className="mt-2 text-center text-xs text-mute"><Link className="underline" href={loginHref}>{p("ലോഗിൻ ചെയ്യൂ", "Log in")}</Link> {p("ഇഷ്ടം അറിയിക്കാനും അഭിപ്രായം എഴുതാനും.", "to like and comment.")}</p>}
    </section>
  );
}
