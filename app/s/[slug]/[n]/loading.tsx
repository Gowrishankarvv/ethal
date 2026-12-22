import { Bar, Loading } from "@/components/Skeleton";

/** Chapter: the ruled page with its margin line, empty, so the reading column does not move when text arrives. */
export default function LoadingChapter() {
  return (
    <Loading className="mx-auto max-w-2xl">
      <Bar className="mt-2 h-4 w-48" />
      <Bar className="mt-3 h-9 w-2/3" />
      <div className="margin ruled mt-6 h-[70vh] bg-sheet py-[2.1rem] pr-4 sm:pr-6">
        {[92, 100, 96, 88, 100, 72].map((w, i) => <Bar key={i} className="mb-[1.35rem] mt-[.35rem] h-3.5 opacity-70" style={{ width: `${w}%` }} />)}
      </div>
    </Loading>
  );
}
