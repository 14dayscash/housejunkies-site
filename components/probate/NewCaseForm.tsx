"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { tidyAddress } from "@/lib/deals/calc";
import { CASE_SECTIONS, CASE_STATUSES, type CaseStatus } from "@/lib/probate/types";
import { CheckIcon, btnPrimary, inputCls, parseNum } from "@/components/deals/ui";
import { CaseFieldInput } from "./CaseFieldInput";
import { Field } from "./ui";

export const ADDRESS_PENDING = "Address Not Added";

// New Case as one long form (Dominic, 2026-12-03). Everything is optional,
// because sometimes we only have part of the information at first.
export function NewCaseForm({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const supabase = dealsSupabase()!;
  const [values, setValues] = useState<Record<string, string>>({ county: "Tulare" });
  const [status, setStatus] = useState<CaseStatus>("Under Contract");
  const [firstNote, setFirstNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const row: Record<string, string | number | null> = { status };
    for (const s of CASE_SECTIONS)
      for (const f of s.fields) {
        const v = (values[f.key] ?? "").trim();
        row[f.key] = v === "" ? null : f.kind === "money" ? parseNum(v) : v;
      }
    const addr = (values.property_address ?? "").trim();
    row.property_address = addr ? tidyAddress(addr) : ADDRESS_PENDING;
    if (!row.court && row.county && row.county !== "Other") row.court = `${row.county} County Superior Court`;
    const { data, error } = await supabase.from("probate_cases").insert(row).select("id").single();
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    const id = (data as { id: string }).id;
    if (firstNote.trim()) {
      const { data: s } = await supabase.auth.getSession();
      const m = s.session?.user.user_metadata ?? {};
      await supabase.from("probate_notes").insert({ case_id: id, kind: "Note", body: firstNote.trim(), author_name: m.display_name || m.full_name || null });
    }
    setBusy(false);
    onCreated(id);
  }

  return (
    <form onSubmit={create} className="hj-slide-next mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onCancel} className="font-semibold text-brand-yellow hover:underline">
          &larr; Back to Cases
        </button>
      </div>
      <div>
        <h1 className="font-display text-3xl font-bold text-white">New Probate Case</h1>
        <p className="mt-1 text-gray-400">Fill in what you have. Everything can be added or changed later.</p>
      </div>

      <section className="rounded-2xl border border-white/[0.08] bg-[#141414] p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-white">Status</h2>
        <select value={status} onChange={(e) => setStatus(e.target.value as CaseStatus)} className={inputCls}>
          {CASE_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </section>

      {CASE_SECTIONS.map((s) => (
        <section key={s.title} className="rounded-2xl border border-white/[0.08] bg-[#141414] p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-white">{s.title}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {s.fields.map((f) => (
              <Field key={f.key} label={f.label} className={f.wide ? "sm:col-span-2" : ""}>
                <CaseFieldInput def={f} value={values[f.key] ?? ""} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
              </Field>
            ))}
          </div>
        </section>
      ))}

      <section className="rounded-2xl border border-white/[0.08] bg-[#141414] p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-white">First Note</h2>
        <textarea rows={3} value={firstNote} onChange={(e) => setFirstNote(e.target.value)} placeholder="How did this case come in? Anything to remember?" className={inputCls} />
      </section>

      {error && <p className="rounded-xl bg-red-500/10 p-4 font-semibold text-red-300">{error}</p>}

      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-brand-black via-brand-black to-transparent px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-6">
        <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-4 text-lg`}>
          <CheckIcon className="h-5 w-5" /> {busy ? "Creating..." : "Create Case"}
        </button>
      </div>
    </form>
  );
}
