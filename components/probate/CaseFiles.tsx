"use client";

import { useRef, useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate } from "@/lib/deals/calc";
import { FILE_CATEGORIES, PROBATE_BUCKET, fileSizeLabel, type CaseFile, type FileCategory } from "@/lib/probate/types";
import { inputCls } from "@/components/deals/ui";
import { Chip, FileIcon, SectionCard, smallBtn } from "./ui";

const MAX_MB = 50;

// PDFs, scans, photos and documents for the case, in a private bucket.
export function CaseFiles({ caseId, files, onChanged }: { caseId: string; files: CaseFile[]; onChanged: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const pick = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<FileCategory>("Court Filing");
  const [filter, setFilter] = useState<"" | FileCategory>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function upload(list: FileList | File[] | null) {
    if (!list || list.length === 0) return;
    setError(null);
    const all = Array.from(list);
    let done = 0;
    for (const file of all) {
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`${file.name} is over ${MAX_MB} MB and was skipped.`);
        continue;
      }
      setBusy(`UPLOADING ${done + 1} OF ${all.length}...`);
      const safe = file.name.replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-").slice(-80) || "file";
      const path = `${caseId}/${crypto.randomUUID()}-${safe}`;
      const up = await supabase.storage.from(PROBATE_BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (up.error) {
        setError(`${file.name}: ${up.error.message}`);
        continue;
      }
      const ins = await supabase.from("probate_files").insert({ case_id: caseId, name: file.name, path, size: file.size, mime: file.type || null, category });
      if (ins.error) {
        await supabase.storage.from(PROBATE_BUCKET).remove([path]);
        setError(`${file.name}: ${ins.error.message}`);
        continue;
      }
      done++;
    }
    setBusy(null);
    if (pick.current) pick.current.value = "";
    await onChanged();
  }

  async function open(f: CaseFile) {
    const { data, error } = await supabase.storage.from(PROBATE_BUCKET).createSignedUrl(f.path, 60 * 10);
    if (error || !data) return setError(error?.message ?? "Could not open the file.");
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function setCat(f: CaseFile, c: FileCategory) {
    await supabase.from("probate_files").update({ category: c }).eq("id", f.id);
    await onChanged();
  }

  async function remove(f: CaseFile) {
    if (!window.confirm(`Delete ${f.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from("probate_files").delete().eq("id", f.id);
    if (error) return setError(error.message);
    await supabase.storage.from(PROBATE_BUCKET).remove([f.path]);
    await onChanged();
  }

  const shown = files.filter((f) => !filter || f.category === filter);

  return (
    <div className="space-y-4">
      <SectionCard title="Upload Files">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            upload(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition ${drag ? "border-brand-yellow bg-brand-yellow/10" : "border-white/15"}`}
        >
          <div className="mx-auto grid max-w-md gap-3 sm:grid-cols-[1fr_auto]">
            <select value={category} onChange={(e) => setCategory(e.target.value as FileCategory)} className={inputCls}>
              {FILE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button type="button" disabled={!!busy} onClick={() => pick.current?.click()} className={`${smallBtn()} justify-center px-5 py-3`}>
              {busy ?? "+ CHOOSE FILES"}
            </button>
          </div>
          <p className="mt-3 text-xs text-gray-500">PDFs, scans, photos or documents, up to {MAX_MB} MB each. On a computer you can drag files here.</p>
          <input ref={pick} type="file" multiple hidden onChange={(e) => upload(e.target.files)} />
        </div>
        {error && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-red-300">{error}</p>}
      </SectionCard>

      <SectionCard
        title={`Files (${files.length})`}
        action={
          files.length > 0 && (
            <select value={filter} onChange={(e) => setFilter(e.target.value as "" | FileCategory)} className="rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs font-bold text-white">
              <option value="">All</option>
              {FILE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )
        }
      >
        {shown.length === 0 ? (
          <p className="text-sm text-gray-400">{files.length ? "No files in this category." : "No files yet."}</p>
        ) : (
          <ul className="space-y-2">
            {shown.map((f) => (
              <li key={f.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <FileIcon mime={f.mime} />
                <button onClick={() => open(f)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate font-bold text-white hover:underline">{f.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                    <Chip label={f.category} cls="bg-white/10 text-gray-300" />
                    {shortDate(f.created_at)}
                    {f.size ? <span>&bull; {fileSizeLabel(f.size)}</span> : null}
                  </span>
                </button>
                <select
                  value={f.category}
                  onChange={(e) => setCat(f, e.target.value as FileCategory)}
                  aria-label="Change category"
                  className="hidden rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs text-white sm:block"
                >
                  {FILE_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <button onClick={() => remove(f)} aria-label={`Delete ${f.name}`} className="text-lg font-bold leading-none text-gray-500 hover:text-red-400">
                  &times;
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
