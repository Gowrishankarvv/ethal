/**
 * Demo login (NEXT_PUBLIC_DEMO_LOGIN=1): three shared test accounts anyone can open from /login.
 * Never an admin account. Demo sessions can read and look around, but cannot change anything others see
 * (publish, follow, rate, pay, edit profiles): those actions check isDemoUser() on the server.
 * LAUNCH BLOCKER: set NEXT_PUBLIC_DEMO_LOGIN=0 in Vercel before the public launch.
 */
export const demoOn = () => process.env.NEXT_PUBLIC_DEMO_LOGIN === "1";

export const DEMO_ACCOUNTS = {
  reader: { email: "demo.reader2@thaal.invalid", ml: "വായനക്കാരി", en: "Reader", note: "Free chapters only", noteMl: "സൗജന്യ അധ്യായങ്ങൾ മാത്രം", next: "/" },
  member: { email: "demo.reader1@thaal.invalid", ml: "അംഗം", en: "Member", note: "All chapters open", noteMl: "എല്ലാ അധ്യായങ്ങളും തുറന്നത്", next: "/" },
  writer: { email: "demo.writer1@thaal.invalid", ml: "എഴുത്തുകാരി", en: "Writer", note: "Writer desk", noteMl: "എഴുത്തുമേശ", next: "/write" },
} as const;
export type DemoKind = keyof typeof DEMO_ACCOUNTS;

export const DEMO_DOMAIN = "@thaal.invalid";
export const isDemoUser = (u: { email?: string | null } | null | undefined) => !!u?.email?.toLowerCase().endsWith(DEMO_DOMAIN);
export const DEMO_READ_ONLY = "Demo account: this is not saved. Log in with your own account to do this.";
export const DEMO_READ_ONLY_ML = "ഡെമോ അക്കൗണ്ട്: ഇത് സേവ് ആകില്ല. ഇതിന് സ്വന്തം അക്കൗണ്ടിൽ ലോഗിൻ ചെയ്യൂ.";
