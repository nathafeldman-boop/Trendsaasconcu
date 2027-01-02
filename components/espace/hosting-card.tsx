"use client";

import { useRef, useState } from "react";
import { Check, ClipboardPaste, ExternalLink, FolderOpen, Loader2, Rocket, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PromptBlock } from "@/components/espace/kit";
import { EXPORT_PROMPT, findSite, HOSTING_DOMAIN, LEAK_MESSAGE, leakedKey, MAX_TOTAL_BYTES, problemWith } from "@/lib/hosting/files";
import type { HostedSite } from "@/lib/hosting/types";
import type { SiteState } from "@/lib/site/types";
import { track } from "@/lib/analytics/track";

type Dropped = { path: string; data: Uint8Array<ArrayBuffer> };
const AT_ONCE = 6;

/** What they gave, as files: a zip is opened here, in the browser. */
async function readAll(files: File[]): Promise<Dropped[]> {
  if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
    if (files[0].size > MAX_TOTAL_BYTES * 2) throw new Error("heavy");
    const { unzip } = await import("fflate");
    const zip = new Uint8Array(await files[0].arrayBuffer());
    return new Promise((resolve, reject) => {
      let total = 0;
      unzip(
        zip,
        {
          filter: (f) => {
            if (f.name.endsWith("/") || /(^|\/)(node_modules|\.git)\//.test(f.name)) return false;
            total += f.originalSize;
            return total <= MAX_TOTAL_BYTES * 3;
          },
        },
        (error, out) => (error ? reject(error) : total > MAX_TOTAL_BYTES * 3 ? reject(new Error("heavy")) : resolve(Object.entries(out).map(([path, data]) => ({ path, data: new Uint8Array(data) }))))
      );
    });
  }
  const kept = files.filter((f) => !/(^|\/)(node_modules|\.git)\//.test(f.webkitRelativePath));
  if (kept.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES * 3) throw new Error("heavy");
  return Promise.all(kept.map(async (f) => ({ path: f.webkitRelativePath || f.name, data: new Uint8Array(await f.arrayBuffer()) })));
}

/** « Mets ton site en ligne »: a file, a folder or pasted code, and it has an address. */
export function HostingCard({ hosted, onPublished }: { hosted: HostedSite | null; onPublished: (hosted: HostedSite, site: SiteState | null) => void }) {
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [code, setCode] = useState("");
  const [over, setOver] = useState(false);
  const [fresh, setFresh] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const online = Boolean(hosted?.publishedAt);
  const busy = progress !== null;

  async function publish(read: () => Promise<Dropped[]>, kind: string) {
    if (busy) return;
    setMessage(null);
    setFresh(false);
    setProgress({ done: 0, of: 1 });
    try {
      const found = findSite(await read());
      if ("problem" in found) {
        setHelp(true);
        return setMessage(found.problem);
      }
      const list = found.files.map((f) => ({ path: f.path, size: f.data.length }));
      const problem = problemWith(list);
      if (problem) return setMessage(problem);
      if (found.files.some((f) => /\.(html?|m?js|json|css|txt|map)$/i.test(f.path) && leakedKey(new TextDecoder().decode(f.data)))) return setMessage(LEAK_MESSAGE);

      const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const res = await post("/api/hebergement", { files: list });
      const ready = (await res.json()) as { url: string; ticket: string; uploads: { path: string; token: string }[]; message?: string };
      if (!res.ok) return setMessage(ready.message ?? "Ça n'a pas marché, réessaie.");

      const bodies = new Map(found.files.map((f) => [f.path, f.data]));
      const queue = [...ready.uploads];
      let done = 0;
      setProgress({ done, of: queue.length + 1 });
      await Promise.all(
        Array.from({ length: AT_ONCE }, async () => {
          for (let next = queue.pop(); next; next = queue.pop()) {
            const send = () => fetch(ready.url, { method: "PUT", headers: { authorization: `Bearer ${next!.token}` }, body: bodies.get(next!.path) });
            let sent = await send().catch(() => null);
            if (!sent?.ok) sent = await send();
            if (!sent.ok) throw new Error(`put ${sent.status}`);
            done += 1;
            setProgress({ done, of: ready.uploads.length + 1 });
          }
        })
      );
      const out = await post("/api/hebergement/publier", { ticket: ready.ticket });
      const data = await out.json();
      if (!out.ok || !data.hosted) return setMessage(data.message ?? "Ton site n'est pas parti, réessaie.");
      track("site_dropped", { kind, files: list.length });
      setPasting(false);
      setCode("");
      setHelp(false);
      setFresh(true);
      onPublished(data.hosted, data.site);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "heavy" ? "C'est trop lourd : ton site doit faire moins de 30 Mo." : "L'envoi s'est arrêté. Vérifie ta connexion et recommence.");
    } finally {
      setProgress(null);
    }
  }

  const take = (files: FileList | null, kind: string) => {
    const all = files ? [...files] : [];
    if (all.length) void publish(() => readAll(all), kind);
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files, "drop");
      }}
      className={`rounded-[26px] border p-5 transition-colors sm:p-8 ${over ? "border-accent bg-accent/[0.16]" : "border-accent/40 bg-accent/[0.08]"}`}
    >
      {online && hosted ? (
        <Address key={hosted.slug} hosted={hosted} fresh={fresh} onRenamed={(next) => onPublished(next, null)} />
      ) : (
        <>
          <h2 className="flex items-center gap-2.5 font-display text-[22px] font-semibold text-ink"><Rocket className="size-6 shrink-0 text-accent-light" /> Mets ton site en ligne ici</h2>
          <p className="mt-2 max-w-xl font-body text-[15px] leading-relaxed text-ink-muted">Donne-nous le fichier de ton site, et il a son adresse. C&apos;est compris dans ta formule, sans autre compte à créer.</p>
        </>
      )}

      {hosted?.suspended ? (
        <p role="alert" className="mt-5 font-body text-[15px] text-amber-300">Ton site est suspendu. Écris-nous, on t&apos;explique pourquoi.</p>
      ) : busy ? (
        <div role="status" className="mt-5">
          <p className="flex items-center gap-2.5 font-body text-[16px] font-semibold text-ink"><Loader2 className="size-5 animate-spin text-accent-light" /> On met ton site en ligne. Reste sur la page.</p>
          <span className="mt-3 block h-2 overflow-hidden rounded-full bg-ink/10"><span className="block h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.max(6, (100 * progress.done) / progress.of)}%` }} /></span>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button showArrow={false} variant={online ? "secondary" : "primary"} onClick={() => file.current?.click()}>
              <Upload className="-mt-0.5 mr-2 inline size-5" /> {online ? "Mettre à jour mon site" : "Choisir mon fichier"}
            </Button>
            <Button showArrow={false} variant="secondary" onClick={() => setPasting(!pasting)}>
              <ClipboardPaste className="-mt-0.5 mr-2 inline size-5" /> Coller du code
            </Button>
            <Button showArrow={false} variant="secondary" className="max-lg:hidden" onClick={() => folder.current?.click()}>
              <FolderOpen className="-mt-0.5 mr-2 inline size-5" /> Choisir un dossier
            </Button>
          </div>
          <input ref={file} type="file" accept=".zip,.html,.htm" hidden onChange={(e) => { take(e.target.files, "file"); e.target.value = ""; }} />
          <input ref={folder} type="file" hidden {...{ webkitdirectory: "" }} onChange={(e) => { take(e.target.files, "folder"); e.target.value = ""; }} />
          {!pasting && <p className="mt-3 font-body text-[14px] text-ink-muted">Un fichier .zip ou une page .html. <span className="max-lg:hidden">Tu peux aussi le glisser ici.</span></p>}
        </>
      )}

      {pasting && !busy && (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            // Chat answers often come wrapped in ```html … ```.
            const html = (code.match(/```(?:html)?\s*\n([\s\S]*?)```/)?.[1] ?? code).trim();
            if (!/<(!doctype|html|body|head)\b/i.test(html)) return setMessage("On ne reconnaît pas une page. Demande à ton IA « donne-moi toute la page dans un seul fichier HTML », puis colle tout son code.");
            void publish(async () => [{ path: "index.html", data: new TextEncoder().encode(html) }], "paste");
          }}
        >
          <label htmlFor="hosting-code" className="font-body text-[15px] font-semibold text-ink">Colle ici toute la page que ton IA t&apos;a donnée</label>
          <textarea id="hosting-code" value={code} onChange={(e) => setCode(e.target.value)} rows={6} spellCheck={false} placeholder="<!DOCTYPE html>…" className="mt-2.5 w-full rounded-[16px] border border-ink/15 bg-canvas p-4 font-mono text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent" />
          {online && <p className="mt-1 font-body text-[14px] text-ink-muted">Cette page remplacera ton site actuel.</p>}
          <Button showArrow={false} disabled={!code.trim()} className="mt-3 w-full sm:w-auto">Mettre cette page en ligne</Button>
        </form>
      )}

      {message && <p role="alert" className="mt-4 font-body text-[15px] leading-relaxed text-amber-300">{message}</p>}

      {!busy && (
        <div className="mt-4">
          {help ? (
            <PromptBlock label="À donner à ton outil pour avoir le bon fichier" text={EXPORT_PROMPT} />
          ) : (
            <button type="button" onClick={() => setHelp(true)} className="min-h-10 font-body text-[14.5px] font-medium text-accent-light underline-offset-4 hover:underline">Je n&apos;ai pas de fichier, comment je fais ?</button>
          )}
        </div>
      )}
    </section>
  );
}

