"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { avatarSvg, type AvatarCfg } from "@/lib/avatar";

/** A drawn avatar (lib/avatar.ts). Animates only while on screen; a stable per-avatar delay so faces don't blink together. */
export default function AvatarArt({ cfg, size, still = false }: { cfg: AvatarCfg; size: number; still?: boolean }) {
  const uid = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const svg = useMemo(() => avatarSvg(cfg, uid), [cfg, uid]);
  const delay = useMemo(() => (Array.from(uid).reduce((a, c) => a + c.charCodeAt(0), 0) % 40) / 10, [uid]);
  useEffect(() => {
    const el = ref.current;
    if (!el || still || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, [still]);
  return (
    <span ref={ref} aria-hidden className={`av inline-block shrink-0 rounded-full ${still || !visible ? "av-paused" : ""}`}
      style={{ width: size, height: size, ["--av-d" as string]: `${delay}s` }}
      dangerouslySetInnerHTML={{ __html: svg }} />
  );
}
