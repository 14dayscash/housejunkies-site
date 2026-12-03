"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { addressLines } from "@/lib/deals/calc";
import type { CaseDate, ProbateCase } from "@/lib/probate/types";
import { DealsShell } from "@/components/deals/Shell";
import { ProbateDashboard } from "./ProbateDashboard";
import { NewCaseForm, ADDRESS_PENDING } from "./NewCaseForm";
import { CaseDetail } from "./CaseDetail";
import { BellIcon, Sheet } from "./ui";

// /hj-probate: probate case suite for Dominic, Abel, Ciara and Stephanie.
// Same login as /deals. The database only answers people on the probate list.
type View = { name: "dashboard" } | { name: "new" } | { name: "case"; id: string; fresh?: boolean };

type ProbateEvent = {
  id: string;
  created_at: string;
  case_id: string | null;
  actor_id: string | null;
  actor_name: string | null;
  kind: "case" | "note" | "status";
  message: string;
};

export function ProbateApp() {
  return (
    <DealsShell eyebrow="House Junkies Probate" title="Probate Suite">
      {(session) => <Gate session={session} />}
    </DealsShell>
  );
}

function Gate({ session }: { session: Session }) {
  const supabase = dealsSupabase()!;
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.rpc("is_probate_member").then(({ data }) => setAllowed(data === true));
  }, [supabase]);
  if (allowed === null) return <p className="text-gray-400">Loading...</p>;
  if (!allowed)
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#141414] p-6 text-center">
        <p className="font-display text-xl font-bold text-white">Probate Team Only</p>
        <p className="mt-2 text-gray-400">Ask Dominic or Abel to turn on Probate Access for your account.</p>
      </div>
    );
  return <Suite session={session} />;
}

function Suite({ session }: { session: Session }) {
  const supabase = dealsSupabase()!;
  const me = session.user.id;
  const [view, setView] = useState<View>({ name: "dashboard" });
  const [cases, setCases] = useState<ProbateCase[]>([]);
  const [dates, setDates] = useState<CaseDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<ProbateEvent[]>([]);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [bellOpen, setBellOpen] = useState(false);

  const load = useCallback(async () => {
    const [c, d] = await Promise.all([
      supabase.from("probate_cases").select("*").order("updated_at", { ascending: false }),
      supabase.from("probate_dates").select("*").eq("done", false).order("due_date", { ascending: true }),
    ]);
    setError(c.error?.message ?? d.error?.message ?? null);
    if (!c.error) setCases((c.data ?? []) as ProbateCase[]);
    if (!d.error) setDates((d.data ?? []) as CaseDate[]);
    setLoading(false);
  }, [supabase]);

  // Notifications: what other people did, newest first.
  const loadEvents = useCallback(async () => {
    const [e, s] = await Promise.all([
      supabase.from("probate_events").select("*").neq("actor_id", me).order("created_at", { ascending: false }).limit(60),
      supabase.from("probate_seen").select("seen_at").eq("user_id", me).maybeSingle(),
    ]);
    if (!e.error) setEvents((e.data ?? []) as ProbateEvent[]);
    if (!s.error) setSeenAt((s.data as { seen_at: string } | null)?.seen_at ?? null);
  }, [supabase, me]);

  useEffect(() => {
    load();
    loadEvents();
    const t = setInterval(loadEvents, 30000);
    return () => clearInterval(t);
  }, [load, loadEvents]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  // First time: only the last 3 days count as new, so nobody opens to a flood.
  const cutoff = seenAt ?? new Date(Date.now() - 3 * 86400000).toISOString();
  const unread = events.filter((e) => e.created_at > cutoff).length;

  useEffect(() => {
    document.title = unread ? `(${unread}) Probate | House Junkies Team` : "Probate | House Junkies Team";
  }, [unread]);

  async function openBell() {
    setBellOpen(true);
    const now = new Date().toISOString();
    await supabase.from("probate_seen").upsert({ user_id: me, seen_at: now });
  }
  function closeBell() {
    setBellOpen(false);
    setSeenAt(new Date().toISOString());
  }

  const byId = useMemo(() => new Map(cases.map((c) => [c.id, c])), [cases]);

  const home = () => {
    setView({ name: "dashboard" });
    load();
  };

  let content: React.ReactNode;
  if (view.name === "new") {
    content = (
      <NewCaseForm
        onCancel={home}
        onCreated={async (id) => {
          await load();
          setView({ name: "case", id, fresh: true });
        }}
      />
    );
  } else if (view.name === "case") {
    const c = byId.get(view.id);
    content = !c ? (
      <p className="text-gray-400">{loading ? "Loading..." : "That case could not be found."}</p>
    ) : (
      <CaseDetail key={c.id} session={session} caseRow={c} fresh={view.fresh} onBack={home} onChanged={load} onDeleted={home} />
    );
  } else {
    content = (
      <ProbateDashboard
        cases={cases}
        dates={dates}
        loading={loading}
        error={error}
        onNew={() => setView({ name: "new" })}
        onOpen={(id) => setView({ name: "case", id })}
      />
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <button onClick={openBell} className="relative inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#141414] px-4 py-2 text-sm font-semibold text-gray-200 transition hover:bg-white/5 active:scale-95">
          <BellIcon />
          Notifications
          {unread > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-yellow px-1.5 text-xs font-bold text-black">{unread > 99 ? "99+" : unread}</span>}
        </button>
      </div>

      {content}

      {bellOpen && (
        <Sheet title="Notifications" onClose={closeBell}>
          {events.length === 0 ? (
            <p className="py-8 text-center text-gray-500">Nothing yet. You will see new cases, notes and status changes from the team here.</p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {events.map((e) => {
                const c = e.case_id ? byId.get(e.case_id) : undefined;
                const where = !c ? "a case" : c.property_address === ADDRESS_PENDING ? c.decedent_name ?? "a case" : addressLines(c.property_address)[0];
                const isNew = e.created_at > cutoff;
                const dot = e.kind === "note" ? "bg-sky-400" : e.kind === "status" ? "bg-orange-400" : "bg-brand-yellow";
                return (
                  <li key={e.id}>
                    <button
                      disabled={!c}
                      onClick={() => {
                        closeBell();
                        if (c) setView({ name: "case", id: c.id });
                      }}
                      className="flex w-full gap-3 py-3.5 text-left disabled:opacity-60"
                    >
                      <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${isNew ? dot : "bg-white/15"}`} />
                      <span className="min-w-0">
                        <span className={`block text-[16px] leading-snug ${isNew ? "text-white" : "text-gray-300"}`}>
                          <b className="font-semibold">{e.actor_name ?? "Someone"}</b> {e.message}
                        </span>
                        <span className="mt-0.5 block truncate text-sm text-gray-500">
                          {where} &middot; {timeAgo(e.created_at)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Sheet>
      )}
    </>
  );
}

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} day${s < 2 * 86400 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
