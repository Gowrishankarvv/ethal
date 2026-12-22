import { Bar, Loading } from "@/components/Skeleton";

/** Admin Console pages: a title and table rows (English UI, so no Malayalam shapes). */
export default function LoadingAdmin() {
  return (
    <Loading className="pt-2">
      <Bar className="h-8 w-56" />
      <div className="mt-6 space-y-2">{Array.from({ length: 8 }, (_, i) => <Bar key={i} className="h-10 w-full" />)}</div>
    </Loading>
  );
}
