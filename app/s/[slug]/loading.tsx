import { Bar, CoverBox, Loading } from "@/components/Skeleton";

/** Story page: cover beside title, blurb and the chapter list. */
export default function LoadingStory() {
  return (
    <Loading className="grid gap-8 pt-4 sm:grid-cols-[260px_1fr]">
      <CoverBox className="mx-auto w-40 sm:w-full" />
      <div>
        <Bar className="h-4 w-40" />
        <Bar className="mt-3 h-10 w-3/4" />
        <Bar className="mt-5 h-4 w-full" /><Bar className="mt-2 h-4 w-11/12" /><Bar className="mt-2 h-4 w-2/3" />
        <Bar className="mt-6 h-12 w-44" />
        <div className="mt-10 space-y-3">{Array.from({ length: 5 }, (_, i) => <Bar key={i} className="h-12 w-full" />)}</div>
      </div>
    </Loading>
  );
}
