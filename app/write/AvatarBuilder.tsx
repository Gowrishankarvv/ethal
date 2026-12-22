"use client";
import { useState, useTransition } from "react";
import { Dices } from "lucide-react";
import AvatarArt from "@/components/AvatarArt";
import { BACKGROUNDS, CLOTH_COLOURS, DEFAULT_AVATAR, HAIR_COLOURS, HIJAB_COLOURS, SKIN, parseAvatar, randomAvatar, type AvatarCfg } from "@/lib/avatar";
import { saveAvatarCfg } from "./actions";

type Opt<K extends keyof AvatarCfg> = { k: K; ml: string; en: string; kind: "swatch" | "pill"; opts: { v: AvatarCfg[K]; ml: string; en?: string; colour?: string }[] };

const HAIR_OPTS = [
  ["crop", "ക്രോപ്പ്", "Crop"], ["side", "സൈഡ്", "Side part"], ["wave", "തിര", "Wave"], ["curly", "ചുരുൾ", "Curly"], ["recede", "കഷണ്ടി", "Receding"],
  ["long", "നീണ്ട മുടി", "Long"], ["bun", "കൊണ്ട", "Bun"], ["braid", "പിന്നൽ", "Braid"], ["bob", "ബോബ്", "Bob"], ["afro", "ചുരുണ്ട നീളൻ", "Big curls"], ["hijab", "ഹിജാബ്", "Hijab"],
] as const;

export default function AvatarBuilder({ initial, hasPhoto, en, demo }: { initial: unknown; hasPhoto: boolean; en: boolean; demo: boolean }) {
  const [cfg, setCfg] = useState<AvatarCfg>(parseAvatar(initial) ?? DEFAULT_AVATAR);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const p = (ml: string, e: string) => (en ? e : ml);
  const set = <K extends keyof AvatarCfg>(k: K, v: AvatarCfg[K]) => { setCfg((c) => ({ ...c, [k]: v })); setMsg(null); };
  const hairColours = cfg.hair === "hijab" ? HIJAB_COLOURS : HAIR_COLOURS;
  const groups: Opt<keyof AvatarCfg>[] = [
    { k: "skin", ml: "നിറം", en: "Skin", kind: "swatch", opts: SKIN.map((c, i) => ({ v: i, ml: `${i + 1}`, colour: c })) },
    { k: "hair", ml: "മുടി", en: "Hair", kind: "pill", opts: HAIR_OPTS.map(([v, ml, e]) => ({ v, ml, en: e })) },
    { k: "hc", ml: cfg.hair === "hijab" ? "ഹിജാബിന്റെ നിറം" : "മുടിയുടെ നിറം", en: cfg.hair === "hijab" ? "Hijab colour" : "Hair colour", kind: "swatch", opts: hairColours.map((c, i) => ({ v: i, ml: `${i + 1}`, colour: c })) },
    { k: "face", ml: "താടി / മീശ", en: "Beard", kind: "pill", opts: [{ v: "none", ml: "ഇല്ല", en: "None" }, { v: "mous", ml: "മീശ", en: "Moustache" }, { v: "stub", ml: "കുറ്റിത്താടി", en: "Stubble" }, { v: "beard", ml: "താടി", en: "Beard" }] },
    { k: "glasses", ml: "കണ്ണട", en: "Glasses", kind: "pill", opts: [{ v: false, ml: "ഇല്ല", en: "No" }, { v: true, ml: "ഉണ്ട്", en: "Yes" }] },
    { k: "bindi", ml: "പൊട്ട്", en: "Bindi", kind: "pill", opts: [{ v: false, ml: "ഇല്ല", en: "No" }, { v: true, ml: "ഉണ്ട്", en: "Yes" }] },
    { k: "ear", ml: "കമ്മൽ", en: "Earrings", kind: "pill", opts: [{ v: "none", ml: "ഇല്ല", en: "None" }, { v: "stud", ml: "സ്റ്റഡ്", en: "Studs" }, { v: "jhumka", ml: "ജിമിക്കി", en: "Jhumka" }] },
    { k: "cloth", ml: "വസ്ത്രം", en: "Clothes", kind: "pill", opts: [{ v: "collar", ml: "ഷർട്ട്", en: "Shirt" }, { v: "tee", ml: "ടീ-ഷർട്ട്", en: "T-shirt" }, { v: "kurta", ml: "കുർത്ത", en: "Kurta" }, { v: "saree", ml: "സാരി", en: "Saree" }, { v: "dupatta", ml: "ചുരിദാർ", en: "Churidar" }] },
    { k: "cc", ml: "വസ്ത്രത്തിന്റെ നിറം", en: "Clothes colour", kind: "swatch", opts: CLOTH_COLOURS.map((c, i) => ({ v: i, ml: `${i + 1}`, colour: c })) },
    { k: "bg", ml: "പശ്ചാത്തലം", en: "Background", kind: "swatch", opts: BACKGROUNDS.map((c, i) => ({ v: i, ml: `${i + 1}`, colour: c })) },
  ] as Opt<keyof AvatarCfg>[];
  return (
    <div className="mt-4 grid gap-6 rounded-[18px] bg-sheet/70 p-4 ring-1 ring-rule backdrop-blur sm:grid-cols-[12rem_1fr]">
      <div className="flex flex-col items-center gap-3">
        <AvatarArt cfg={cfg} size={176} />
        <button type="button" onClick={() => { setCfg(randomAvatar()); setMsg(null); }} className="btn btn-line min-h-11 w-full"><Dices size={18} aria-hidden /> {p("ഭാഗ്യം നോക്കാം", "Surprise me")}</button>
        <button type="button" disabled={pending || demo} className="btn btn-red min-h-11 w-full"
          onClick={() => start(async () => { const err = await saveAvatarCfg(JSON.stringify(cfg)); setMsg(err ?? p("സേവ് ആയി ✓", "Saved ✓")); })}>
          {pending ? p("സേവ് ചെയ്യുന്നു…", "Saving…") : p("ഈ അവതാർ ഉപയോഗിക്കാം", "Use this avatar")}
        </button>
        {hasPhoto && <p className="text-center text-xs text-mute">{p("സേവ് ചെയ്താൽ ഇപ്പോഴത്തെ ഫോട്ടോ മാറും.", "Saving replaces your current photo.")}</p>}
        <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold">{msg}</p>
      </div>
      <div className="grid gap-3">
        {groups.map((g) => (
          <fieldset key={g.k}>
            <legend className="mb-1.5 text-[.85rem] font-semibold text-mute">{en ? g.en : g.ml}</legend>
            <div className="flex flex-wrap gap-2">
              {g.opts.map((o) => {
                const on = cfg[g.k] === o.v;
                return g.kind === "swatch" ? (
                  <button key={String(o.v)} type="button" aria-pressed={on} aria-label={`${en ? g.en : g.ml} ${o.ml}`} onClick={() => set(g.k, o.v)}
                    className={`size-9 rounded-full ring-1 ring-rule transition ${on ? "outline outline-2 outline-offset-2 outline-ink" : ""}`} style={{ background: o.colour }} />
                ) : (
                  <button key={String(o.v)} type="button" aria-pressed={on} onClick={() => set(g.k, o.v)}
                    className={`chip !min-h-9 !px-3 text-sm ${on ? "chip-on" : ""} ${en ? "" : "ml"}`}>{en ? o.en : o.ml}</button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
