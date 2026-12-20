import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Previous / page x of y / More. Server-rendered links, so pages are shareable and work without JS. */
export default function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-3">
      {page > 1 ? <Link href={href(page - 1)} className="btn btn-line min-h-11"><ChevronLeft size={18} aria-hidden /> <span className="ml">മുമ്പത്തെ</span></Link> : <span />}
      <span className="text-sm text-mute">{page} / {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="btn btn-ink min-h-11"><span className="ml">കൂടുതൽ</span> More <ChevronRight size={18} aria-hidden /></Link> : <span />}
    </nav>
  );
}
