/**
 * Business details shown on the legal pages (Terms, Privacy, Refunds, Contact).
 * Razorpay and the IT Rules 2021 need these to be real before going live: fill every TODO.
 */
export const LEGAL = {
  company: "IGORAZA PRIVATE LIMITED",
  brand: "Ithal (ഇതൾ)",
  website: "igoraza.com",
  cin: "U62099KL2023PTC082259",
  address: "156/5B1 Paadathuchira, Irumpanchira, Cherthala, Alappuzha, Kerala 688540", // registered office (MCA)
  office: "6th Floor, HiLITE Business Park, HiLITE City, Kozhikode, Kerala 673014", // TODO add the unit number
  city: "Alappuzha", // courts: district of the registered office
  state: "Kerala",
  email: "team@igoraza.com", // listed on igoraza.com
  phone: "", // optional
  grievanceOfficer: "Gowrisankar V V, Managing Director",
  updated: "23 December 2026",
};

export const TBD = "[to be added]";
export const or = (v: string) => v || TBD;
export const siteUrl = () => {
  const d = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
  return d ? `https://${d}` : "https://ethal-xi.vercel.app";
};
