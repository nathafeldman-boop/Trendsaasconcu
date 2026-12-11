import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHead } from "@/components/admin/period-tabs";
import { TodoBoard, type Task } from "@/components/admin/todo-board";

export const metadata: Metadata = { title: "To-do — Admin SaaSFounder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function parisToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

export default async function TodoPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const requested = (await searchParams).d;
  const today = parisToday();
  const supabase = await createClient();
  const { data: rows } = supabase
    ? await supabase.from("admin_tasks").select("id, owner, title, detail, due, done, sort, created_at").order("sort").order("created_at")
    : { data: [] };
  const all = (rows ?? []) as (Task & { sort: number })[];
  // The day shown: the one asked for, else today if it has tasks, else the next day that has some.
  const days = [...new Set(all.map((t) => t.due).filter(Boolean) as string[])].sort();
  const day = requested && days.includes(requested) ? requested : days.includes(today) ? today : (days.find((d) => d > today) ?? days[days.length - 1] ?? today);
  const tasks = all.filter((t) => t.due === day || (!t.due && !t.done));
  const label = new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div>
      <PageHead title="To-do" sub={`Objectif décembre : 3 000 €. Les tâches du ${label}, cochées en direct pour vous deux.`}>
        <div className="flex flex-wrap gap-2">
          {days.map((d) => (
            <a
              key={d}
              href={`/admin/todo?d=${d}`}
              className={`rounded-full border px-4 py-2 font-body text-[13px] ${d === day ? "border-ink bg-ink text-canvas" : "border-ink/15 text-ink-muted hover:text-ink"}`}
            >
              {new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}
            </a>
          ))}
        </div>
      </PageHead>
      <div className="mt-6">
        <TodoBoard key={day} initial={tasks} today={day} />
      </div>
    </div>
  );
}
