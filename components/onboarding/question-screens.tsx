"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { GoButton } from "@/components/onboarding/go-button";
import { Face, Illustration } from "@/components/onboarding/illustrations";
import { OptionCard } from "@/components/onboarding/option-card";
import { StepShell, type ShellProps } from "@/components/onboarding/step-shell";
import { REFERENCE_PRICE, revenueTier, type Answers, type Option, type Step } from "@/components/onboarding/funnel";
import { cn } from "@/lib/utils";

const FREE_ID = "autre";

type ScreenProps<T extends Step["type"]> = {
  shell: ShellProps;
  step: Extract<Step, { type: T }>;
  answers: Answers;
  onAnswer: (patch: Answers) => Answers;
  onNext: (answers?: Answers) => void;
};

function euros(value: number) {
  return `${Math.round(value).toLocaleString("fr-FR")} €`;
}

const FIELD =
  "w-full rounded-[11px] border border-white/[0.13] bg-white/[0.03] font-body text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent/70";

function FreeAnswer({
  placeholder,
  multi,
  selected,
  draft,
  index,
  onToggle,
  onDraft,
}: {
  placeholder: string;
  multi?: boolean;
  selected: boolean;
  draft: string;
  index: number;
  onToggle: () => void;
  onDraft: (text: string) => void;
}) {
  return (
    <div>
      <OptionCard label="Ma réponse n'est pas dans la liste" detail="Écris-la toi-même" multi={multi} dashed selected={selected} index={index} onClick={onToggle} />
      {selected ? (
        <motion.textarea
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
          rows={3}
          autoFocus
          maxLength={400}
          aria-label="Ta réponse"
          placeholder={placeholder}
          className={cn(FIELD, "mt-[13px] p-4")}
        />
      ) : null}
    </div>
  );
}

export function SingleScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"single">) {
  const picked = answers[step.id] as string | undefined;
  const [freeDraft, setFreeDraft] = useState(String(answers[`${step.id}_libre`] ?? ""));
  const leaving = useRef(false);
  const noteOf = (option: Option) => option.note ?? step.afterChoice;
  const pickedOption = step.options.find((o) => o.id === picked);
  const free = picked === FREE_ID && Boolean(step.free);
  // A reaction to read, a text to write or an answer to confirm: "Continuer".
  // Otherwise the answer itself moves on.
  const waits = (option: Option) => Boolean(noteOf(option) || option.detail || step.confirm);

  function choose(option: Option) {
    if (leaving.current) return;
    const next = onAnswer({ [step.id]: option.id });
    if (waits(option)) return;
    leaving.current = true;
    window.setTimeout(() => onNext(next), 260);
  }

  return (
    <StepShell
      {...shell}
      eyebrow={step.kicker}
      title={step.title}
      footer={
        free || pickedOption ? (
          <GoButton
            disabled={free && !freeDraft.trim()}
            onClick={() => onNext(free ? onAnswer({ [`${step.id}_libre`]: freeDraft.trim() }) : undefined)}
          />
        ) : null
      }
    >
      <div className="flex flex-col gap-[13px]">
        {step.options.map((option, index) => (
          <OptionCard
            key={option.id}
            index={index}
            label={option.label}
            detail={option.detail}
            note={noteOf(option)}
            selected={picked === option.id}
            onClick={() => choose(option)}
          />
        ))}
        {step.free ? (
          <FreeAnswer
            placeholder={step.free.placeholder}
            selected={free}
            draft={freeDraft}
            index={step.options.length}
            onToggle={() => onAnswer({ [step.id]: FREE_ID })}
            onDraft={setFreeDraft}
          />
        ) : null}
      </div>
    </StepShell>
  );
}

