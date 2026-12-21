/** Story types. `value` is what stories.genre stores; `ml` is shown first everywhere. */
export const GENRES = [
  { value: "Novel", ml: "നോവൽ", slug: "novel", tint: "#3d5a8a" },
  { value: "Short story", ml: "ചെറുകഥ", slug: "short-story", tint: "#2f7a5a" },
  { value: "Thriller", ml: "ത്രില്ലർ", slug: "thriller", tint: "#28304a" },
  { value: "Romance", ml: "പ്രണയം", slug: "romance", tint: "#b2493f" },
  { value: "Horror", ml: "ഹൊറർ", slug: "horror", tint: "#4a3b52" },
  { value: "Poems", ml: "കവിത", slug: "poems", tint: "#8a6a2f" },
  { value: "Kids", ml: "കുട്ടികൾ", slug: "kids", tint: "#2f7d8a" },
] as const;

export const genreOf = (value: string | null | undefined) =>
  GENRES.find((g) => g.value.toLowerCase() === (value ?? "").toLowerCase() || g.slug === value);

export const genreMl = (value: string | null | undefined) => genreOf(value)?.ml ?? value ?? "";

/** Genre name in the interface language (stories.genre stores the English value). */
export const genreName = (value: string | null | undefined, lang: "ml" | "en") =>
  lang === "en" ? (genreOf(value)?.value ?? value ?? "") : genreMl(value);
