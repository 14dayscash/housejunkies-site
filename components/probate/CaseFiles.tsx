"use client";

import { useRef, useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate } from "@/lib/deals/calc";
import { FILE_CATEGORIES, PROBATE_BUCKET, fileSizeLabel, type CaseFile, type FileCategory } from "@/lib/probate/types";
import { btnGhost, inputCls } from "@/components/deals/ui";
import { DocIcon, Field, Sheet } from "./ui";

const MAX_MB = 50;

// The case file folder: divider tabs for each category, documents inside.
// Files live in a private bucket and open through short-lived links.
export function CaseFiles({ caseId, files, onChanged }: { caseId: string; files: CaseFile[]; onChanged: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const pick = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"All" | FileCategory>("All");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [selected, setSelected] = useState<CaseFile | null>(null);

  const counts: Record<string, number> = {};
  for (const f of files) counts[f.category] = (counts[f.category] ?? 0) + 1;
  // Show the tabs that have files, plus the one you are on.
  const tabs: ("All" | FileCategory)[] = ["All", ...FILE_CATEGORIES.filter((c) => counts[c] || c === tab)];
  const shown = files.filter((f) => tab === "All" || f.category === tab);
  const uploadCategory: FileCategory = tab === "All" ? "Other" : tab;

  async function upload(list: FileList | File[] | null) {
    if (!list || list.length === 0) return;
    setError(null);
    const all = Array.from(list);
    let n = 0;
    for (const file of all) {
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`${file.name} is over ${MAX_MB} MB and was skipped.`);
        continue;
      }
      n++;
      setBusy(`Uploading ${n} of ${all.length}...`);
      const safe = file.name.replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-").slice(-80) || "file";
      const path = `${caseId}/${crypto.randomUUID()}-${safe}`;
      const up = await supabase.storage.from(PROBATE_BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (up.error) {
        setError(`${file.name}: ${up.error.message}`);
        continue;
      }
      const ins = await supabase.from("probate_files").insert({ case_id: caseId, name: file.name, path, size: file.size, mime: file.type || null, category: uploadCategory });
      if (ins.error) {
        await supabase.storage.from(PROBATE_BUCKET).remove([path]);
        setError(`${file.name}: ${ins.error.message}`);
      }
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

  return (
    <section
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
    >
      <div className="mb-2 flex items-end justify-between gap-3 px-1">
        <h2 className="font-display text-lg font-bold text-white">Case File</h2>
        <button type="button" disabled={!!busy} onClick={() => pick.current?.click()} className="rounded-lg bg-brand-yellow px-3.5 py-2 text-sm font-bold text-black transition active:scale-95 disabled:opacity-60">
          {busy ?? "+ Add Files"}
        </button>
        <input ref={pick} type="file" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>

      {/* Folder divider tabs */}
      <div className="flex gap-1 overflow-x-auto pl-3">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-t-xl px-4 pb-2 pt-2.5 text-sm font-semibold transition ${
              tab === t ? "bg-[#2b2418] text-[#f0d9a8]" : "bg-[#1b1812] text-[#8f7f60] hover:text-[#d8c191]"
            }`}
          >
            {t}
            {t !== "All" && counts[t] ? <span className="ml-1.5 opacity-60">{counts[t]}</span> : null}
            {t === "All" && files.length ? <span className="ml-1.5 opacity-60">{files.length}</span> : null}
          </button>
        ))}
      </div>

      {/* Folder body */}
      <div className={`min-h-[180px] rounded-2xl rounded-tl-none border p-5 transition ${drag ? "border-brand-yellow bg-[#3a2f1a]" : "border-[#3a3122] bg-[#2b2418]"}`}>
        {shown.length === 0 ? (
          <button onClick={() => pick.current?.click()} className="flex h-[140px] w-full flex-col items-center justify-center text-[#a8946b] hover:text-[#f0d9a8]">
            <span className="text-[17px]">{files.length ? `Nothing filed under ${tab} yet.` : "This folder is empty."}</span>
            <span className="mt-1 text-sm">Tap to add PDFs, scans, photos or documents{tab !== "All" ? ` to ${tab}` : ""}.</span>
          </button>
        ) : (
          <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
            {shown.map((f) => (
              <li key={f.id}>
                <button onClick={() => open(f)} className="group block w-full text-center">
                  <span className="block transition group-hover:-translate-y-1">
                    <DocIcon mime={f.mime} name={f.name} />
                  </span>
                  <span className="mt-2 line-clamp-2 block break-words text-[13px] leading-tight text-[#f0e6d2]">{f.name}</span>
                </button>
                <button onClick={() => setSelected(f)} className="mt-0.5 block w-full text-center text-[11px] text-[#a8946b] hover:text-[#f0d9a8]">
                  {shortDate(f.created_at)} &middot; Options
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="mt-4 rounded-xl bg-red-500/15 p-3 text-sm font-semibold text-red-300">{error}</p>}
        <p className="mt-4 hidden text-center text-xs text-[#8f7f60] sm:block">You can also drag files onto this folder.</p>
      </div>

      {selected && <FileSheet f={selected} onClose={() => setSelected(null)} onOpen={() => open(selected)} onChanged={onChanged} />}
    </section>
  );
}

function FileSheet({ f, onClose, onOpen, onChanged }: { f: CaseFile; onClose: () => void; onOpen: () => void; onChanged: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const [cat, setCat] = useState<FileCategory>(f.category);

  async function save(c: FileCategory) {
    setCat(c);
    await supabase.from("probate_files").update({ category: c }).eq("id", f.id);
    await onChanged();
  }
  async function remove() {
    if (!window.confirm(`Delete ${f.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from("probate_files").delete().eq("id", f.id);
    if (!error) await supabase.storage.from(PROBATE_BUCKET).remove([f.path]);
    await onChanged();
    onClose();
  }

  return (
    <Sheet title="File" onClose={onClose}>
      <div className="mb-5 flex items-center gap-4">
        <DocIcon mime={f.mime} name={f.name} />
        <div className="min-w-0">
          <p className="break-words text-[17px] text-white">{f.name}</p>
          <p className="text-sm text-gray-400">
            Added {shortDate(f.created_at)}
            {f.size ? ` · ${fileSizeLabel(f.size)}` : ""}
          </p>
        </div>
      </div>
      <Field label="Filed under">
        <select value={cat} onChange={(e) => save(e.target.value as FileCategory)} className={inputCls}>
          {FILE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button onClick={onOpen} className="rounded-xl bg-brand-yellow px-4 py-3.5 font-bold text-black">
          Open
        </button>
        <button onClick={onClose} className={btnGhost}>
          Close
        </button>
      </div>
      <button onClick={remove} className="mt-3 w-full py-2 text-sm font-semibold text-red-400 hover:underline">
        Delete File
      </button>
    </Sheet>
  );
}