function Address({ hosted, fresh, onRenamed }: { hosted: HostedSite; fresh: boolean; onRenamed: (hosted: HostedSite) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(hosted.slug);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/hebergement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await res.json();
      if (!res.ok || !data.hosted) return setNote(data.message ?? "Ça n'a pas marché, réessaie.");
      onRenamed(data.hosted);
    } catch {
      setNote("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="flex items-center gap-2 font-body text-[15px] font-semibold text-success"><Check className="size-5" strokeWidth={3} /> {fresh ? "C'est en ligne. Bravo !" : "Ton site est en ligne"}</p>
      {editing ? (
        <form onSubmit={rename} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <span className="flex h-13 min-h-13 min-w-0 items-center rounded-full border border-ink/15 bg-canvas px-5 focus-within:border-accent">
            <input aria-label="Le nom de ton site" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoCorrect="off" maxLength={32} className="min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none" />
            <span className="shrink-0 font-body text-[15px] text-ink-faint">.{HOSTING_DOMAIN}</span>
          </span>
          <Button size="sm" showArrow={false} disabled={busy || name.trim().length < 3}>{busy ? <Loader2 className="size-4 animate-spin" /> : "Changer le nom"}</Button>
          <button type="button" onClick={() => setEditing(false)} className="min-h-10 font-body text-[14px] text-ink-muted">Annuler</button>
        </form>
      ) : (
        <>
          <a href={hosted.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex max-w-full items-center gap-2 font-display text-[22px] font-semibold text-ink underline-offset-4 hover:underline sm:text-[28px]">
            <span className="min-w-0 break-words">{hosted.slug}<wbr />.{HOSTING_DOMAIN}</span> <ExternalLink className="size-5 shrink-0 text-accent-light" />
          </a>
          <div><button type="button" onClick={() => setEditing(true)} className="mt-1 min-h-10 font-body text-[14px] text-ink-muted underline-offset-4 hover:text-ink hover:underline">Changer le nom</button></div>
        </>
      )}
      {note && <p role="alert" className="mt-2 font-body text-[14.5px] text-amber-300">{note}</p>}
    </div>
  );
}
