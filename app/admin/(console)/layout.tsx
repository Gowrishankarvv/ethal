import { requireRole } from "@/lib/guard";
import AdminNav from "./AdminNav";

/** Admin Console shell: side nav on desktop, scrollable tab row on phones. Every page also checks the role itself. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin"]);
  return (
    <div className="grid gap-6 lg:grid-cols-[12rem_1fr]">
      <AdminNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
