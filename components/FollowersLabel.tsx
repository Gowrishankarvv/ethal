import { T } from "@/lib/i18n/client";

/** "12 പിന്തുടരുന്നവർ" / "12 followers", in the interface language. */
export default function FollowersLabel({ n }: { n: number }) {
  return <span className="tabular-nums"><T k={n === 1 ? "followers.one" : "followers"} vars={{ n }} /></span>;
}
