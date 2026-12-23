/**
 * Business details shown on the legal pages (Terms, Privacy, Refunds, Contact).
 * Razorpay and the IT Rules 2021 need these to be real before going live: fill every TODO.
 */
export const LEGAL = {
  company: "IGORAZA PRIVATE LIMITED",
  brand: "Ithal (ഇതൾ)",
  website: "igoraza.com",
  address: "", // TODO registered office address, as on the certificate of incorporation
  city: "", // TODO city for the courts clause, e.g. "Kochi"
  state: "Kerala",
  email: "support@igoraza.com", // mailbox must exist before launch
  phone: "", // optional
  grievanceOfficer: "", // TODO name of the Grievance Officer (IT Rules 2021)
  updated: "23 December 2026",
};

export const TBD = "[to be added]";
export const or = (v: string) => v || TBD;
export const siteUrl = () => {
  const d = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return d ? `https://${d}` : "https://ethal-xi.vercel.app";
};
