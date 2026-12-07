"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { shortDate, tidyAddress, usd } from "@/lib/deals/calc";
import { CASE_SECTIONS, type FieldDef, type ProbateCase } from "@/lib/probate/types";
import { btnGhost, btnPrimary, moneyInput, parseNum } from "@/components/deals/ui";
import { CaseFieldInput } from "./CaseFieldInput";
import { ADDRESS_PENDING } from "./NewCaseForm";
import { Card, Field, Row, Sheet, textBtn } from "./ui";

function display(f: FieldDef, raw: unknown) {
  if (raw == null || raw === "" || raw === ADDRESS_PENDING) return null;
  if (f.kind === "money") return usd(Number(raw));
  if (f.kind === "date") return shortDate(String(raw));
  return String(raw);
}

// Every case detail as simple label / value rows. Each section has its own Edit.
export function CaseDetailsCard({ caseRow, onChanged }: { caseRow: ProbateCase; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<string | null>(null);
  const section = CASE_SECTIONS.find((s) => s.title === editing);

  return (
    <>
      {CASE_SECTIONS.map((s) => {
        const filled = s.fields.filter((f) => display(f, caseRow[f.key]) != null);
        return (
          <Card
            key={s.title}
            title={s.title}
            action={
              <button onClick={() => setEditing(s.title)} className={textBtn("plain")}>
                Edit
              </button>
            }
          >
            {filled.length === 0 ? (
              <button onClick={() => setEditing(s.title)} className="text-left text-gray-500 hover:text-gray-300">
                Nothing added yet. Tap to add.
              </button>
            ) : (
              <dl>
                {filled.map((f) => {
                  const raw = caseRow[f.key];
                  const text = display(f, raw)!;
                  return (
                    <Row key={f.key} label={f.label}>
                      {f.kind === "tel" ? (
                        <a href={`tel:${String(raw).replace(/[^\d+]/g, "")}`} className="text-green-300 hover:underline">
                          {text}
                        </a>
                      ) : f.kind === "email" ? (
                        <a href={`mailto:${raw}`} className="break-all text-sky-300 hover:underline">
                          {text}
                        </a>
                      ) : f.kind === "textarea" ? (
                        <span className="block whitespace-pre-wrap text-left">{text}</span>
                      ) : (
                        text
                      )}
                    </Row>
                  );
                })}
              </dl>
            )}
          </Card>
        );
      })}
      {section && <EditSheet title={section.title} fields={section.fields} caseRow={caseRow} onClose={() => setEditing(null)} onChanged={onChanged} />}
    </>
  );
}

function EditSheet({
  title,
  fields,
  caseRow,
  onClose,
  onChanged,
}: {
  title: string;
  fields: FieldDef[];
  caseRow: ProbateCase;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const supabase = dealsSupabase()!;
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const f of fields) {
      const raw = caseRow[f.key];
      v[f.key] = raw == null || raw === ADDRESS_PENDING ? "" : f.kind === "money" ? moneyInput(String(raw)) : String(raw);
    }
    return v;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const row: Record<string, string | number | null> = { updated_at: new Date().toISOString() };
    for (const f of fields) {
      const v = (values[f.key] ?? "").trim();
      if (f.key === "property_address") row[f.key] = v ? tidyAddress(v) : ADDRESS_PENDING;
      else row[f.key] = v === "" ? null : f.kind === "money" ? parseNum(v) : v;
    }
    const { error } = await supabase.from("probate_cases").update(row).eq("id", caseRow.id);
    setBusy(false);
    if (error) return setError(error.message);
    await onChanged();
    onClose();
  }

  return (
    <Sheet title={title} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <Field key={f.key} label={f.label} className={f.wide ? "sm:col-span-2" : ""}>
              <CaseFieldInput def={f} value={values[f.key] ?? ""} onChange={(v) => setValues((p) => ({ ...p, [f.key]: v }))} />
            </Field>
          ))}
        </div>
        {error && <p className="rounded-xl bg-red-500/10 p-3 font-semibold text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
        </div>
      </form>
    </Sheet>
  );
}
