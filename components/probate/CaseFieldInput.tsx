"use client";

import type { FieldDef } from "@/lib/probate/types";
import { inputCls, moneyInput } from "@/components/deals/ui";

// One input for any case field (text, phone, email, date, money, dropdown, notes).
export function CaseFieldInput({ def, value, onChange }: { def: FieldDef; value: string; onChange: (v: string) => void }) {
  if (def.kind === "textarea") return <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
  if (def.kind === "select")
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="">Not set</option>
        {def.options?.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    );
  if (def.kind === "money")
    return (
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-gray-400">$</span>
        <input inputMode="numeric" value={value} onChange={(e) => onChange(moneyInput(e.target.value))} className={`${inputCls} pl-8`} />
      </div>
    );
  return <input type={def.kind === "text" ? "text" : def.kind} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
}
