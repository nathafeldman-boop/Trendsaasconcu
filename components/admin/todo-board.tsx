"use client";

import { useState } from "react";
import { Check, Lock, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Task = {
  id: string;
  owner: "nathanael" | "marceau" | "tous";
  title: string;
  detail: string | null;
  due: string | null;
  done: boolean;
  /** Set for the day: can be ticked, never edited or deleted. */
  locked?: boolean;
  /** Ticked by the site itself, with its progress. */
  auto?: string | null;
  progress?: { value: number; goal: number } | null;
};

const PEOPLE: { id: Task["owner"]; name: string; role: string }[] = [
  { id: "nathanael", name: "Nathanaël", role: "Dev · produit · DM" },
  { id: "marceau", name: "Marceau", role: "Créateurs · DM" },
];

async function call(body: object) {
  const res = await fetch("/api/admin/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return res?.ok ? ((await res.json()) as { ok: boolean; id?: string }) : null;
}

export function TodoBoard({ initial, today }: { initial: Task[]; today: string }) {
  const [tasks, setTasks] = useState(initial);
  const [draft, setDraft] = useState<Record<string, string>>({});

  async function toggle(t: Task) {
    if (t.auto) return;
    setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, done: !t.done } : x)));
    if (!(await call({ action: "toggle", id: t.id, done: !t.done }))) setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, done: t.done } : x)));
  }
  async function add(owner: Task["owner"]) {
    const title = draft[owner]?.trim();
    if (!title) return;
    setDraft((d) => ({ ...d, [owner]: "" }));
    const r = await call({ action: "add", owner, title, due: today });
    if (r?.id) setTasks((all) => [...all, { id: r.id!, owner, title, detail: null, due: today, done: false }]);
  }
  async function remove(t: Task) {
    if (t.locked || t.auto) return;
    if (!window.confirm(`Supprimer « ${t.title} » ?`)) return;
    setTasks((all) => all.filter((x) => x.id !== t.id));
    await call({ action: "delete", id: t.id });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {PEOPLE.map((p) => {
        const mine = tasks.filter((t) => t.owner === p.id || t.owner === "tous");
        const done = mine.filter((t) => t.done).length;
        return (
          <section key={p.id} className="glass-panel rounded-[20px] p-5">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-semibold text-ink">{p.name}</h2>
                <p className="font-body text-[13px] text-ink-faint">{p.role}</p>
              </div>
              <span className="font-display text-[20px] font-semibold tabular-nums text-accent">
                {done}/{mine.length}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${mine.length ? (done / mine.length) * 100 : 0}%` }} />
            </div>
            <ul className="mt-4 flex flex-col gap-2">
              {mine.map((t) => (
                <li key={t.id} className={cn("group flex gap-3 rounded-[14px] border border-ink/10 p-3", t.done && "opacity-50")}>
                  <button
                    type="button"
                    onClick={() => toggle(t)}
                    disabled={!!t.auto}
                    title={t.auto ? "Se coche tout seul" : undefined}
                    aria-label={t.done ? "Marquer à faire" : "Marquer fait"}
                    className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 disabled:cursor-default", t.done ? "border-accent bg-accent text-canvas" : "border-ink/25")}
                  >
                    {t.done && <Check className="size-3.5" strokeWidth={3} />}
                  </button>
                  <div className="min-w-0 flex-1 font-body">
                    <p className={cn("flex items-center gap-1.5 text-[15px] font-semibold text-ink", t.done && "line-through")}>
                      {t.title}
                      {t.locked && <Lock className="size-3.5 shrink-0 text-ink-faint" aria-label="Tâche fixée" />}
                    </p>
                    {t.detail && <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{t.detail}</p>}
                    {t.progress && (
                      <div className="mt-2">
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (t.progress.value / t.progress.goal) * 100)}%` }} />
                        </div>
                        <p className="mt-1 text-[12px] tabular-nums text-ink-muted">
                          {t.progress.value} / {t.progress.goal}
                        </p>
                      </div>
                    )}
                  </div>
                  {!t.locked && !t.auto && (
                    <button type="button" onClick={() => remove(t)} aria-label="Supprimer" className="shrink-0 text-ink-faint opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                add(p.id);
              }}
            >
              <input
                value={draft[p.id] ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                placeholder="Ajouter une tâche…"
                className="h-10 flex-1 rounded-[12px] border border-ink/15 bg-transparent px-3 font-body text-[14px] text-ink outline-none focus:border-ink/40"
              />
              <button type="submit" className="flex size-10 items-center justify-center rounded-[12px] bg-ink text-canvas" aria-label="Ajouter">
                <Plus className="size-4" />
              </button>
            </form>
          </section>
        );
      })}
    </div>
  );
}
