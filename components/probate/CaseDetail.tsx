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
import { Confetti } from "@/components/deals/ui";
import { MailIcon, PhoneIcon } from "./ui";
import { CaseNotes } from "./CaseNotes";
import { CaseDates, UpcomingDates } from "./CaseDates";
import { CaseFiles } from "./CaseFiles";
import { CaseHeirs } from "./CaseHeirs";
import { CaseDetailsCard } from "./CaseDetailsCard";
import { ADDRESS_PENDING } from "./NewCaseForm";

// One case with tabs: Overview, Heirs, Dates, Files, Notes. Overview shows the
// next 3 dates and the case details (Estate Attorney removed per Dominic).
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
  const pending = c.property_address === ADDRESS_PENDING;
  const [line1, line2] = pending ? ["Address Not Added", ""] : addressLines(c.property_address);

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
  const childChanged = async () => {
    await Promise.all([loadChildren(), supabase.from("probate_cases").update({ updated_at: new Date().toISOString() }).eq("id", c.id)]);
    await onChanged();
  };

  async function setStatus(status: CaseStatus) {
    const { error } = await supabase.from("probate_cases").update({ status, updated_at: new Date().toISOString() }).eq("id", c.id);
    if (error) return setError(error.message);
    await onChanged();
  }

  async function removeCase() {
    if (!window.confirm(`Delete this case?\n\nThis removes its heirs, dates, notes and files. This cannot be undone.`)) return;
    const paths = files.map((f) => f.path);
    const { error } = await supabase.from("probate_cases").delete().eq("id", c.id);
    if (error) return setError(error.message);
    if (paths.length) await supabase.storage.from(PROBATE_BUCKET).remove(paths);
    onDeleted();
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "heirs", label: "Heirs", count: heirs.length },
    { key: "dates", label: "Dates", count: dates.filter((d) => !d.done).length },
    { key: "files", label: "Files", count: files.length },
    { key: "notes", label: "Notes", count: notes.length },
  ];

  const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;
  const figures = [
    { label: "Contract Price", value: usd(c.contract_price) },
    { label: "Estimated Value", value: usd(c.estimated_value) },
    { label: "Contract Date", value: shortDate(c.contract_date) },
    { label: "Closing Date", value: shortDate(c.closing_date) },
  ];

  return (
    <div className="hj-slide-next mx-auto max-w-4xl space-y-5">
      {fresh && <Confetti />}
      <button onClick={onBack} className="font-semibold text-brand-yellow hover:underline">
        &larr; All Cases
      </button>

      {/* Case header */}
      <header className="rounded-2xl border border-white/[0.08] bg-[#141414] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className={`font-display text-2xl font-bold leading-tight sm:text-3xl ${pending ? "text-gray-400" : "text-white"}`}>{line1}</h1>
            {line2 && <p className="mt-0.5 text-lg text-gray-300">{line2}</p>}
            <p className="mt-2 text-gray-400">
              {c.decedent_name ? `Estate of ${c.decedent_name}` : "Estate name not added"}
              {c.case_number && ` · Case ${c.case_number}`}
            </p>
          </div>
          <label className="block shrink-0 sm:w-60">
            <span className="mb-1.5 block text-sm text-gray-400">Status</span>
            <span className="relative block">
              <span className={`pointer-events-none absolute left-4 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full ${caseColor(c.status).bar}`} />
              <select
                value={c.status}
                onChange={(e) => setStatus(e.target.value as CaseStatus)}
                className="w-full rounded-xl border border-white/15 bg-white/5 py-3 pl-10 pr-4 text-[17px] font-semibold text-white focus:border-brand-yellow focus:outline-none"
              >
                {CASE_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </span>
          </label>
        </div>

        {(c.seller_phone || c.seller_email) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-gray-400">{c.seller_name ?? "Seller"}</span>
            {c.seller_phone && (
              <a href={tel(c.seller_phone)} className="inline-flex items-center gap-2 rounded-xl bg-green-500/15 px-4 py-2.5 font-semibold text-green-300">
                <PhoneIcon /> Call
              </a>
            )}
            {c.seller_email && (
              <a href={`mailto:${c.seller_email}`} className="inline-flex items-center gap-2 rounded-xl bg-sky-500/15 px-4 py-2.5 font-semibold text-sky-300">
                <MailIcon /> Email
              </a>
            )}
          </div>
        )}

        <dl className="mt-5 grid grid-cols-2 border-t border-white/[0.06] pt-4 sm:grid-cols-4">
          {figures.map((f, i) => (
            <div key={f.label} className={`py-2 ${i % 2 === 1 ? "pl-4" : ""} sm:pl-4 sm:first:pl-0 ${i > 0 ? "sm:border-l sm:border-white/[0.06]" : ""}`}>
              <dt className="text-sm text-gray-400">{f.label}</dt>
              <dd className="text-lg font-semibold tabular-nums text-white">{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {error && <p className="rounded-xl bg-red-500/10 p-4 font-semibold text-red-300">{error}</p>}

      {/* Tabs */}
      <nav className="sticky top-[60px] z-30 -mx-4 overflow-x-auto bg-brand-black/95 px-4 py-2 sm:top-[84px]">
        <div className="flex gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-[15px] font-semibold transition active:scale-95 ${
                tab === t.key ? "bg-brand-yellow text-black" : "text-gray-300 hover:bg-white/5"
              }`}
            >
              {t.label}
              {t.count ? <span className={`ml-1.5 ${tab === t.key ? "text-black/60" : "text-gray-500"}`}>{t.count}</span> : null}
            </button>
          ))}
        </div>
      </nav>

      <div key={tab} className="hj-rise space-y-5">
        {tab === "overview" && (
          <>
            <UpcomingDates dates={dates} onChanged={childChanged} onSeeAll={() => setTab("dates")} />
            <CaseDetailsCard caseRow={c} onChanged={onChanged} />
            <div className="text-right">
              <button onClick={removeCase} className="text-sm font-semibold text-red-400 hover:underline">
                Delete Case
              </button>
            </div>
          </>
        )}
        {tab === "heirs" && <CaseHeirs caseId={c.id} heirs={heirs} onChanged={childChanged} />}
        {tab === "dates" && <CaseDates caseId={c.id} dates={dates} onChanged={childChanged} />}
        {tab === "files" && <CaseFiles caseId={c.id} files={files} onChanged={childChanged} />}
        {tab === "notes" && <CaseNotes caseId={c.id} session={session} notes={notes} onChanged={childChanged} reload={loadChildren} />}
      </div>
    </div>
  );
}
