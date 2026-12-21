/** "12 പിന്തുടരുന്നവർ · followers": Malayalam first, English label after; the pair never splits inside a word. */
export default function FollowersLabel({ n }: { n: number }) {
  return (
    <span className="tabular-nums">
      {n} <span className="ml">പിന്തുടരുന്നവർ</span> · <span className="whitespace-nowrap">{n === 1 ? "follower" : "followers"}</span>
    </span>
  );
}
