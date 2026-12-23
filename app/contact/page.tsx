import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { getLang } from "@/lib/i18n/server";
import { LEGAL, or } from "@/lib/legal";

export const metadata: Metadata = { title: "Contact · Ithal" };

export default async function Contact() {
  const en = (await getLang()) === "en";
  const mail = LEGAL.email ? <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : or("");
  return (
    <LegalPage en={en} current="/contact" title="Contact us"
      ml={<p>സംശയങ്ങൾക്കും പരാതികൾക്കും പണമടയ്ക്കൽ പ്രശ്നങ്ങൾക്കും ഇമെയിൽ അയയ്ക്കൂ. രണ്ട് പ്രവൃത്തി ദിവസത്തിനകം മറുപടി തരും. മെസേജിൽ നിങ്ങളുടെ രജിസ്റ്റർ ചെയ്ത ഫോൺ നമ്പർ ചേർക്കൂ.</p>}>
      <p>Questions, payment problems, writer earnings or something you want removed: write to us and we reply within 2 working days. Please include your registered mobile number, but never a login code.</p>
      <h2>Support</h2>
      <p>Email: {mail}{LEGAL.phone && <><br />Phone: {LEGAL.phone}</>}</p>
      <h2>Company</h2>
      <p>{LEGAL.company}<br />CIN: {LEGAL.cin}<br />Registered office: {LEGAL.address}<br />Office: {LEGAL.office}<br /><a href={`https://${LEGAL.website}`} rel="noopener">{LEGAL.website}</a></p>
      <h2>Grievance Officer</h2>
      <p>For complaints about content or your personal data, under the IT Rules, 2021 and the DPDP Act, 2023:<br />{or(LEGAL.grievanceOfficer)}, Email: {mail}<br />We acknowledge complaints within 24 hours and resolve them within 15 days.</p>
    </LegalPage>
  );
}
