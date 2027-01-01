"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Moon, PartyPopper, Sun, Sunset, TrendingDown, TrendingUp, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { dayKey, dayToAsk, goalDay, HABITS, momentOf, needed, reasons, todos, trendOf, type DayRow, type Moment, type Todo } from "@/lib/espace/day";
import { coachHref } from "@/lib/espace/shortcuts";
import { track } from "@/lib/analytics/track";
import { cn } from "@/lib/utils";

export const LAUNCHED_EVENT = "sf:mvp-launched";

export type DayInfo = {
  userId: string;
  firstName: string | null;
  launched: boolean;
  price: number;
  hasSite: boolean;
  needsStripe: boolean;
  hasCoach: boolean;
  hasStats: boolean;
  rows: DayRow[];
};

type Step = "goal" | "plan" | "numbers" | "habits" | "verdict";
const euros = (n: number) => `${n.toLocaleString("fr-FR")} €`;
const number = (n: number) => n.toLocaleString("fr-FR");

const HELLO: Record<Moment, { icon: typeof Sun; text: string }> = {
  nuit: { icon: Moon, text: "Il est tard" },
  matin: { icon: Sun, text: "Bonjour" },
  apresmidi: { icon: Sun, text: "Re" },
  soir: { icon: Sunset, text: "Bonsoir" },
};

