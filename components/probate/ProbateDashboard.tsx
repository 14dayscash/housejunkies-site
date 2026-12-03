"use client";

import { useMemo, useState } from "react";
import { addressLines, shortDate } from "@/lib/deals/calc";
import {
  CASE_STATUSES,
  DONE_STATUSES,
  caseColor,
  daysUntil,
  whenLabel,
  type CaseDate,
  type CaseStatus,
  type ProbateCase,
} from "@/lib/probate/types";
import { CountUpMoney, btnPrimary, inputCls } from "@/components/deals/ui";
import { CaseStatusPill, PhoneIcon } from "./ui";

export function ProbateDashboard({
  cases,
  dates,
  loading,
  error,
  onNew,
  onOpen,
}: {
  cases: ProbateCase[];
  dates: CaseDate[];
  loading: boolean;
  error: string | null;
  onNew: () => void;
  onOpen: (id: string) => void;
}) {
  const [status, setStatus] = useState<"" | CaseStatus>("");
  const [search, setSearch] = useState("");

  const active = cases.filter((c) => !DONE_STATUSES.includes(c.status));
  const contractTotal = active.reduce((t, c) => t + (c.contract_price ?? 0), 0);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of cases) m[c.status] = (m[c.status] ?? 0) + 1;
    return m;
  }, [cases]);

  const byId = useMemo(() => new Map(cases.map((c) => [c.id, c])), [cases]);
  // Next open date per case, and the next 6 across all active cases.
  const nextDate = useMemo(() => {
    const m = new Map<string, CaseDate>();
    for (const d of dates) if (!m.has(d.case_id)) m.set(d.case_id, d);
    return m;
  }, [dates]);
  const upNext = dates.filter((d) => {
    const c = byId.get(d.case_id);
    return c && !DONE_STATUSES.includes(c.status);
  }).slice(0, 6);

  const q = search.trim().toLowerCase();
  const visible = cases.filter(
    (c) =>
      (!status || c.status === status) &&
      (!q ||
        [c.property_address, c.decedent_name, c.case_number, c.seller_name, c.apn]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))),
  );

  return (
    <div className="space-y-6">
      <button onClick={onNew} className={`${btnPrimary} w-full py-4 text-lg sm:w-auto sm:px-10`}>
        + New Case
      </button>

      <div className="hj-rise grid grid-cols-2 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1c1c1c] to-brand-black">
        <div className="p-5 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-yellow">Active Cases</p>
          <p className="mt-1 font-display text-3xl font-black tabular-nums text-white sm:text-4xl">{loading ? "-" : active.length}</p>
        </div>
        <div className="border-l border-white/10 p-5 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-yellow">Under Contract</p>
          <p className="mt-1 font-display text-2xl font-black tabular-nums text-green-400 sm:text-4xl">
            <CountUpMoney value={contractTotal} />
          </p>
        </div>
      </div>

      {upNext.length > 0 && (
        <div className="hj-rise rounded-2xl border border-white/10 bg-brand-charcoal p-5">
          <h2 className="mb-3 font-display text-base font-extrabold uppercase tracking-wide text-white">Up Next</h2>
          <ul className="divide-y divide-white/5">
            {upNext.map((d) => {
              const c = byId.get(d.case_id)!;
              const n = daysUntil(d.due_date);
              const tone = n < 0 ? "text-red-400" : n <= 3 ? "text-brand-yellow" : "text-gray-400";
              return (
                <li key={d.id}>
                  <button onClick={() => onOpen(c.id)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left">
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-white">{d.title}</span>
                      <span className="block truncate text-xs text-gray-400">{addressLines(c.property_address)[0]}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={`block text-xs font-bold uppercase tracking-wide ${tone}`}>{whenLabel(d.due_date)}</span>
                      <span className="block text-xs text-gray-500">{shortDate(d.due_date)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {CASE_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(status === s ? "" : s)}
            className={`relative overflow-hidden rounded-xl border bg-brand-charcoal p-3 text-left transition sm:p-4 ${
              status === s ? "border-white/40 bg-white/10" : "border-white/10 hover:border-white/25"
            }`}
          >
            <span className={`absolute inset-x-0 top-0 h-1 ${caseColor(s).bar}`} />
            <p className={`font-display text-2xl font-extrabold tabular-nums ${caseColor(s).text}`}>{counts[s] ?? 0}</p>
            <p className="text-[10px] font-bold uppercase leading-tight tracking-wide text-gray-400 sm:text-xs">{s}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <select value={status} onChange={(e) => setStatus(e.target.value as "" | CaseStatus)} className={inputCls}>
          <option value="">All Cases</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="search"
          placeholder="SEARCH ADDRESS, DECEDENT, CASE #, SELLER"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={inputCls}
        />
      </div>

      {error && <p className="rounded-xl bg-red-500/10 p-4 text-sm font-semibold text-red-300">{error}</p>}

      <section>
        <h2 className="mb-3 text-xl font-extrabold text-white">Cases</h2>
        {loading ? (
          <p className="text-gray-400">Loading cases...</p>
        ) : visible.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-brand-charcoal p-5 text-gray-400">
            {cases.length === 0 ? "Click New Case to Start!" : "No cases match."}
          </p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((c, i) => (
              <CaseCard key={c.id} c={c} next={nextDate.get(c.id)} index={i} onOpen={() => onOpen(c.id)} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CaseCard({ c, next, index, onOpen }: { c: ProbateCase; next?: CaseDate; index: number; onOpen: () => void }) {
  const [line1, line2] = addressLines(c.property_address);
  const n = next ? daysUntil(next.due_date) : null;
  return (
    <li
      className="hj-rise relative overflow-hidden rounded-2xl border border-white/10 bg-brand-charcoal transition active:scale-[0.99] hover:border-white/25"
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${caseColor(c.status).bar}`} />
      <button onClick={onOpen} className="block w-full p-4 pl-5 text-left">
        <p className="font-bold leading-snug text-white">
          {line1}
          {line2 && <span className="block font-normal text-gray-400">{line2}</span>}
        </p>
        {c.decedent_name && <p className="mt-1 text-sm text-gray-300">Estate of {c.decedent_name}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <CaseStatusPill status={c.status} />
          {c.case_number && <span className="text-xs font-bold uppercase tracking-wide text-gray-500">#{c.case_number}</span>}
        </p>
        {next && (
          <p className={`mt-3 rounded-lg px-3 py-2 text-xs font-bold ${n! < 0 ? "bg-red-500/15 text-red-300" : n! <= 3 ? "bg-brand-yellow/15 text-brand-yellow" : "bg-white/5 text-gray-300"}`}>
            NEXT: {next.title} &bull; {whenLabel(next.due_date)}
          </p>
        )}
      </button>
      {c.seller_name && (
        <div className="flex items-center justify-between gap-2 border-t border-white/5 px-5 py-3 text-sm">
          <span className="truncate text-gray-300">
            {c.seller_name}
            {c.seller_role && <span className="text-gray-500"> &bull; {c.seller_role}</span>}
          </span>
          {c.seller_phone && (
            <a href={`tel:${c.seller_phone.replace(/[^\d+]/g, "")}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500/20 text-green-300" aria-label={`Call ${c.seller_name}`}>
              <PhoneIcon />
            </a>
          )}
        </div>
      )}
    </li>
  );
}
