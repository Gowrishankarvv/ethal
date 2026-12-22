import { Bar, CoverRow, Loading } from "@/components/Skeleton";

export default function LoadingStories() {
  return (
    <Loading className="pt-4">
      <Bar className="h-9 w-48" />
      <div className="mt-5 flex gap-2 overflow-hidden">{Array.from({ length: 5 }, (_, i) => <Bar key={i} className="h-11 w-24 shrink-0 !rounded-full" />)}</div>
      <CoverRow n={12} className="mt-8" />
    </Loading>
  );
}