/** After the launch: the goal of the first day. Then, morning and evening: how did it go, and what to do next. */
export function DayCheck({ info, preview }: { info: DayInfo; preview?: { now: Date; open: "launch" | "return" } }) {
  const [rows, setRows] = useState(info.rows);
  const [step, setStep] = useState<Step | null>(null);
  const [first, setFirst] = useState(false);
  const [now, setNow] = useState<Date>(() => preview?.now ?? new Date(0));
  const [goal, setGoal] = useState(50);
  const [revenue, setRevenue] = useState("");
  const [views, setViews] = useState("");
  const [habits, setHabits] = useState<Record<string, boolean>>({});
  const [why, setWhy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const clock = () => preview?.now ?? new Date();
    const launch = () => {
      setNow(clock());
      setFirst(true);
      setStep("goal");
      track("day_goal_opened");
    };
    window.addEventListener(LAUNCHED_EVENT, launch);
    // After the page has settled, and never over the welcome of a fresh payment.
    const timer = setTimeout(() => {
      if (preview?.open === "launch") return launch();
      if (!info.launched || window.location.search.includes("checkout=success")) return;
      const at = clock();
      if (!preview && window.localStorage.getItem(laterKey(at)) === "1") return;
      if (!info.rows.length) return launch();
      if (!dayToAsk(info.rows, at)) return;
      setNow(at);
      setStep("numbers");
      track("day_check_opened");
    }, preview ? 0 : 1200);
    return () => {
      window.removeEventListener(LAUNCHED_EVENT, launch);
      clearTimeout(timer);
    };
  }, [info, preview]);

  useEffect(() => {
    if (!step) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  });

  const moment = momentOf(now.getHours());
  const asked = useMemo(() => (step ? dayToAsk(rows, now) : null), [step, rows, now]);
  // Kept once answered: the verdict still speaks about that day.
  const [target, setTarget] = useState<typeof asked>(null);
  const day = target ?? asked;
  const earned = Number(revenue.replace(",", ".")) || 0;
  const { trend, before } = trendOf(rows, day?.day ?? dayKey(now), earned);
  const dayGoal = rows.find((r) => r.day === day?.day)?.goal ?? null;
  const row = { views: views === "" ? null : Number(views), habits };
  const list = todos({ hasSite: info.hasSite, needsStripe: info.needsStripe, hasStats: info.hasStats, habits: first ? undefined : habits });

  function close() {
    try {
      window.localStorage.setItem(laterKey(now), "1");
    } catch {
      // storage unavailable: it will ask again
    }
    setStep(null);
  }

  async function save(patch: Partial<DayRow> & { day: string }) {
    setRows((all) => [...all.filter((r) => r.day !== patch.day), { ...(all.find((r) => r.day === patch.day) ?? { goal: null, revenue: null, views: null, habits: {} }), ...patch }]);
    if (preview) return;
    const supabase = createClient();
    const { error } = supabase ? await supabase.from("daily_checkins").upsert({ user_id: info.userId, ...patch }) : { error: true };
    setFailed(Boolean(error));
  }

  function saveGoal() {
    void save({ day: goalDay(now), goal });
    track("day_goal_set", { goal });
    setStep("plan");
  }

  function saveDay() {
    if (!day) return;
    setTarget(day);
    void save({ day: day.day, revenue: earned, views: row.views, habits });
    track("day_logged", { revenue: earned, views: row.views, trend });
    setWhy(trend !== "more");
    setStep("verdict");
  }

  const Hello = HELLO[moment];
  const name = info.firstName ? ` ${info.firstName}` : "";
  const need = needed(goal, info.price);
  const nextDay = moment === "nuit";

  return (
    <AnimatePresence>
      {step && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Le point du jour">
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[94dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[30px] border border-ink/12 bg-canvas-raised p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] sm:rounded-[30px] sm:p-9"
          >
            <button type="button" onClick={close} aria-label="Plus tard" className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full text-ink-faint hover:bg-ink/5 hover:text-ink">
              <X className="size-5" />
            </button>

            {step === "goal" && (
              <div>
                <Badge icon={first && info.rows.length === 0 ? PartyPopper : Hello.icon}>{first ? "Ton MVP est lancé" : "Ton objectif"}</Badge>
                <h2 className="mt-4 text-balance pr-8 font-display text-[28px] font-semibold leading-[1.12] text-ink sm:text-[34px]">
                  {first ? `Bravo${name}. Combien tu comptes faire ${nextDay ? "demain, pour " : ""}ton premier jour ?` : `Et ${nextDay ? "demain" : "aujourd'hui"}, tu vises combien ?`}
                </h2>
                <p className="mt-8 text-center font-display text-[64px] font-semibold leading-none tabular-nums text-ink sm:text-[76px]">{euros(goal)}</p>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  step={10}
                  value={goal}
                  onChange={(e) => setGoal(Number(e.target.value))}
                  aria-label="Ton objectif en euros"
                  className="mt-7 h-3 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-8 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:size-8 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_4px_18px_rgba(0,0,0,0.5)]"
                  style={{ background: `linear-gradient(90deg, var(--color-accent) ${goal / 10}%, rgba(255,255,255,0.12) ${goal / 10}%)` }}
                />
                <p className="mt-3 flex justify-between font-body text-[13px] text-ink-faint">
                  <span>0 €</span>
                  <span>1 000 €</span>
                </p>
                <Main onClick={saveGoal}>C&apos;est mon objectif</Main>
              </div>
            )}

            {step === "plan" && (
              <div>
                <h2 className="text-balance pr-8 font-display text-[27px] font-semibold leading-[1.15] text-ink sm:text-[32px]">
                  {goal === 0
                    ? "Objectif : ta première réaction."
                    : first
                      ? `Moi, je dirais entre 0 et ${euros(Math.max(20, Math.ceil(info.price)))}.`
                      : `Pour faire ${euros(goal)}, voilà ce qu'il faut.`}
                </h2>
                <p className="mt-3 font-body text-[15px] leading-relaxed text-ink-muted">
                  {goal === 0
                    ? "Le premier jour sert à savoir si des inconnus comprennent ton SaaS. Une seule réponse, c'est déjà utile."
                    : first
                      ? `Personne ne te connaît encore, et c'est normal. Si tu veux vraiment ${euros(goal)}, voilà ce qu'il faut :`
                      : `Avec ton prix à ${euros(info.price)} :`}
                </p>
                {goal > 0 && (
                  <>
                    <dl className="mt-5 grid grid-cols-3 gap-2">
                      <Need value={number(need.clients)} label={need.clients > 1 ? "clients" : "client"} />
                      <Need value={number(need.visitors)} label="visiteurs" />
                      <Need value={number(need.views)} label="vues" />
                    </dl>
                    <p className="mt-2.5 font-body text-[12.5px] leading-relaxed text-ink-faint">
                      Ordre de grandeur, pas une promesse : avec un prix de {euros(info.price)}, 2 visiteurs sur 100 qui paient et 3 personnes sur 1 000 qui cliquent après une vidéo.
                    </p>
                  </>
                )}
                <p className="mt-6 font-display text-[18px] font-semibold text-ink">
                  {moment === "nuit" ? "Là, va dormir. Demain, dans cet ordre :" : moment === "matin" ? "Tu as toute la journée. On commence par :" : moment === "apresmidi" ? "Il te reste l'après-midi. On commence par :" : "Ce soir, fais juste la première. Le reste, demain :"}
                </p>
                <TodoList items={list} onGo={close} />
                {moment === "nuit" ? <Main onClick={close}>Bonne nuit, à demain</Main> : <Main onClick={close}>{moment === "soir" ? "Je fais la première" : "C'est parti"}</Main>}
              </div>
            )}

            {step === "numbers" && day && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (revenue !== "") setStep("habits");
                }}
              >
                <Badge icon={Hello.icon}>{`${Hello.text}${name}`}</Badge>
                <h2 className="mt-4 pr-8 font-display text-[28px] font-semibold leading-[1.12] text-ink sm:text-[34px]">Combien tu as fait {day.when} ?</h2>
                {dayGoal != null && <p className="mt-2 font-body text-[14.5px] text-ink-muted">Ton objectif était de {euros(dayGoal)}.</p>}
                <Field label="Argent encaissé" unit="€" value={revenue} onChange={setRevenue} decimal autoFocus />
                <Field label="Vues sur tes vidéos" unit="vues" value={views} onChange={setViews} hint="Laisse vide si tu ne sais pas." />
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setRevenue("0")} className="rounded-full border border-ink/12 px-4 py-2 font-body text-[13.5px] text-ink-muted hover:text-ink">
                    Rien encaissé
                  </button>
                </div>
                <Main submit disabled={revenue === ""}>Continuer</Main>
              </form>
            )}

            {step === "habits" && day && (
              <div>
                <h2 className="pr-8 font-display text-[27px] font-semibold leading-[1.15] text-ink sm:text-[32px]">Et {day.when}, tu as fait quoi ?</h2>
                <p className="mt-2 font-body text-[14.5px] text-ink-muted">Touche ce que tu as fait.</p>
                <div className="mt-5 flex flex-col gap-2">
                  {HABITS.map((h) => {
                    const on = Boolean(habits[h.id]);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setHabits((all) => ({ ...all, [h.id]: !on }))}
                        className={cn("flex min-h-[56px] items-center justify-between gap-3 rounded-[16px] border px-4 text-left font-body text-[15px] transition-colors", on ? "border-accent bg-accent/15 text-ink" : "border-ink/12 text-ink-muted hover:text-ink")}
                      >
                        {h.ask}
                        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border", on ? "border-accent bg-accent text-white" : "border-ink/20")}>{on && <Check className="size-3.5" strokeWidth={3} />}</span>
                      </button>
                    );
                  })}
                </div>
                <Main onClick={saveDay}>Voir ce que ça donne</Main>
              </div>
            )}

            {step === "verdict" && day && (
              <div>
                <div className="flex items-center gap-4 pr-8">
                  <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-full", trend === "more" ? "bg-success/15 text-success" : trend === "less" ? "bg-amber-300/15 text-amber-300" : "bg-accent/15 text-accent-light")}>
                    {trend === "less" ? <TrendingDown className="size-7" /> : <TrendingUp className="size-7" />}
                  </span>
                  <div>
                    <p className="font-display text-[34px] font-semibold leading-none tabular-nums text-ink">{euros(earned)}</p>
                    {before && <p className="mt-1.5 font-body text-[13.5px] text-ink-muted">contre {euros(Number(before.revenue))} la fois d&apos;avant</p>}
                  </div>
                </div>
                <h2 className="mt-5 text-balance font-display text-[24px] font-semibold leading-tight text-ink">
                  {trend === "more"
                    ? why
                      ? "C'est mieux. Voilà sans doute pourquoi."
                      : "C'est mieux. Tu veux qu'on regarde pourquoi ?"
                    : trend === "less"
                      ? "C'est moins. Voilà quoi changer."
                      : trend === "first"
                        ? earned > 0
                          ? "Ton premier chiffre est noté. Bien joué."
                          : "C'est noté. Beaucoup commencent à 0 €."
                        : earned > 0
                          ? "C'est pareil. Pour monter d'un cran :"
                          : "Toujours 0 €. On débloque ça :"}
                </h2>
                {trend === "more" && !why ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setWhy(true)} className="rounded-full bg-ink px-5 py-2.5 font-body text-[14px] font-semibold text-canvas">
                      Oui, montre-moi
                    </button>
                  </div>
                ) : (
                  <ul className="mt-4 flex flex-col gap-2.5">
                    {reasons(row, trend === "first" ? "same" : trend, before).map((r) => (
                      <li key={r} className="border-l-2 border-accent pl-3.5 font-body text-[14.5px] leading-relaxed text-ink">{r}</li>
                    ))}
                  </ul>
                )}
                {info.hasCoach && why && (
                  <Link
                    href={coachHref(`${day.when === "hier" ? "Hier" : "Aujourd'hui"} j'ai fait ${earned} €${row.views != null ? ` avec ${row.views} vues` : ""}${before ? `, contre ${Number(before.revenue)} € la fois d'avant` : ""}. Explique-moi pourquoi et dis-moi quoi faire.`)}
                    onClick={close}
                    className="mt-4 inline-flex items-center gap-1.5 font-body text-[14px] font-medium text-accent-light hover:underline"
                  >
                    En parler avec le coach <ArrowRight className="size-4" />
                  </Link>
                )}
                <p className="mt-6 font-display text-[18px] font-semibold text-ink">{nextDay || moment === "soir" ? "Demain :" : "Aujourd'hui :"}</p>
                <TodoList items={list.slice(0, 3)} onGo={close} />
                {moment === "nuit" ? <Main onClick={close}>Bonne nuit, à demain</Main> : moment === "soir" ? <Main onClick={close}>On voit ça demain</Main> : (
                  <Main onClick={() => { setFirst(false); setStep("goal"); }}>Fixer mon objectif du jour</Main>
                )}
              </div>
            )}

            {failed && <p className="mt-3 text-center font-body text-[13px] text-red-400">Pas enregistré. Vérifie ta connexion.</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Asked at most once in the day and once in the evening. */
const laterKey = (now: Date) => `sf-day-${dayKey(now)}-${now.getHours() >= 18 ? "soir" : "jour"}`;

function Badge({ icon: Icon, children }: { icon: typeof Sun; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 pr-10 font-body text-[14.5px] font-medium text-accent-light">
      <Icon className="size-5" /> {children}
    </p>
  );
}

function Main({ children, onClick, submit, disabled }: { children: React.ReactNode; onClick?: () => void; submit?: boolean; disabled?: boolean }) {
  return (
    <button type={submit ? "submit" : "button"} onClick={onClick} disabled={disabled} className="mt-7 flex h-14 w-full items-center justify-center rounded-full bg-accent font-body text-[16px] font-semibold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-40">
      {children}
    </button>
  );
}

function Need({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse rounded-[16px] bg-ink/[0.05] px-2 py-3.5 text-center">
      <dt className="font-body text-[12.5px] text-ink-muted">{label}</dt>
      <dd className="font-display text-[20px] font-semibold tabular-nums text-ink sm:text-[24px]">{value}</dd>
    </div>
  );
}

function TodoList({ items, onGo }: { items: Todo[]; onGo: () => void }) {
  return (
    <ol className="mt-3 flex flex-col gap-2">
      {items.map((t, i) => {
        const inside = (
          <>
            <span className="font-display text-[17px] font-semibold tabular-nums text-accent-light">{i + 1}</span>
            <span className="flex-1 font-body text-[14.5px] leading-snug text-ink">{t.text}</span>
          </>
        );
        const box = "flex min-h-[54px] items-center gap-3 rounded-[16px] border border-ink/10 px-4 py-2.5";
        return (
          <li key={t.text}>
            {t.href ? (
              <Link href={t.href} onClick={onGo} className={cn(box, "group hover:border-accent/50")}>
                {inside}
                <ArrowRight className="size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <p className={box}>{inside}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, unit, value, onChange, hint, decimal, autoFocus }: { label: string; unit: string; value: string; onChange: (v: string) => void; hint?: string; decimal?: boolean; autoFocus?: boolean }) {
  return (
    <label className="mt-5 block">
      <span className="font-body text-[14px] font-medium text-ink">{label}</span>
      <span className="mt-1.5 flex items-center gap-2 rounded-[16px] border border-ink/15 bg-ink/[0.03] px-4 focus-within:border-accent">
        <input
          value={value}
          autoFocus={autoFocus}
          inputMode={decimal ? "decimal" : "numeric"}
          onChange={(e) => onChange(decimal ? e.target.value.replace(/[^\d.,]/g, "").slice(0, 9) : e.target.value.replace(/\D/g, "").slice(0, 9))}
          placeholder="0"
          className="h-16 min-w-0 flex-1 bg-transparent font-display text-[28px] font-semibold tabular-nums text-ink outline-none placeholder:text-ink-faint"
        />
        <span className="font-body text-[15px] text-ink-muted">{unit}</span>
      </span>
      {hint && <span className="mt-1 block font-body text-[12.5px] text-ink-faint">{hint}</span>}
    </label>
  );
}
