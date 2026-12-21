/** One series of daily bars (server-rendered). Hover or focus a bar for its value; "Show as table" lists every day. */
export default function Bars({ title, total, days, values, fmt, tone }: {
  title: string; total: string; days: string[]; values: number[]; fmt: (n: number) => string; tone: "ink" | "ok";
}) {
  const max = Math.max(1, ...values);
  const label = (d: string) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return (
    <figure className="mt-4">
      <figcaption className="flex justify-between gap-3 text-sm"><span>{title}</span><b className="tabular-nums">{total}</b></figcaption>
      <ol aria-label={title} className="mt-2 flex h-28 items-end gap-[2px] border-b border-rule">
        {values.map((v, i) => (
          <li key={days[i]} tabIndex={0} title={`${label(days[i])}: ${fmt(v)}`} aria-label={`${label(days[i])}: ${fmt(v)}`}
            className="group relative flex h-full flex-1 items-end outline-none">
            <span className={`block w-full rounded-t-[3px] ${tone === "ink" ? "bg-ink" : "bg-ok"} group-hover:opacity-70 group-focus:opacity-70`}
              style={{ height: v > 0 ? `${Math.max(2, (v / max) * 100)}%` : "1px", opacity: v > 0 ? undefined : 0.3 }} />
          </li>
        ))}
      </ol>
      <div className="mt-1 flex justify-between text-xs text-mute"><span>{label(days[0])}</span><span>{label(days[Math.floor(days.length / 2)])}</span><span>{label(days[days.length - 1])}</span></div>
      <details className="mt-1 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-mute">Show as table</summary>
        <table className="w-full max-w-sm text-left tabular-nums">
          <tbody className="divide-y divide-rule">
            {days.map((d, i) => <tr key={d}><td className="py-1">{label(d)}</td><td className="text-right">{fmt(values[i])}</td></tr>)}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
