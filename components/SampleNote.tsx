import { supabaseReady } from "@/lib/config";
export default function SampleNote() {
  if (supabaseReady()) return null;
  return (
    <p className="mb-6 rounded-md bg-wash px-4 py-2 text-sm text-mute">
      These are sample stories. Real stories appear once the database is connected (<a className="underline" href="/setup">setup</a>).
    </p>
  );
}