export function MultiScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"multi">) {
  const stored = answers[step.id];
  const selected = Array.isArray(stored) ? stored : [];
  const [freeDraft, setFreeDraft] = useState(String(answers[`${step.id}_libre`] ?? ""));
  const freeOn = selected.includes(FREE_ID);
  const count = selected.filter((id) => id !== FREE_ID || freeDraft.trim()).length;

  function toggle(id: string) {
    onAnswer({ [step.id]: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
  }

  return (
    <StepShell
      {...shell}
      eyebrow={step.kicker}
      title={step.title}
      footer={
        <GoButton disabled={count === 0} onClick={() => onNext(onAnswer({ [`${step.id}_libre`]: freeOn ? freeDraft.trim() : "" }))}>
          {count === 0 ? "Coche au moins une réponse" : `Continuer (${count} coché${count > 1 ? "s" : ""})`}
        </GoButton>
      }
    >
      <div className="flex flex-col gap-[13px]">
        {step.options.map((option, index) => (
          <OptionCard
            key={option.id}
            multi
            index={index}
            label={option.label}
            note={option.note}
            selected={selected.includes(option.id)}
            onClick={() => toggle(option.id)}
          />
        ))}
        {step.free ? (
          <FreeAnswer
            multi
            placeholder={step.free.placeholder}
            selected={freeOn}
            draft={freeDraft}
            index={step.options.length}
            onToggle={() => toggle(FREE_ID)}
            onDraft={setFreeDraft}
          />
        ) : null}
      </div>
    </StepShell>
  );
}

const SCALE = ["Pas du tout", "Plutôt non", "Je ne sais pas", "Plutôt oui", "Complètement"];

export function ScaleScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"scale">) {
  const value = Number(answers[step.id] ?? 0);
  const leaving = useRef(false);
  return (
    <StepShell {...shell} eyebrow={step.kicker} title={step.title}>
      <div role="group" aria-label={step.title} className="grid grid-cols-5 gap-2">
        {SCALE.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === index + 1}
            onClick={() => {
              if (leaving.current) return;
              leaving.current = true;
              const next = onAnswer({ [step.id]: index + 1 });
              window.setTimeout(() => onNext(next), 280);
            }}
            className={cn(
              "flex flex-col items-center gap-2.5 rounded-[12px] border px-1 pb-2.5 pt-3 transition-colors duration-150 lg:pb-5 lg:pt-6",
              value === index + 1
                ? "border-accent/60 bg-accent/[0.12] text-accent-light"
                : "border-white/[0.09] bg-gradient-to-b from-[#15161b] to-[#0f1013] text-ink-faint hover:border-accent/40 hover:text-accent"
            )}
          >
            <Face level={index} className="size-10 lg:size-14" />
            <span className="text-center font-body text-[10.5px] leading-tight sm:text-[12.5px] lg:text-[14px]">{label}</span>
          </button>
        ))}
      </div>
    </StepShell>
  );
}

const TRACK = 1000;

