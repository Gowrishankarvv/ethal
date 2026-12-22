import { Bar, Loading } from "@/components/Skeleton";

export default function LoadingWriters() {
  return (
    <Loading className="pt-4">
      <Bar className="h-9 w-56" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-lg p-4 ring-1 ring-rule">
            <span aria-hidden className="sk size-14 shrink-0 rounded-full" />
            <div className="flex-1"><Bar className="h-5 w-2/3" /><Bar className="mt-2 h-3.5 w-1/2" /></div>
          </div>
        ))}
      </div>
    </Loading>
  );
}
