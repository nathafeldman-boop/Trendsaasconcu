"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { analyzeVideo } from "@/lib/formats/analyze-video";
import { fmtTime, type Breakdown, type Fingerprint, type ViralFormat } from "@/lib/formats/types";

type Row = ViralFormat & { videoUrl: string | null; posterUrl: string | null };

type Draft = {
  id?: string;
  title: string;
  niche: string;
  platform: string;
  video_path: string | null;
  source_url: string;
  poster_path: string | null;
  fingerprint: Fingerprint;
  breakdownJson: string;
  previewUrl: string | null;
};

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/formats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

export function FormatsAdmin({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function add(file: File) {
    setError(null);
    setBusy(true);
    setDraft(null);
    try {
      const local = URL.createObjectURL(file);
      setStatus("Lecture de la vidéo (coupes et images clés)…");
      const analysis = await analyzeVideo(local, (p) => setStatus(`Lecture de la vidéo… ${Math.round(p * 100)} %`));

      setStatus("Envoi de la vidéo…");
      const { path, token } = await post({ action: "upload-url", name: file.name });
      const supabase = createClient();
      if (!supabase) throw new Error("Supabase non configuré");
      const up = await supabase.storage.from("viral-formats").uploadToSignedUrl(path, token, file, { contentType: file.type || "video/mp4" });
      if (up.error) throw new Error(up.error.message);

      // Catalog image: a frame from early in the video.
      const still = analysis.frames[Math.min(1, analysis.frames.length - 1)];
      let posterPath: string | null = null;
      if (still) {
        const poster = await post({ action: "upload-url", name: `${file.name}-poster.jpg` });
        const blob = await (await fetch(still.dataUrl)).blob();
        const upPoster = await supabase.storage.from("viral-formats").uploadToSignedUrl(poster.path, poster.token, blob, { contentType: "image/jpeg" });
        if (!upPoster.error) posterPath = poster.path;
      }

      setStatus("L'IA décortique le format…");
      const ai = await post({ action: "analyze", ...analysis });
      setDraft({
        title: ai.title,
        niche: ai.niche,
        platform: "TikTok",
        video_path: path,
        source_url: "",
        poster_path: posterPath,
        fingerprint: analysis.fingerprint,
        breakdownJson: JSON.stringify(ai.breakdown, null, 2),
        previewUrl: local,
      });
      setStatus(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec");
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  function edit(row: Row) {
    setDraft({
      id: row.id,
      title: row.title,
      niche: row.niche ?? "",
      platform: row.platform,
      video_path: row.video_path,
      source_url: row.source_url ?? "",
      poster_path: row.poster_path,
      fingerprint: row.fingerprint,
      breakdownJson: JSON.stringify(row.breakdown, null, 2),
      previewUrl: row.videoUrl,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(publish: boolean) {
    if (!draft) return;
    setError(null);
    let breakdown: Breakdown;
    try {
      breakdown = JSON.parse(draft.breakdownJson);
    } catch {
      setError("La décomposition n'est pas un JSON valide.");
      return;
    }
    setBusy(true);
    try {
      await post({
        action: "save",
        id: draft.id,
        title: draft.title,
        niche: draft.niche,
        platform: draft.platform,
        video_path: draft.video_path,
        source_url: draft.source_url.trim() || null,
        poster_path: draft.poster_path,
        fingerprint: draft.fingerprint,
        breakdown,
        published: publish,
      });
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublish(row: Row) {
    await post({ action: "publish", id: row.id, published: !row.published });
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, published: !r.published } : r)));
  }

  async function remove(row: Row) {
    if (!window.confirm(`Supprimer « ${row.title} » ?`)) return;
    await post({ action: "delete", id: row.id });
    setRows((rs) => rs.filter((r) => r.id !== row.id));
  }

  const field = "w-full rounded-[10px] border border-ink/15 bg-ink/[0.03] px-3 py-2 font-body text-[14px] text-ink outline-none focus:border-accent/60";

  return (
    <div className="mt-6 flex flex-col gap-6">
      <input
        ref={input}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void add(f);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-body text-[14px] font-semibold text-white disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Ajouter une vidéo virale
        </button>
        {status && <span className="font-body text-[13px] text-ink-muted">{status}</span>}
        {error && <span className="font-body text-[13px] text-red-400">{error}</span>}
      </div>

      {draft && (
        <div className="grid gap-5 rounded-[18px] border border-accent/30 bg-raised p-5 md:grid-cols-[220px_minmax(0,1fr)]">
          {draft.previewUrl && <video src={draft.previewUrl} controls playsInline className="aspect-[9/16] w-full rounded-[12px] bg-black object-contain" />}
          <div className="flex flex-col gap-3">
            <label className="font-body text-[12px] text-ink-muted">
              Nom du format
              <input className={field} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="font-body text-[12px] text-ink-muted">
                Niche
                <input className={field} value={draft.niche} onChange={(e) => setDraft({ ...draft, niche: e.target.value })} />
              </label>
              <label className="font-body text-[12px] text-ink-muted">
                Plateforme
                <select className={field} value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
                  {["TikTok", "Reels", "Shorts"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="font-body text-[12px] text-ink-muted">
              Lien d&apos;origine TikTok / Instagram (conseillé si la vidéo n&apos;est pas à vous : on affiche le lecteur officiel et notre copie est supprimée)
              <input
                className={field}
                placeholder="https://www.tiktok.com/@…/video/…"
                value={draft.source_url}
                onChange={(e) => setDraft({ ...draft, source_url: e.target.value })}
              />
            </label>
            <p className="font-mono text-[11px] text-ink-faint">
              {fmtTime(draft.fingerprint.duration)} · {draft.fingerprint.cuts.length} coupes · {draft.fingerprint.shotsPer10s} plans / 10 s
            </p>
            <label className="font-body text-[12px] text-ink-muted">
              Décomposition (modifiable : hook, beats seconde par seconde, texte, rythme, CTA, étapes)
              <textarea
                className={`${field} h-72 font-mono text-[12px]`}
                value={draft.breakdownJson}
                onChange={(e) => setDraft({ ...draft, breakdownJson: e.target.value })}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void save(true)} className="rounded-full bg-accent px-5 py-2 font-body text-[14px] font-semibold text-white disabled:opacity-60">
                Publier
              </button>
              <button type="button" disabled={busy} onClick={() => void save(false)} className="rounded-full border border-ink/15 px-5 py-2 font-body text-[14px] text-ink disabled:opacity-60">
                Enregistrer en brouillon
              </button>
              <button type="button" onClick={() => setDraft(null)} className="px-3 py-2 font-body text-[14px] text-ink-muted">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {rows.map((r) => (
          <li key={r.id} className="overflow-hidden rounded-[16px] border border-ink/10 bg-raised">
            {r.videoUrl ? (
              <video src={`${r.videoUrl}#t=0.5`} muted playsInline preload="metadata" className="aspect-[9/16] w-full bg-black object-cover" />
            ) : r.posterUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.posterUrl} alt="" className="aspect-[9/16] w-full bg-black object-cover" />
            ) : null}
            <div className="p-3">
              <p className="font-display text-[14px] font-semibold text-ink">{r.title}</p>
              <p className="mt-0.5 font-body text-[11px] text-ink-faint">
                {r.published ? "Publié" : "Brouillon"} · {fmtTime(Number(r.duration_s))}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <button type="button" onClick={() => edit(r)} className="rounded-full border border-ink/15 px-3 py-1 font-body text-[12px] text-ink">
                  Modifier
                </button>
                <button type="button" onClick={() => void togglePublish(r)} aria-label={r.published ? "Dépublier" : "Publier"} className="text-ink-muted hover:text-ink">
                  {r.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>
                <button type="button" onClick={() => void remove(r)} aria-label="Supprimer" className="text-ink-muted hover:text-red-400">
                  <Trash2 className="size-4" />
                </button>
                {r.published && (
                  <Link href={`/espace/formats/${r.slug}`} className="ml-auto font-body text-[12px] text-accent-light">
                    Voir
                  </Link>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
