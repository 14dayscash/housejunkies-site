"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate } from "@/lib/deals/calc";
import { DATE_KINDS, daysUntil, whenLabel, type CaseDate, type DateKind } from "@/lib/probate/types";
import { CheckIcon, btnGhost, btnPrimary, inputCls } from "@/components/deals/ui";
import { Card, Field, Sheet, textBtn } from "./ui";

// Overview card: the next 3 open dates, soonest first.
export function UpcomingDates({ dates, onChanged, onSeeAll }: { dates: CaseDate[]; onChanged: () => Promise<void>; onSeeAll: () => void }) {
  const next3 = dates.filter((d) => !d.done).slice(0, 3);
  return (
    <Card
      title="Upcoming Dates"
      action={
        <button onClick={onSeeAll} className={textBtn("plain")}>
          All Dates
        </button>
      }
    >
      {next3.length === 0 ? (
        <button onClick={onSeeAll} className="text-left text-gray-500 hover:text-gray-300">
          No dates coming up. Tap to add one.
        </button>
      ) : (
        <ul className="space-y-1">
          {next3.map((d) => (
            <DateLine key={d.id} d={d} onChanged={onChanged} />
          ))}
        </ul>
      )}
    </Card>
  );
}

// Dates tab: a plain Add Date button, then Past Due, Upcoming and Done.
export function CaseDates({ caseId, dates, onChanged }: { caseId: string; dates: CaseDate[]; onChanged: () => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const open = dates.filter((d) => !d.done);
  const groups = [
    { key: "late", title: "Past Due", list: open.filter((d) => daysUntil(d.due_date) < 0) },
    { key: "upcoming", title: "Upcoming", list: open.filter((d) => daysUntil(d.due_date) >= 0) },
    { key: "done", title: "Done", list: dates.filter((d) => d.done).reverse() },
  ];

  return (
    <div className="space-y-4">
      <button onClick={() => setAdding(true)} className={`${btnPrimary} w-full sm:w-auto sm:px-8`}>
        + Add Date
      </button>
      {dates.length === 0 && <Card><p className="text-gray-500">No dates yet.</p></Card>}
      {groups.map((g) =>
        g.list.length === 0 ? null : (
          <Card key={g.key} title={g.key === "late" ? `Past Due (${g.list.length})` : g.title}>
            <ul className="space-y-1">
              {g.list.map((d) => (
                <DateLine key={d.id} d={d} onChanged={onChanged} canDelete />
              ))}
            </ul>
          </Card>
        ),
      )}
      {adding && <AddDateSheet caseId={caseId} onClose={() => setAdding(false)} onChanged={onChanged} />}
    </div>
  );
}

function DateLine({ d, onChanged, canDelete }: { d: CaseDate; onChanged: () => Promise<void>; canDelete?: boolean }) {
  const supabase = dealsSupabase()!;
  const n = daysUntil(d.due_date);
  const when = d.done ? "Done" : whenLabel(d.due_date);
  const tone = d.done ? "text-gray-500" : n < 0 ? "text-red-400" : n <= 3 ? "text-brand-yellow" : "text-gray-400";

  async function toggle() {
    await supabase.from("probate_dates").update({ done: !d.done }).eq("id", d.id);
    await onChanged();
  }
  async function remove() {
    if (!window.confirm(`Delete "${d.title}"?`)) return;
    await supabase.from("probate_dates").delete().eq("id", d.id);
    await onChanged();
  }

  return (
    <li className="flex items-start gap-3 rounded-xl px-1 py-2.5">
      <button
        onClick={toggle}
        aria-label={d.done ? "Mark not done" : "Mark done"}
        className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${d.done ? "border-green-400 bg-green-400 text-black" : "border-gray-500 hover:border-brand-yellow"}`}
      >
        {d.done && <CheckIcon className="h-3.5 w-3.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-[17px] leading-snug ${d.done ? "text-gray-500 line-through" : "text-white"}`}>{d.title}</p>
        <p className="mt-0.5 text-sm text-gray-400">
          {shortDate(d.due_date)} &middot; {d.kind} &middot; <span className={`font-semibold ${tone}`}>{when}</span>
        </p>
        {d.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-gray-400">{d.notes}</p>}
      </div>
      {canDelete && (
        <button onClick={remove} aria-label="Delete date" className="px-1 text-xl leading-none text-gray-600 hover:text-red-400">
          &times;
        </button>
      )}
    </li>
  );
}

// Plain form: what it is, when, and what kind.
function AddDateSheet({ caseId, onClose, onChanged }: { caseId: string; onClose: () => void; onChanged: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [kind, setKind] = useState<DateKind>("Hearing");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Write what the date is for.");
    if (!due) return setError("Pick the date.");
    setBusy(true);
    const { error } = await supabase.from("probate_dates").insert({ case_id: caseId, title: title.trim(), kind, due_date: due, notes: notes.trim() || null });
    setBusy(false);
    if (error) return setError(error.message);
    await onChanged();
    onClose();
  }

  return (
    <Sheet title="Add a Date" onClose={onClose}>
      <form onSubmit={add} className="space-y-4">
        <Field label="What is it?">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Confirmation hearing" className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Type">
            <select value={kind} onChange={(e) => setKind(e.target.value as DateKind)} className={inputCls}>
              {DATE_KINDS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes (optional)">
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </Field>
        {error && <p className="rounded-xl bg-red-500/10 p-3 font-semibold text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Adding..." : "Add Date"}
          </button>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
        </div>
      </form>
    </Sheet>
  );
}
