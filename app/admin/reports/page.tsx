import { Flag } from "lucide-react";
import { requireRole } from "@/lib/guard";
import EmptyState from "../EmptyState";

export default async function Reports() {
  await requireRole(["admin"]);
  return (
    <section>
      <h1 className="text-3xl">Reports</h1>
      <EmptyState icon={Flag} title="No reports" text="Copyright and content reports from readers will land here, with the story and the reason (comes with comments and reporting in Stage 4)." />
    </section>
  );
}
