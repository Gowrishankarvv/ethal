import Link from "next/link";
import { Wallet } from "lucide-react";
import { requireRole } from "@/lib/guard";
import EmptyState from "../EmptyState";

export default async function Payouts() {
  await requireRole(["admin"]);
  return (
    <section>
      <h1 className="text-3xl">Payouts</h1>
      <EmptyState icon={Wallet} title="Monthly close comes in Stage 3" text="Until then, record manual UPI payouts per writer in the Overview table.">
        <p className="mt-[2.1rem]"><Link href="/admin" className="btn btn-ink min-h-11">Open Overview</Link></p>
      </EmptyState>
    </section>
  );
}
