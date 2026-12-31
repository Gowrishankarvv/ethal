"use client";
import Link from "@/components/Link";
import { usePathname } from "next/navigation";
import { BadgeCheck, Flag, Gauge, GalleryHorizontal, Library, ReceiptIndianRupee, Settings, ShieldCheck, UserRound, Users, Wallet, BookOpen } from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: Gauge },
  { href: "/admin/content", label: "Content", icon: Library },
  { href: "/admin/banners", label: "Banners", icon: GalleryHorizontal },
  { href: "/admin/users", label: "Users", icon: UserRound },
  { href: "/admin/writers", label: "Writers", icon: Users },
  { href: "/admin/applications", label: "Applications", icon: BadgeCheck },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/orders", label: "Orders", icon: ReceiptIndianRupee },
  { href: "/admin/books", label: "Books", icon: BookOpen },
  { href: "/admin/payouts", label: "Payouts", icon: Wallet },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/security", label: "Security", icon: ShieldCheck },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:overflow-visible lg:px-0">
      <p className="mb-2 hidden text-sm font-bold text-mute lg:block">Admin Console</p>
      <ul className="flex gap-1 lg:sticky lg:top-4 lg:flex-col">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
          return (
            <li key={href} className="shrink-0">
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-md px-3 text-[15px] ${on ? "bg-ink font-bold text-on-ink" : "text-mute hover:bg-wash hover:text-ink"}`}>
                <Icon size={18} aria-hidden /> {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
