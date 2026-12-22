/** Kerala districts + two catch-alls. `value` is what writers.district stores (English, stable); `ml` is shown first. */
export const DISTRICTS = [
  { value: "Thiruvananthapuram", ml: "തിരുവനന്തപുരം" },
  { value: "Kollam", ml: "കൊല്ലം" },
  { value: "Pathanamthitta", ml: "പത്തനംതിട്ട" },
  { value: "Alappuzha", ml: "ആലപ്പുഴ" },
  { value: "Kottayam", ml: "കോട്ടയം" },
  { value: "Idukki", ml: "ഇടുക്കി" },
  { value: "Ernakulam", ml: "എറണാകുളം" },
  { value: "Thrissur", ml: "തൃശൂർ" },
  { value: "Palakkad", ml: "പാലക്കാട്" },
  { value: "Malappuram", ml: "മലപ്പുറം" },
  { value: "Kozhikode", ml: "കോഴിക്കോട്" },
  { value: "Wayanad", ml: "വയനാട്" },
  { value: "Kannur", ml: "കണ്ണൂർ" },
  { value: "Kasaragod", ml: "കാസർകോട്" },
  { value: "Outside Kerala", ml: "കേരളത്തിന് പുറത്ത്" },
  { value: "Abroad", ml: "വിദേശത്ത്" },
] as const;

export const districtOf = (v: string | null | undefined) => DISTRICTS.find((d) => d.value === v);
export const districtName = (v: string | null | undefined, lang: "ml" | "en") =>
  lang === "en" ? (districtOf(v)?.value ?? "") : (districtOf(v)?.ml ?? "");