export function SliderScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"slider">) {
  const value = Number(answers[step.id] ?? step.initial);
  const tier = revenueTier(value);
  // The track is logarithmic, so the small goals most people have get most of it.
  const span = Math.log(step.max / step.min);
  const position = Math.round((Math.log(value / step.min) / span) * TRACK);
  const fromPosition = (p: number) => {
    const raw = step.min * Math.exp((p / TRACK) * span);
    return Math.min(step.max, Math.max(step.min, Math.round(raw / step.stepBy) * step.stepBy));
  };
  function onKey(event: React.KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    onAnswer({ [step.id]: Math.min(step.max, Math.max(step.min, value + by * step.stepBy)) });
  }
  const bound = "font-mono text-[11px] text-ink-faint";
  return (
    <StepShell {...shell} eyebrow={step.kicker} title={step.title} footer={<GoButton onClick={() => onNext(onAnswer({ [step.id]: value }))} />}>
      <div className="rounded-[14px] border border-white/[0.13] bg-gradient-to-b from-[#15161b] to-[#0f1013] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] lg:px-7">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums lg:text-[46px]">{euros(value)}</p>
          <span className="whitespace-nowrap rounded-full border border-accent/35 bg-accent/[0.09] px-3 py-1.5 font-mono text-[11.5px] uppercase tracking-[0.16em] text-accent">
            {tier.word}
          </span>
        </div>

        <div className="relative mt-7 h-5">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-accent" style={{ width: `${position / 10}%` }} />
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
            style={{ left: `${position / 10}%` }}
          />
          <input
            type="range"
            min={0}
            max={TRACK}
            step={1}
            value={position}
            onKeyDown={onKey}
            onChange={(e) => onAnswer({ [step.id]: fromPosition(Number(e.target.value)) })}
            aria-label={step.title}
            aria-valuetext={euros(value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
        <div className="mt-2 flex justify-between">
          <span className={bound}>
            {euros(step.min)}
            <em className="mt-1 block text-[10px] uppercase not-italic tracking-[0.14em]">réaliste</em>
          </span>
          <span className={cn(bound, "text-right")}>
            {euros(step.max)}
            <em className="mt-1 block text-[10px] uppercase not-italic tracking-[0.14em]">ambitieux</em>
          </span>
        </div>

        <p className="mt-5 border-t border-white/[0.07] pt-[18px] font-body text-[15px] leading-[1.6] text-ink-muted">{tier.note}</p>
        <p className="mt-2.5 font-body text-[14px] leading-[1.6] text-ink-faint">
          À {euros(REFERENCE_PRICE)} par mois et par client, ça fait{" "}
          <strong className="font-semibold text-ink">{Math.ceil(value / REFERENCE_PRICE).toLocaleString("fr-FR")} clients</strong> à trouver.
        </p>
      </div>
    </StepShell>
  );
}

export function TextScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"text">) {
  const [draft, setDraft] = useState(String(answers[step.id] ?? ""));
  return (
    <StepShell
      {...shell}
      eyebrow={step.kicker}
      title={step.title}
      footer={
        <div className="flex flex-wrap items-center gap-5">
          <GoButton disabled={!draft.trim()} onClick={() => onNext(onAnswer({ [step.id]: draft.trim() }))}>
            Valider
          </GoButton>
          {step.optional ? (
            <button type="button" onClick={() => onNext()} className="font-body text-[14px] text-ink-faint hover:text-ink">
              Passer cette étape
            </button>
          ) : null}
        </div>
      }
    >
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={5}
        maxLength={400}
        aria-label={step.title}
        placeholder={step.placeholder}
        className={cn(FIELD, "p-4")}
      />
    </StepShell>
  );
}

export function UrlScreen({ shell, step, answers, onAnswer, onNext }: ScreenProps<"url">) {
  const [draft, setDraft] = useState(String(answers[step.id] ?? ""));
  const [error, setError] = useState(false);
  function submit() {
    const address = draft.trim().replace(/^https?:\/\//i, "");
    if (!/^[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(address)) {
      setError(true);
      return;
    }
    onNext(onAnswer({ [step.id]: address }));
  }
  return (
    <StepShell {...shell} eyebrow={step.kicker} title={step.title} footer={<GoButton onClick={submit}>Lancer l&apos;analyse</GoButton>}>
      <div className="flex items-center rounded-[11px] border border-white/[0.13] bg-white/[0.03] transition-colors focus-within:border-accent/70">
        <span className="pl-4 font-mono text-[14px] text-ink-faint">https://</span>
        <input
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          maxLength={200}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError(false);
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          aria-label="Adresse de ton site"
          placeholder={step.placeholder}
          className="h-[54px] w-full bg-transparent px-2 font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
        />
      </div>
      {error ? <p className="mt-3 font-body text-[14px] text-red-400">Écris l&apos;adresse de ton site, par exemple monsite.fr.</p> : null}
    </StepShell>
  );
}

export function MessageScreen({ shell, step, onNext }: Pick<ScreenProps<"message">, "shell" | "step" | "onNext">) {
  return (
    <StepShell
      {...shell}
      layout={step.illustration ? "center" : "left"}
      icon={step.illustration ? <Illustration id={step.illustration} className="mb-9 size-32" /> : null}
      eyebrow={step.kicker}
      title={step.title}
      subtitle={step.sub}
      footer={<GoButton onClick={() => onNext()}>{step.cta}</GoButton>}
    />
  );
}
