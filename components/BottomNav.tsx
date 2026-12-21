"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Feather, Search, UserRound, Users } from "lucide-react";

/** Phone-only tab bar. 44px+ targets, safe-area aware, hidden on reading pages' print and on desktop. */
export default function BottomNav({ loggedIn, writer, writeHref }: { loggedIn: boolean; writer: boolean; writeHref: string }) {
  const path = usePathname();
  // the reading page stays clean (CLAUDE.md: never clutter it); chapter nav is at the end of the text
  if (/^\/s\/[^/]+\/\d+/.test(path)) return null;
  // the Admin Console has its own tabs at the top
  if (path === "/admin" || path.startsWith("/admin/")) return null;
  const tabs = [
    { href: "/", ml: "കഥകൾ", icon: BookOpen, on: path === "/" || path.startsWith("/s/") || path.startsWith("/genre") },
    { href: "/writers", ml: "എഴുത്തുകാർ", icon: Users, on: path.startsWith("/writers") || path.startsWith("/w/") },
    { href: "/search", ml: "തിരയുക", icon: Search, on: path.startsWith("/search") },
    ...(writer ? [{ href: writeHref, ml: "എഴുതുക", icon: Feather, on: path.startsWith("/write") }] : []),
    { href: loggedIn ? "/account" : "/login", ml: loggedIn ? "ഞാൻ" : "ലോഗിൻ", icon: UserRound, on: path.startsWith("/account") || path.startsWith("/login") },
  ];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden print:hidden">
      <ul className="mx-auto flex max-w-md">
        {tabs.map(({ href, ml, icon: Icon, on }) => (
          <li key={ml} className="flex-1">
            <Link href={href} aria-current={on ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.8rem] ${on ? "font-bold text-ink" : "text-mute"}`}>
              <Icon size={22} aria-hidden strokeWidth={on ? 2.4 : 1.8} />
              <span className="ml leading-none">{ml}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
