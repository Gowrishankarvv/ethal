import type { LucideIcon } from "lucide-react";

export default function EmptyState({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="margin ruled mt-4 bg-sheet py-[2.1rem] pr-5">
      <Icon size={28} aria-hidden className="text-mute" />
      <p className="text-xl font-bold">{title}</p>
      <p className="text-mute">{text}</p>
      {children}
    </div>
  );
}
