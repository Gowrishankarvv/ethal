import { BookOpen, Crown, Feather } from "lucide-react";
import { DEMO_ACCOUNTS, type DemoKind } from "@/lib/demo-login";
import { demoLogin } from "./actions";
import { getLang } from "@/lib/i18n/server";

const ICON = { reader: BookOpen, member: Crown, writer: Feather } as const;

/** Shown under the email form when NEXT_PUBLIC_DEMO_LOGIN=1. One tap opens a shared test account. */
export default async function DemoLogin() {
  const en = (await getLang()) === "en";
  return (
    <section aria-labelledby="demo-h" className="mt-10 rounded-lg border border-dashed border-rule p-4">
      <h2 id="demo-h" className="text-xl">{en ? "Demo login" : "ഡെമോ ലോഗിൻ"}</h2>
      <p className="mt-1 text-sm text-mute">{en ? "Try Ithaal with a shared test account. Nothing you do there is saved." : "പങ്കിട്ട ഒരു ടെസ്റ്റ് അക്കൗണ്ടിൽ ഇതൾ നോക്കൂ. അവിടെ ചെയ്യുന്നതൊന്നും സേവ് ആകില്ല."}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {(Object.keys(DEMO_ACCOUNTS) as DemoKind[]).map((k) => {
          const a = DEMO_ACCOUNTS[k], Icon = ICON[k];
          return (
            <form key={k} action={demoLogin}>
              <input type="hidden" name="kind" value={k} />
              <button className="btn btn-line min-h-11 w-full flex-col items-start gap-0 px-3 py-2 text-left">
                <span className="inline-flex items-center gap-1.5 font-bold"><Icon size={16} aria-hidden /><span>{en ? a.en : a.ml}</span></span>
                <span className="text-sm text-mute">{en ? a.note : a.noteMl}</span>
              </button>
            </form>
          );
        })}
      </div>
    </section>
  );
}
