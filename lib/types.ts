export type Writer = {
  id: string; slug: string; pen_name: string; bio: string;
  avatar_url: string | null; avatar_cfg?: unknown; instagram: string | null; active: boolean;
  followers_count?: number; monetization_status?: string;
  district?: string | null; genres?: string[] | null; youtube?: string | null; writing_since?: number | null;
};
export type Story = {
  id: number; slug: string; writer_id: string; title: string; summary: string;
  genre: string; cover_url: string | null; status: "draft" | "published";
};
export type ChapterIndex = { id: number; story_id: number; number: number; title: string; is_premium: boolean; published_at: string | null; members_until?: string | null };
export type Chapter = ChapterIndex & { body: string; status: "draft" | "published" };
