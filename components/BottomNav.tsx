"use client";
import Link from "@/components/Link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Feather, House, Library, UserRound } from "lucide-react";
import { useT } from "@/lib/i18n/client";

/** Phone-only tab bar. 44px+ targets, safe-area aware, hidden on reading pages' print and on desktop. */
export default function BottomNav({ loggedIn, writer, writeHref }: { loggedIn: boolean; writer: boolean; writeHref: string }) {
  const path = usePathname();
  const t = useT();
  // the reading page stays clean (CLAUDE.md: never clutter it): the bar comes back only once the end of the chapter is on screen
  const reading = /^\/s\/[^/]+\/\d+/.test(path);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    if (!reading) return;
    setAtEnd(false);
    let io: IntersectionObserver | null = null;
    const hook = () => {
      const el = document.getElementById("chapter-end");
      if (!el) return false;
      io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting), { rootMargin: "0px 0px -30% 0px" });
      io.observe(el);
      return true;
    };
    const t = hook() ? null : setInterval(() => { if (hook() && t) clearInterval(t); }, 500);
    return () => { io?.disconnect(); if (t) clearInterval(t); };
  }, [reading, path]);
  if (reading && !atEnd) return null;
  // the Admin Console has its own tabs at the top
  if (path === "/admin" || path.startsWith("/admin/")) return null;
  const tabs = [
    // the four tabs Pratilipi readers already know: home, library, write, me
    { href: "/", ml: t("nav.tabHome"), icon: House, on: path === "/" || path.startsWith("/stories") || path.startsWith("/s/") || path.startsWith("/genre") || path.startsWith("/search") || path.startsWith("/writers") || path.startsWith("/w/") || path.startsWith("/store") },
    { href: "/library", ml: t("nav.library"), icon: Library, on: path.startsWith("/library") },
    // readers who are not writers yet land on the "become a writer" page
    { href: writer ? writeHref : "/become-a-writer", ml: t("nav.write"), icon: Feather, on: path === "/write" || path.startsWith("/write/") || path.startsWith("/become-a-writer") },
    { href: loggedIn ? "/account" : "/login", ml: loggedIn ? t("nav.me") : t("nav.login"), icon: UserRound, on: path.startsWith("/account") || path.startsWith("/login") },
  ];
  return (
    <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden print:hidden">
      <ul className="mx-auto flex max-w-md">
        {tabs.map(({ href, ml, icon: Icon, on }) => (
          <li key={ml} className="flex-1">
            <Link href={href} aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.8rem] ${on ? "font-bold text-ink" : "text-mute"}`}>
              <Icon size={22} aria-hidden strokeWidth={on ? 2.4 : 1.8} />
              <span className="leading-none">{ml}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
