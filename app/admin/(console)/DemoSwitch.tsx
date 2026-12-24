import Link from "@/components/Link";

/** "Hide demo data" as a link styled like a switch: works without JS, and the state lives in the URL (?demo=1 shows demo). */
export default function DemoSwitch({ hidden, href }: { hidden: boolean; href: string }) {
  return (
    <Link href={href} role="switch" aria-checked={hidden} className="flex min-h-11 items-center gap-2 text-sm">
      <span aria-hidden className={`relative h-[22px] w-10 rounded-full transition-colors ${hidden ? "bg-ink" : "bg-rule"}`}>
        <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-paper transition-[left] ${hidden ? "left-[21px]" : "left-[3px]"}`} />
      </span>
      Hide demo data
    </Link>
  );
}
