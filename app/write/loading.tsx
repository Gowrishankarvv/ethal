import { Bar, CoverRow, Loading } from "@/components/Skeleton";

/** Writer desk: name, four stat tiles, the story shelf. */
export default function LoadingDesk() {
  return (
    <Loading className="pt-4">
      <div className="flex items-center gap-3"><span aria-hidden className="sk size-12 rounded-full" /><Bar className="h-8 w-48" /></div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Bar key={i} className="h-24 !rounded-lg" />)}</div>
      <Bar className="mt-6 h-28 w-full !rounded-lg" />
      <Bar className="mt-10 h-7 w-40" />
      <CoverRow n={4} className="mt-5" />
    </Loading>
  );
}
