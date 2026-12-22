import { Bar, CoverRow, Loading } from "@/components/Skeleton";

/** Home and any page without its own loading shape: a banner, a chip row and a shelf. */
export default function LoadingPage() {
  return (
    <Loading className="pt-2">
      <span aria-hidden className="sk block h-[17.5rem] rounded-2xl sm:h-[22rem]" />
      <div className="mt-5 flex gap-2 overflow-hidden">{Array.from({ length: 6 }, (_, i) => <Bar key={i} className="h-11 w-24 shrink-0 !rounded-full" />)}</div>
      <Bar className="mt-10 h-7 w-56" />
      <CoverRow className="mt-5" />
    </Loading>
  );
}
