"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate } from "@/lib/deals/calc";
import { DATE_KINDS, daysUntil, isoDaysFromToday, whenLabel, type CaseDate, type DateKind } from "@/lib/probate/types";
import { CheckIcon, btnPrimary, inputCls } from "@/components/deals/ui";
import { Chip, SectionCard } from "./ui";

// One-tap starters. Days = how far out from today, when it is a set period.
const PRESETS: { title: string; kind: DateKind; days?: number }[] = [
  { title: "Notice of Proposed Action Period Ends", kind: "Notice", days: 15 },
  { title: "Court Confirmation Hearing", kind: "Hearing" },
  { title: "Follow Up Call", kind: "Call", days: 7 },
  { title: "Close of Escrow", kind: "Closing" },
];

const KIND_COLORS: Record<string, string> = {
  Hearing: "bg-purple-500/20 text-purple-300",
  Deadline: "bg-red-500/20 text-red-300",
  Notice: "bg-orange-500/20 text-orange-300",
  Filing: "bg-sky-500/20 text-sky-300",
  Closing: "bg-green-500/20 text-green-300",
  Call: "bg-teal-500/20 text-teal-300",
  Other: "bg-gray-500/20 text-gray-300",
};

export function CaseDates({ caseId, dates, onChanged }: { caseId: string; dates: CaseDate[]; onChanged: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<DateKind>("Deadline");
  const [due, setDue] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const late = dates.filter((d) => !d.done && daysUntil(d.due_date) < 0);
  const upcoming = dates.filter((d) => !d.done && daysUntil(d.due_date) >= 0);
  const done = dates.filter((d) => d.done).reverse();

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Enter what the date is for.");
    if (!due) return setError("Pick the date.");
    setBusy(true);
    const { error } = await supabase.from("probate_dates").insert({ case_id: caseId, title: title.trim(), kind, due_date: due, notes: notes.trim() || null });
    setBusy(false);
    if (error) return setError(error.message);
    setTitle("");
    setDue("");
    setNotes("");
    setError(null);
    await onChanged();
  }

  async function toggle(d: CaseDate) {
    await supabase.from("probate_dates").update({ done: !d.done }).eq("id", d.id);
    await onChanged();
  }

  async function remove(d: CaseDate) {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    await supabase.from("probate_dates").delete().eq("id", d.id);
    await onChanged();
  }

  const row = (d: CaseDate) => {
    const n = daysUntil(d.due_date);
    const tone = d.done ? "text-gray-500" : n < 0 ? "text-red-400" : n <= 3 ? "text-brand-yellow" : "text-gray-400";
    return (
      <li key={d.id} className={`flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3 ${d.done ? "opacity-60" : ""}`}>
        <button
          onClick={() => toggle(d)}
          aria-label={d.done ? "Mark not done" : "Mark done"}
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${d.done ? "border-green-400 bg-green-400 text-black" : "border-white/30 hover:border-brand-yellow"}`}
        >
          {d.done && <CheckIcon className="h-3.5 w-3.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`font-bold ${d.done ? "text-gray-400 line-through" : "text-white"}`}>{d.title}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <Chip label={d.kind} cls={KIND_COLORS[d.kind] ?? KIND_COLORS.Other} />
            <span className="text-gray-400">{shortDate(d.due_date)}</span>
            {!d.done && <span className={`font-bold uppercase tracking-wide ${tone}`}>{whenLabel(d.due_date)}</span>}
          </p>
          {d.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-gray-400">{d.notes}</p>}
        </div>
        <button onClick={() => remove(d)} aria-label="Delete date" className="text-lg font-bold leading-none text-gray-500 hover:text-red-400">
          &times;
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <SectionCard title="Add a Date">
        <div className="mb-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.title}
              type="button"
              onClick={() => {
                setTitle(p.title);
                setKind(p.kind);
                if (p.days != null) setDue(isoDaysFromToday(p.days));
              }}
              className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-gray-200 transition active:scale-95 hover:border-brand-yellow"
            >
              + {p.title}
              {p.days != null && <span className="text-gray-500"> ({p.days} Days)</span>}
            </button>
          ))}
        </div>
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_150px_170px]">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="WHAT IS IT FOR?" className={inputCls} />
          <select value={kind} onChange={(e) => setKind(e.target.value as DateKind)} className={inputCls}>
            {DATE_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} />
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className={`${inputCls} sm:col-span-2`} />
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "ADDING..." : "+ ADD DATE"}
          </button>
        </form>
        {error && <p className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-red-300">{error}</p>}
      </SectionCard>

      {late.length > 0 && (
        <SectionCard title={`Past Due (${late.length})`}>
          <ul className="space-y-2">{late.map(row)}</ul>
        </SectionCard>
      )}
      <SectionCard title="Upcoming">
        {upcoming.length === 0 ? <p className="text-sm text-gray-400">Nothing coming up.</p> : <ul className="space-y-2">{upcoming.map(row)}</ul>}
      </SectionCard>
      {done.length > 0 && (
        <SectionCard title={`Done (${done.length})`}>
          <ul className="space-y-2">{done.map(row)}</ul>
        </SectionCard>
      )}
    </div>
  );
}
