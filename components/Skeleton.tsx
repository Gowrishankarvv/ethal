import { L } from "@/lib/i18n/client";

/**
 * Loading shapes in the notebook palette (app/** /loading.tsx). They hold the page's layout while the server
 * answers, so nothing jumps when the real page arrives. The pulse stops with prefers-reduced-motion.
 */
export const Bar = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => <span aria-hidden className={`sk block rounded ${className}`} style={style} />;
export const CoverBox = ({ className = "" }: { className?: string }) => <span aria-hidden className={`sk block aspect-[2/3] rounded-[3px_8px_8px_3px] ${className}`} />;

/** Read out once, so a screen reader knows the page is coming. */
export function Loading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only"><L ml="തുറക്കുന്നു…" en="Loading…" /></span>
      {children}
    </div>
  );
}

/** A row of book covers with two lines under each (shelves, story lists). */
export function CoverRow({ n = 6, className = "" }: { n?: number; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6 ${className}`}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={i >= 2 ? "max-sm:hidden" : ""}>
          <CoverBox />
          <Bar className="mt-2 h-4 w-4/5" />
          <Bar className="mt-1.5 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
