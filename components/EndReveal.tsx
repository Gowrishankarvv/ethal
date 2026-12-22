"use client";
import { useEffect, useState, type ReactNode } from "react";
import { CHAPTER_DONE_EVENT } from "@/lib/readMode";

/** Keeps the end of a chapter out of the way until the reader has finished the text (see PagedReader). */
export default function EndReveal({ children }: { children: ReactNode }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const on = (e: Event) => { if ((e as CustomEvent<boolean>).detail) setDone(true); }; // once seen, it stays: turning back must not make the page below jump
    window.addEventListener(CHAPTER_DONE_EVENT, on);
    return () => window.removeEventListener(CHAPTER_DONE_EVENT, on);
  }, []);
  return <div hidden={!done} className="end-reveal">{children}</div>;
}
