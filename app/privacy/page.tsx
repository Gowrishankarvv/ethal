import type { Metadata } from "next";
import Link from "@/components/Link";
import LegalPage from "@/components/LegalPage";
import { getLang } from "@/lib/i18n/server";
import { LEGAL, or } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy policy · Ithaal" };

export default async function Privacy() {
  const en = (await getLang()) === "en";
  return (
    <LegalPage en={en} current="/privacy" title="Privacy policy"
      ml={<p>നിങ്ങളുടെ ഫോൺ നമ്പർ, പേര്, വായന വിവരങ്ങൾ എന്നിവ സേവനം നടത്താൻ മാത്രമാണ് ഉപയോഗിക്കുന്നത്. ഞങ്ങൾ നിങ്ങളുടെ വിവരങ്ങൾ വിൽക്കില്ല. കാർഡ്/UPI വിവരങ്ങൾ Razorpay ആണ് കൈകാര്യം ചെയ്യുന്നത്, ഞങ്ങൾ സൂക്ഷിക്കില്ല. അക്കൗണ്ട് മായ്ക്കാൻ എപ്പോൾ വേണമെങ്കിലും ആവശ്യപ്പെടാം.</p>}>
      <p>{LEGAL.company} runs {LEGAL.brand}. This policy explains what personal data we collect, why, and your choices. It follows India&apos;s Digital Personal Data Protection Act, 2023 and the IT Act, 2000.</p>

      <h2>1. What we collect</h2>
      <ul>
        <li><b>Account:</b> your mobile number, display name, and, if you write, your pen name, bio and profile picture.</li>
        <li><b>Reading:</b> chapters you open, where you stopped, follows, likes, ratings and comments.</li>
        <li><b>Payments:</b> the amount, date and status of each payment, and Razorpay&apos;s payment reference. Card, UPI and bank details go straight to Razorpay; we never receive them.</li>
        <li><b>Writer earnings:</b> if you apply for earnings, the PAN and payout details you give us.</li>
        <li><b>Device:</b> basic technical data such as browser type and IP address, and, if you turn them on, a notification token so we can send you new-chapter alerts.</li>
        <li><b>On your device:</b> reading settings, bookmarks and your place in a chapter are kept in your browser&apos;s storage.</li>
      </ul>

      <h2>2. Why we use it</h2>
      <ul>
        <li>To sign you in, show you stories and remember where you stopped.</li>
        <li>To run memberships and pay writers their share.</li>
        <li>To send the notifications you asked for, and service messages such as login codes.</li>
        <li>To keep the Service safe, stop abuse and meet legal duties.</li>
        <li>To understand, in total, what readers enjoy so we can improve the Service.</li>
      </ul>
      <p>We do not sell your personal data, and we do not show third-party ads based on it.</p>

      <h2>3. Who we share it with</h2>
      <p>Only with companies that help us run the Service, under contracts that limit their use of it: hosting and database providers, Razorpay for payments, and SMS providers for login codes. Some of these may store data on servers outside India. Writers see the pen names of readers who comment or follow them, but not their phone numbers. We share data with authorities only when the law requires it.</p>

      <h2>4. How long we keep it</h2>
      <p>We keep your data while your account is open. When you ask us to delete your account we remove your personal data within 30 days, except payment and tax records, which the law requires us to keep for up to 8 years.</p>

      <h2>5. Your rights</h2>
      <p>You can ask to see, correct or delete your data, or withdraw consent for optional uses such as notifications (you can also turn notifications off in your browser at any time). Write to the Grievance Officer below. We reply within 30 days.</p>

      <h2>6. Children</h2>
      <p>The Service is meant for adults. A person under 18 may use it only with a parent or guardian&apos;s consent. We do not knowingly track or target children.</p>

      <h2>7. Security</h2>
      <p>We use encrypted connections, access rules on our database, and keep secret keys away from the app. No system is perfectly secure; if a breach affects you, we will tell you and the authorities as the law requires.</p>

      <h2>8. Grievance Officer</h2>
      <p>{or(LEGAL.grievanceOfficer)}<br />{LEGAL.company}<br />{LEGAL.address}<br />Email: {or(LEGAL.email)}</p>
      <p>See also our <Link href="/terms">Terms of use</Link>.</p>
    </LegalPage>
  );
}
