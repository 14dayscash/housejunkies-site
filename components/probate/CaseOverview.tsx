"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate, tidyAddress, usd } from "@/lib/deals/calc";
import { CASE_SECTIONS, type FieldDef, type ProbateCase } from "@/lib/probate/types";
import { CheckIcon, PencilIcon, btnGhost, btnPrimary, inputCls, moneyInput, parseNum } from "@/components/deals/ui";
import { SectionCard, smallBtn } from "./ui";

export function CaseOverview({
  caseRow,
  onChanged,
  onDelete,
}: {
  caseRow: ProbateCase;
  onChanged: () => Promise<void>;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-4">
      {CASE_SECTIONS.map((s) => (
        <Section key={s.title} title={s.title} fields={s.fields} caseRow={caseRow} onChanged={onChanged} />
      ))}
      <div className="flex justify-end pt-2">
        <button onClick={onDelete} className="font-semibold text-red-400 hover:underline">
          DELETE CASE
        </button>
      </div>
    </div>
  );
}

function display(f: FieldDef, raw: unknown) {
  if (raw == null || raw === "") return "";
  if (f.kind === "money") return usd(Number(raw));
  if (f.kind === "date") return shortDate(String(raw));
  return String(raw);
}

function Section({
  title,
  fields,
  caseRow,
  onChanged,
}: {
  title: string;
  fields: FieldDef[];
  caseRow: ProbateCase;
  onChanged: () => Promise<void>;
}) {
  const supabase = dealsSupabase()!;
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filled = fields.filter((f) => caseRow[f.key] != null && caseRow[f.key] !== "");

  function start() {
    const v: Record<string, string> = {};
    for (const f of fields) {
      const raw = caseRow[f.key];
      v[f.key] = raw == null ? "" : f.kind === "money" ? moneyInput(String(raw)) : String(raw);
    }
    setValues(v);
    setError(null);
    setEditing(true);
  }

  async function save() {
    setBusy(true);
    const row: Record<string, string | number | null> = { updated_at: new Date().toISOString() };
    for (const f of fields) {
      const v = (values[f.key] ?? "").trim();
      if (f.key === "property_address") {
        if (v.length < 5) {
          setBusy(false);
          return setError("The property address is required.");
        }
        row[f.key] = tidyAddress(v);
      } else row[f.key] = v === "" ? null : f.kind === "money" ? parseNum(v) : v;
    }
    const { error } = await supabase.from("probate_cases").update(row).eq("id", caseRow.id);
    setBusy(false);
    if (error) return setError(error.message);
    await onChanged();
    setEditing(false);
  }

  return (
    <SectionCard
      title={title}
      action={
        !editing && (
          <button onClick={start} className={smallBtn()}>
            <PencilIcon className="h-4 w-4" /> EDIT
          </button>
        )
      }
    >
      {!editing ? (
        filled.length === 0 ? (
          <button onClick={start} className="text-sm text-gray-400 hover:text-white">
            Nothing added yet. Tap EDIT to fill this in.
          </button>
        ) : (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {filled.map((f) => {
              const raw = caseRow[f.key];
              const text = display(f, raw);
              return (
                <div key={f.key} className={`rounded-lg bg-white/5 px-3 py-2 ${f.wide ? "col-span-2 sm:col-span-3" : ""}`}>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{f.label}</dt>
                  <dd className={`font-bold text-white ${f.kind === "textarea" ? "whitespace-pre-wrap font-semibold" : "break-words"}`}>
                    {f.kind === "tel" ? (
                      <a href={`tel:${String(raw).replace(/[^\d+]/g, "")}`} className="hover:underline">
                        {text}
                      </a>
                    ) : f.kind === "email" ? (
                      <a href={`mailto:${raw}`} className="break-all hover:underline">
                        {text}
                      </a>
                    ) : (
                      text
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={f.key} className={`block ${f.wide ? "sm:col-span-2" : ""}`}>
                <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">{f.label}</span>
                <Input def={f} value={values[f.key] ?? ""} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
              </label>
            ))}
          </div>
          {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-red-300">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={save} disabled={busy} className={btnPrimary}>
              <CheckIcon className="h-5 w-5" /> {busy ? "SAVING..." : "SAVE"}
            </button>
            <button onClick={() => setEditing(false)} className={btnGhost}>
              CANCEL
            </button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

function Input({ def, value, onChange }: { def: FieldDef; value: string; onChange: (v: string) => void }) {
  if (def.kind === "textarea") return <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
  if (def.kind === "select")
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">Pick One</option>
        {def.options?.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  if (def.kind === "money")
    return (
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">$</span>
        <input inputMode="numeric" value={value} onChange={(e) => onChange(moneyInput(e.target.value))} className={`${inputCls} pl-8`} />
      </div>
    );
  return <input type={def.kind === "text" ? "text" : def.kind} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
}
