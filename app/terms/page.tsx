import type { Metadata } from "next";
import Link from "@/components/Link";
import LegalPage from "@/components/LegalPage";
import { getLang } from "@/lib/i18n/server";
import { LEGAL, or } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of use · Ithaal" };

export default async function Terms() {
  const en = (await getLang()) === "en";
  return (
    <LegalPage en={en} current="/terms" title="Terms of use"
      ml={<p>ഇതൾ നടത്തുന്നത് {LEGAL.company} ആണ്. ഇവിടെ വായിക്കുമ്പോഴും എഴുതുമ്പോഴും ഈ നിബന്ധനകൾ ബാധകമാണ്. എഴുത്തുകാരന്റെ കഥ എഴുത്തുകാരന്റേതു തന്നെ; അത് കാണിക്കാനുള്ള അനുമതി മാത്രമാണ് ഞങ്ങൾക്ക്. മറ്റൊരാളുടെ രചന പകർത്തുകയോ ആരെയും ഉപദ്രവിക്കുകയോ ചെയ്യരുത്. അംഗത്വം ഒറ്റത്തവണ പണമടയ്ക്കലാണ്, തനിയെ പുതുക്കില്ല.</p>}>
      <p>These terms are an agreement between you and {LEGAL.company} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), which runs {LEGAL.brand}, a website and app for reading and publishing Malayalam stories (the &ldquo;Service&rdquo;). By using the Service you agree to these terms and to our <Link href="/privacy">Privacy policy</Link>.</p>

      <h2>1. Who can use Ithaal</h2>
      <p>You must be 18 or older, or use the Service with the consent and supervision of a parent or guardian. Some stories are marked for adult readers; please respect those labels.</p>

      <h2>2. Your account</h2>
      <p>You sign in with your mobile number and a one-time code. Keep your phone and codes to yourself: you are responsible for what happens on your account. Tell us at once if you think someone else has used it.</p>

      <h2>3. Reading and membership</h2>
      <ul>
        <li>Many chapters are free. Some chapters are for members, or open to members first.</li>
        <li>Membership is a one-time payment for a fixed number of days, at the price shown on the <Link href="/membership">Membership</Link> page before you pay. It does not renew by itself. Paying again adds more days.</li>
        <li>Payments are handled by Razorpay. We never see or store your full card, UPI PIN or bank details.</li>
        <li>Refunds follow our <Link href="/refunds">Refund policy</Link>.</li>
        <li>Membership is for your personal reading. You may not copy, download in bulk, resell or republish stories.</li>
      </ul>

      <h2>3a. Bookstore</h2>
      <p>Writers may sell printed copies of their books in the Bookstore. The writer posts the book; {LEGAL.company} takes the payment and keeps a commission of the book price. Books are prepaid, shipped within India, and covered by our <Link href="/shipping">Shipping policy</Link> and <Link href="/refunds">Refund policy</Link>.</p>

      <h2>4. Writers and their work</h2>
      <ul>
        <li>Writers keep the copyright in everything they publish. By publishing, a writer gives us a non-exclusive, worldwide, royalty-free licence to host, show, format and promote that work on the Service and in our marketing, for as long as it stays published, and for a reasonable time after to clear copies and caches.</li>
        <li>A writer can unpublish their work at any time.</li>
        <li>Writers must only publish work they wrote themselves or have the right to publish.</li>
        <li>Writers approved for earnings receive a share of membership money under the earnings terms shown in the writer desk. Payouts may need PAN and bank or UPI details, and taxes are deducted where the law requires.</li>
      </ul>

      <h2>5. What is not allowed</h2>
      <ul>
        <li>Copying or plagiarising someone else&apos;s writing.</li>
        <li>Content that is illegal in India, sexual content involving minors, hate speech, threats, harassment, or content that shares someone&apos;s private information.</li>
        <li>Pretending to be someone else, spam, fake accounts or fake reads, follows or ratings.</li>
        <li>Scraping the Service, or trying to break its security or get around paid access.</li>
      </ul>
      <p>We may remove content or suspend accounts that break these rules, and we act on valid legal notices. To report content, write to the Grievance Officer listed on our <Link href="/contact">Contact</Link> page.</p>

      <h2>6. The Service</h2>
      <p>We work to keep the Service running well, but it is provided &ldquo;as is&rdquo; and may sometimes be unavailable or change. Stories are the views of their writers, not ours. To the extent the law allows, our total liability to you is limited to the amount you paid us in the 3 months before the claim.</p>

      <h2>7. Changes and ending</h2>
      <p>We may update these terms; the date above shows the latest version, and we will tell you on the Service about important changes. You can stop using the Service at any time and ask us to delete your account.</p>

      <h2>8. Law and disputes</h2>
      <p>These terms are governed by the laws of India. Courts at {or(LEGAL.city)}, {LEGAL.state} have jurisdiction. Please write to us first; most problems can be solved quickly.</p>
    </LegalPage>
  );
}
