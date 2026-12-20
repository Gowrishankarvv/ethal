// Sample content shown only until Supabase is connected. Clearly marked as sample on the site.
import type { Story, Writer, ChapterIndex } from "./types";

export const DEMO_WRITERS: Writer[] = [
  { id: "w1", slug: "agni", pen_name: "അഗ്നി", bio: "അമേയയുടെയും ഏകയുടെയും എഴുത്തുകാരി. സ്നേഹം, മൗനം, വീണ്ടും തുടങ്ങാനുള്ള ധൈര്യം.", avatar_url: null, instagram: "agni.geethu", active: true },
  { id: "w2", slug: "sample-writer", pen_name: "Sample Writer", bio: "Writer profile placeholder. Real writers appear here once they join.", avatar_url: null, instagram: null, active: true },
];

export const DEMO_STORIES: Story[] = [
  { id: 1, slug: "ameya", writer_id: "w1", title: "അമേയ", summary: "ഒറ്റയ്ക്ക് ജീവിതം വീണ്ടും കെട്ടിപ്പടുക്കുന്ന ഒരു സ്ത്രീയുടെ കഥ. (Sample summary)", genre: "Novel", cover_url: null, status: "published" },
  { id: 2, slug: "eka", writer_id: "w1", title: "ഏക", summary: "ചെറുകഥകളുടെ സമാഹാരം. (Sample summary)", genre: "Stories", cover_url: null, status: "published" },
  { id: 3, slug: "sample-story", writer_id: "w2", title: "മഴ പെയ്ത രാത്രി", summary: "A sample story to show how the reader works.", genre: "Short story", cover_url: null, status: "published" },
];

export const DEMO_CHAPTERS: (ChapterIndex & { body: string })[] = [
  { id: 11, story_id: 1, number: 1, title: "ഒന്ന്", is_premium: false, published_at: "2026-12-01", body: "ഇത് ഒരു മാതൃക അധ്യായമാണ്. യഥാർത്ഥ കഥ എഴുത്തുകാരി എഴുത്തുമേശയിൽ നിന്ന് ഇവിടെ ചേർക്കും.\n\nവായനയുടെ രൂപം കാണിക്കാൻ മാത്രമാണ് ഈ വരികൾ. ഓരോ ഖണ്ഡികയ്ക്കും ഇടയിൽ ശ്വാസമെടുക്കാൻ ഇടമുണ്ട്, വരികൾ ഒരു നോട്ടുബുക്കിലെ വരകളിൽ എന്നപോലെ ഇരിക്കുന്നു.\n\nഅടുത്ത അധ്യായം അംഗങ്ങൾക്ക് മാത്രം." },
  { id: 12, story_id: 1, number: 2, title: "രണ്ട്", is_premium: true, published_at: "2026-12-08", body: "" },
  { id: 13, story_id: 1, number: 3, title: "മൂന്ന്", is_premium: true, published_at: "2026-12-15", body: "" },
  { id: 21, story_id: 2, number: 1, title: "ആദ്യ കഥ", is_premium: false, published_at: "2026-12-02", body: "മാതൃക അധ്യായം. (Sample chapter)" },
  { id: 31, story_id: 3, number: 1, title: "ഒന്ന്", is_premium: false, published_at: "2026-12-03", body: "മാതൃക അധ്യായം. (Sample chapter)" },
  { id: 32, story_id: 3, number: 2, title: "രണ്ട്", is_premium: true, published_at: "2026-12-10", body: "" },
];
