"use client";

import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { NOTE_COLORS, NOTE_KINDS, type CaseNote, type NoteKind } from "@/lib/probate/types";
import { displayName } from "@/components/deals/Shell";
import { Chip } from "./ui";

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// Case log: client calls, notes about the property, court updates.
// Newest at the bottom, like a text thread. Refreshes every 20 seconds.
export function CaseNotes({
  caseId,
  session,
  notes,
  onChanged,
  reload,
}: {
  caseId: string;
  session: Session;
  notes: CaseNote[];
  onChanged: () => Promise<void>;
  reload: () => Promise<void>;
}) {
  const supabase = dealsSupabase()!;
  const [kind, setKind] = useState<NoteKind>("Call");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"" | NoteKind>("");
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const me = session.user.id;

  useEffect(() => {
    const t = setInterval(reload, 20000);
    return () => clearInterval(t);
  }, [reload]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [notes.length]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    const { error } = await supabase.from("probate_notes").insert({ case_id: caseId, kind, body: text, author_name: displayName(session) });
    setBusy(false);
    if (error) return setError(error.message);
    setBody("");
    setError(null);
    await onChanged();
  }

  async function remove(n: CaseNote) {
    if (!window.confirm("Delete this note?")) return;
    await supabase.from("probate_notes").delete().eq("id", n.id);
    await onChanged();
  }

  const shown = notes.filter((n) => !filter || n.kind === filter);
  let lastDay = "";

  return (
    <div className="flex flex-col rounded-2xl border border-white/10 bg-brand-charcoal">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <h2 className="font-display text-base font-extrabold uppercase tracking-wide text-white sm:text-lg">Case Log</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value as "" | NoteKind)} className="rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-xs font-bold text-white">
          <option value="">All</option>
          {NOTE_KINDS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>

      <div className="max-h-[60dvh] min-h-[240px] space-y-3 overflow-y-auto px-4 py-4">
        {shown.length === 0 && <p className="py-10 text-center text-sm text-gray-500">No notes yet. Log the first call below.</p>}
        {shown.map((n) => {
          const mine = n.created_by === me;
          const day = dayLabel(n.created_at);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={n.id}>
              {showDay && <p className="my-3 text-center text-[10px] font-bold uppercase tracking-widest text-gray-500">{day}</p>}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`group max-w-[85%] rounded-2xl px-4 py-3 ${mine ? "rounded-br-md bg-brand-yellow/15 ring-1 ring-brand-yellow/30" : "rounded-bl-md bg-white/5 ring-1 ring-white/10"}`}>
                  <p className="mb-1 flex flex-wrap items-center gap-2 text-[11px]">
                    <Chip label={n.kind} cls={NOTE_COLORS[n.kind] ?? NOTE_COLORS.Note} />
                    <span className="font-bold text-gray-300">{mine ? "You" : n.author_name ?? "Team"}</span>
                    <span className="text-gray-500">{timeLabel(n.created_at)}</span>
                    {mine && (
                      <button onClick={() => remove(n)} aria-label="Delete note" className="ml-auto text-sm font-bold leading-none text-gray-500 hover:text-red-400">
                        &times;
                      </button>
                    )}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-white">{n.body}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form onSubmit={send} className="border-t border-white/10 p-3">
        <div className="mb-2 flex gap-1.5 overflow-x-auto">
          {NOTE_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide transition ${kind === k ? "bg-brand-yellow text-black" : "bg-white/5 text-gray-400"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={kind === "Call" ? "Who did you talk to and what was said?" : "Write a note..."}
            className="min-h-[52px] flex-1 resize-none rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-base text-white placeholder:text-gray-500 focus:border-brand-yellow focus:outline-none"
          />
          <button type="submit" disabled={busy || !body.trim()} aria-label="Send" className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-brand-yellow text-black transition active:scale-90 disabled:opacity-40">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <path d="M22 2 11 13" />
              <path d="M22 2 15 22l-4-9-9-4z" />
            </svg>
          </button>
        </div>
        {error && <p className="mt-2 text-sm font-semibold text-red-300">{error}</p>}
      </form>
    </div>
  );
}
