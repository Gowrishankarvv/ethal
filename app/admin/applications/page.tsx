import { BadgeCheck } from "lucide-react";
import { requireRole } from "@/lib/guard";
import EmptyState from "../EmptyState";

export default async function Applications() {
  await requireRole(["admin"]);
  return (
    <section>
      <h1 className="text-3xl">Monetization applications</h1>
      <EmptyState icon={BadgeCheck} title="No applications yet" text="When a writer reaches the follower, chapter and age goals and applies, the application shows here for review (Stage 2b)." />
    </section>
  );
}
