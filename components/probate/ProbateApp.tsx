"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import type { CaseDate, ProbateCase } from "@/lib/probate/types";
import { DealsShell } from "@/components/deals/Shell";
import { ProbateDashboard } from "./ProbateDashboard";
import { NewCaseWizard } from "./NewCaseWizard";
import { CaseDetail } from "./CaseDetail";

// /hj-probate: probate case suite for Dominic, Abel, Ciara and Stephanie.
// Same login as /deals. The database only answers people on the probate list.
type View = { name: "dashboard" } | { name: "new" } | { name: "case"; id: string; fresh?: boolean };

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
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-brand-charcoal p-6 text-center">
        <p className="font-display text-xl font-extrabold text-white">PROBATE TEAM ONLY</p>
        <p className="mt-2 text-gray-400">Ask Dominic or Abel to turn on Probate Access for your account.</p>
      </div>
    );
  return <Suite session={session} />;
}

function Suite({ session }: { session: Session }) {
  const supabase = dealsSupabase()!;
  const [view, setView] = useState<View>({ name: "dashboard" });
  const [cases, setCases] = useState<ProbateCase[]>([]);
  const [dates, setDates] = useState<CaseDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const home = () => {
    setView({ name: "dashboard" });
    load();
  };

  if (view.name === "new") {
    return (
      <NewCaseWizard
        onCancel={home}
        onCreated={async (id) => {
          await load();
          setView({ name: "case", id, fresh: true });
        }}
      />
    );
  }

  if (view.name === "case") {
    const c = cases.find((x) => x.id === view.id);
    if (!c) return <p className="text-gray-400">{loading ? "Loading..." : "That case could not be found."}</p>;
    return (
      <CaseDetail
        key={c.id}
        session={session}
        caseRow={c}
        fresh={view.fresh}
        onBack={home}
        onChanged={load}
        onDeleted={home}
      />
    );
  }

  return (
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
