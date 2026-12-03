"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { addressLines, shortDate, usd } from "@/lib/deals/calc";
import {
  CASE_STATUSES,
  PROBATE_BUCKET,
  caseColor,
  type CaseDate,
  type CaseFile,
  type CaseNote,
  type CaseStatus,
  type Heir,
  type ProbateCase,
} from "@/lib/probate/types";
import { Confetti, inputCls } from "@/components/deals/ui";
import { MailIcon, PhoneIcon } from "./ui";
import { CaseOverview } from "./CaseOverview";
import { CaseHeirs } from "./CaseHeirs";
import { CaseDates } from "./CaseDates";
import { CaseFiles } from "./CaseFiles";
import { CaseNotes } from "./CaseNotes";

type Tab = "overview" | "heirs" | "dates" | "files" | "notes";

export function CaseDetail({
  session,
  caseRow: c,
  fresh,
  onBack,
  onChanged,
  onDeleted,
}: {
  session: Session;
  caseRow: ProbateCase;
  fresh?: boolean;
  onBack: () => void;
  onChanged: () => Promise<void>;
  onDeleted: () => void;
}) {
  const supabase = dealsSupabase()!;
  const [tab, setTab] = useState<Tab>("overview");
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [dates, setDates] = useState<CaseDate[]>([]);
  const [files, setFiles] = useState<CaseFile[]>([]);
  const [notes, setNotes] = useState<CaseNote[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [line1, line2] = addressLines(c.property_address);

  const loadChildren = useCallback(async () => {
    const [h, d, f, n] = await Promise.all([
      supabase.from("probate_heirs").select("*").eq("case_id", c.id).order("created_at"),
      supabase.from("probate_dates").select("*").eq("case_id", c.id).order("due_date"),
      supabase.from("probate_files").select("*").eq("case_id", c.id).order("created_at", { ascending: false }),
      supabase.from("probate_notes").select("*").eq("case_id", c.id).order("created_at"),
    ]);
    setError(h.error?.message ?? d.error?.message ?? f.error?.message ?? n.error?.message ?? null);
    if (!h.error) setHeirs((h.data ?? []) as Heir[]);
    if (!d.error) setDates((d.data ?? []) as CaseDate[]);
    if (!f.error) setFiles((f.data ?? []) as CaseFile[]);
    if (!n.error) setNotes((n.data ?? []) as CaseNote[]);
  }, [supabase, c.id]);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  // Any change on a case bumps it to the top of the list.
  const touch = useCallback(async () => {
    await supabase.from("probate_cases").update({ updated_at: new Date().toISOString() }).eq("id", c.id);
  }, [supabase, c.id]);

  const childChanged = async () => {
    await Promise.all([loadChildren(), touch()]);
    await onChanged();
  };

  async function setStatus(status: CaseStatus) {
    const { error } = await supabase.from("probate_cases").update({ status, updated_at: new Date().toISOString() }).eq("id", c.id);
    if (error) return setError(error.message);
    await onChanged();
  }

  async function removeCase() {
    if (!window.confirm(`Delete the case for ${c.property_address}?\n\nThis removes its heirs, dates, notes and files. This cannot be undone.`)) return;
    const paths = files.map((f) => f.path);
    const { error } = await supabase.from("probate_cases").delete().eq("id", c.id);
    if (error) return setError(error.message);
    if (paths.length) await supabase.storage.from(PROBATE_BUCKET).remove(paths);
    onDeleted();
  }

  const openDates = dates.filter((d) => !d.done);
  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "heirs", label: "Heirs", count: heirs.length },
    { key: "dates", label: "Dates", count: openDates.length },
    { key: "files", label: "Files", count: files.length },
    { key: "notes", label: "Notes", count: notes.length },
  ];

  const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

  return (
    <div className="hj-slide-next mx-auto max-w-4xl space-y-5">
      {fresh && <Confetti />}
      <button onClick={onBack} className="font-semibold text-brand-yellow hover:underline">
        &larr; Back to Cases
      </button>

      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1f1f1f] to-brand-black p-6">
        <span className={`absolute inset-x-0 top-0 h-1 ${caseColor(c.status).bar}`} />
        <p className="text-2xl font-extrabold leading-snug text-white">
          {line1}
          {line2 && <span className="block text-base font-normal text-gray-300">{line2}</span>}
        </p>
        <p className="mt-2 text-sm text-gray-300">
          {c.decedent_name ? `Estate of ${c.decedent_name}` : "Estate name not added"}
          {c.case_number && <span className="text-gray-500"> &bull; Case #{c.case_number}</span>}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-end">
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-widest text-brand-yellow">Status</span>
            <select value={c.status} onChange={(e) => setStatus(e.target.value as CaseStatus)} className={inputCls}>
              {CASE_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            {c.seller_phone && (
              <a href={tel(c.seller_phone)} className="inline-flex items-center gap-1.5 rounded-full bg-green-500/20 px-3 py-2 text-xs font-bold uppercase tracking-wide text-green-300">
                <PhoneIcon /> Call Seller
              </a>
            )}
            {c.seller_email && (
              <a href={`mailto:${c.seller_email}`} className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-2 text-xs font-bold uppercase tracking-wide text-sky-300">
                <MailIcon /> Email Seller
              </a>
            )}
            {c.attorney_phone && (
              <a href={tel(c.attorney_phone)} className="inline-flex items-center gap-1.5 rounded-full bg-purple-500/20 px-3 py-2 text-xs font-bold uppercase tracking-wide text-purple-300">
                <PhoneIcon /> Call Attorney
              </a>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Contract Price", value: usd(c.contract_price) },
            { label: "Est. Value", value: usd(c.estimated_value) },
            { label: "Contract Date", value: shortDate(c.contract_date) },
            { label: "Closing", value: shortDate(c.closing_date) },
          ].map((b) => (
            <div key={b.label} className="rounded-lg bg-white/5 px-3 py-2">
              <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{b.label}</dt>
              <dd className="font-bold tabular-nums text-white">{b.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="sticky top-[60px] z-30 -mx-4 overflow-x-auto bg-brand-black/95 px-4 py-2 sm:top-[84px]">
        <div className="flex gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wide transition active:scale-95 ${
                tab === t.key ? "bg-brand-yellow text-black" : "bg-white/5 text-gray-300 hover:bg-white/10"
              }`}
            >
              {t.label}
              {t.count ? <span className={`ml-1.5 ${tab === t.key ? "text-black/60" : "text-gray-500"}`}>{t.count}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</p>}

      <div key={tab} className="hj-rise">
        {tab === "overview" && <CaseOverview caseRow={c} onChanged={onChanged} onDelete={removeCase} />}
        {tab === "heirs" && <CaseHeirs caseId={c.id} heirs={heirs} onChanged={childChanged} />}
        {tab === "dates" && <CaseDates caseId={c.id} dates={dates} onChanged={childChanged} />}
        {tab === "files" && <CaseFiles caseId={c.id} files={files} onChanged={childChanged} />}
        {tab === "notes" && <CaseNotes caseId={c.id} session={session} notes={notes} onChanged={childChanged} reload={loadChildren} />}
      </div>
    </div>
  );
}
