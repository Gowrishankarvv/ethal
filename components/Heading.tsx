"use client";
import { useLang } from "@/lib/i18n/client";

/** Section heading in the interface language (Section 8: one language at a time). */
export default function Heading({ ml, en, as: Tag = "h2", className = "", children }: {
  ml: string; en?: string; as?: "h1" | "h2" | "h3"; className?: string; children?: React.ReactNode;
}) {
  const size = Tag === "h1" ? "text-3xl sm:text-4xl" : Tag === "h2" ? "text-2xl" : "text-xl";
  return (
    <div className={`flex min-w-0 flex-wrap items-end justify-between gap-x-4 gap-y-2 ${className}`}>
      <Tag className={`${size} min-w-0`}>{useLang() === "en" && en ? en : <span className="ml">{ml}</span>}</Tag>
      {children}
    </div>
  );
}
