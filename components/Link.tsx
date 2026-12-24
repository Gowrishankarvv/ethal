"use client";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * next/link without viewport prefetch. A page full of cards used to prefetch every link at once (dozens of server
 * calls on a phone network), which made the app feel stuck. Now a link is fetched only when a finger or mouse
 * comes near it (touchstart / pointer enter / focus), so the tap still opens fast.
 */
export default function Link({ prefetch, onPointerEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const router = useRouter();
  const href = typeof props.href === "string" ? props.href : props.href.pathname ?? "";
  const warm = () => { if (prefetch !== false && href.startsWith("/")) router.prefetch(href); };
  return (
    <NextLink {...props} prefetch={false}
      onPointerEnter={(e) => { warm(); onPointerEnter?.(e); }}
      onTouchStart={(e) => { warm(); onTouchStart?.(e); }}
      onFocus={(e) => { warm(); onFocus?.(e); }} />
  );
}
