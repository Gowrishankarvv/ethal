"use client";
import { useEffect, useState } from "react";
import { ArrowDown, BookOpen } from "lucide-react";
import { hasChosenReadMode, setReadMode, type ReadMode } from "@/lib/readMode";
import { usePick } from "@/lib/i18n/client";

/** First chapter on a new device: one quiet question, scroll (as in other reading apps) or pages (book). Asked once. */
export default function ReadModeChooser() {
  const p = usePick();
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!hasChosenReadMode()), []);
  if (!show) return null;
  const pick = (m: ReadMode) => { setReadMode(m); setShow(false); };
  const btn = "btn btn-line min-h-11 flex-1 gap-2";
  return (
    <div role="group" aria-label={p("വായിക്കുന്ന രീതി", "How to read")} className="mb-4 rounded-md bg-wash p-3">
      <p className="text-sm text-mute">{p("എങ്ങനെ വായിക്കണം? പിന്നീട് Aa-ൽ മാറ്റാം.", "How do you like to read? You can change it later in Aa.")}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" className={btn} onClick={() => pick("scroll")}><ArrowDown size={18} aria-hidden />{p("താഴേക്ക് സ്ക്രോൾ", "Scroll down")}</button>
        <button type="button" className={btn} onClick={() => pick("page")}><BookOpen size={18} aria-hidden />{p("പേജ് മറിച്ച്", "Turn pages")}</button>
      </div>
    </div>
  );
}
