import Link from "@/components/Link";
import FollowersLabel from "./FollowersLabel";
import { BadgeCheck } from "lucide-react";
import { T } from "@/lib/i18n/client";
import AvatarArt from "./AvatarArt";
import { parseAvatar } from "@/lib/avatar";

export function Avatar({ name, url, cfg, size = 56, still }: { name: string; url?: string | null; cfg?: unknown; size?: number; still?: boolean }) {
  // a photo wins; then a drawn avatar (0015); then the first letter
  const drawn = !url && cfg ? parseAvatar(cfg) : null;
  if (drawn) return <AvatarArt cfg={drawn} size={size} still={still} />;
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" width={size} height={size} loading="lazy" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  // first Malayalam letter cluster (or first letter) on a notebook-blue disc
  const letter = Array.from(new Intl.Segmenter("ml", { granularity: "grapheme" }).segment(name.trim()))[0]?.segment ?? "?";
  return (
    <span aria-hidden className="ml flex shrink-0 items-center justify-center rounded-full bg-wash font-bold text-ink ring-1 ring-rule"
      style={{ width: size, height: size, fontSize: size * 0.42 }}>{letter}</span>
  );
}

export function MonetizedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-ok/10 px-1.5 py-0.5 text-xs font-bold text-ok" >
      <BadgeCheck size={14} aria-hidden /> <T k="monetized" />
    </span>
  );
}

/** Small writer card for strips and lists. */
export default function WriterCard({ w }: { w: { slug: string; pen_name: string; avatar_url: string | null; avatar_cfg?: unknown; bio?: string | null; followers_count: number; monetization_status?: string; stories_count?: number } }) {
  return (
    <Link href={`/w/${w.slug}`} className="flex h-full min-w-0 flex-col items-center gap-2 rounded-md bg-sheet p-4 text-center ring-1 ring-rule hover:ring-ink">
      <Avatar name={w.pen_name} url={w.avatar_url} cfg={w.avatar_cfg} size={72} />
      <span translate="no" className="ml line-clamp-2 font-bold leading-snug [overflow-wrap:anywhere]">{w.pen_name}</span>
      {w.bio && <span translate="no" className="ml line-clamp-2 text-sm leading-snug text-ink/80">{w.bio}</span>}
      <span className="text-sm text-mute"><FollowersLabel n={w.followers_count} /></span>
      {typeof w.stories_count === "number" && <span className="text-sm text-mute">{w.stories_count === 1 ? <T k="stories.one" /> : <T k="stories.count" vars={{ n: w.stories_count }} />}</span>}
      {w.monetization_status === "approved" && <MonetizedBadge />}
    </Link>
  );
}
