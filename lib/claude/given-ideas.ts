import type { SupabaseClient } from "@supabase/supabase-js";
import type { GivenIdea } from "@/lib/claude/idea-variety";

// The ideas our AI already gave, newest first, so it stops giving them again.
// Only ideas it wrote itself (has_idea = false): a project a member came with
// is theirs and never reaches someone else's prompt.

const TTL_MS = 60_000;
let cache: { at: number; ideas: GivenIdea[] } | null = null;

const line = (value: string, max: number) => value.replace(/\s+/g, " ").trim().slice(0, max);

/** Never throws: without the list, the niche draw alone still varies the ideas. */
export async function givenIdeas(admin: SupabaseClient | null): Promise<GivenIdea[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.ideas;
  if (!admin) return [];
  const { data, error } = await admin
    .from("builder_progress")
    .select("idea_text")
    .eq("has_idea", false)
    .like("idea_text", "%Cible : %")
    .order("updated_at", { ascending: false })
    .limit(800);
  if (error) {
    console.error("given ideas: read failed:", error.message);
    return cache?.ideas ?? [];
  }
  const ideas = (data ?? []).flatMap(({ idea_text }) => {
    const text = String(idea_text ?? "");
    const [title, ...pitch] = text.split("\n")[0].split(" : ");
    return title && pitch.length ? [{ title: line(title, 40), pitch: line(pitch.join(" : "), 140), text: text.slice(0, 500) }] : [];
  });
  cache = { at: Date.now(), ideas };
  return ideas;
}
