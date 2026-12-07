"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { CONSENT_OPTIONS, type Heir } from "@/lib/probate/types";
import { btnGhost, btnPrimary, inputCls } from "@/components/deals/ui";
import { Card, Field, MailIcon, PhoneIcon, Sheet, textBtn } from "./ui";

const CONSENT_TEXT: Record<string, string> = {
  Unknown: "text-gray-400",
  Agrees: "text-sky-300",
  Signed: "text-green-300",
  Objecting: "text-red-400",
};

type Draft = { name: string; relationship: string; phone: string; email: string; address: string; share: string; consent: Heir["consent"]; notes: string };
const empty: Draft = { name: "", relationship: "", phone: "", email: "", address: "", share: "", consent: "Unknown", notes: "" };

// Heirs and beneficiaries, one line each. Tap a name to edit.
export function CaseHeirs({ caseId, heirs, onChanged }: { caseId: string; heirs: Heir[]; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<Heir | "new" | null>(null);
  const onBoard = heirs.filter((h) => h.consent === "Signed" || h.consent === "Agrees").length;

  return (
    <Card
      title="Heirs"
      action={
        <button onClick={() => setEditing("new")} className={textBtn()}>
          + Add Heir
        </button>
      }
    >
      {heirs.length === 0 ? (
        <p className="text-gray-500">No heirs added yet.</p>
      ) : (
        <>
          <p className="mb-2 text-sm text-gray-400">
            {onBoard} of {heirs.length} on board with the sale
          </p>
          <ul className="divide-y divide-white/[0.06]">
            {heirs.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-3">
                <button onClick={() => setEditing(h)} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-[17px] text-white">{h.name}</p>
                  <p className="truncate text-sm text-gray-400">
                    {[h.relationship, h.share].filter(Boolean).join(" · ")}
                    {(h.relationship || h.share) && " · "}
                    <span className={`font-semibold ${CONSENT_TEXT[h.consent]}`}>{h.consent}</span>
                  </p>
                </button>
                {h.phone && (
                  <a href={`tel:${h.phone.replace(/[^\d+]/g, "")}`} aria-label={`Call ${h.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-green-300">
                    <PhoneIcon />
                  </a>
                )}
                {h.email && (
                  <a href={`mailto:${h.email}`} aria-label={`Email ${h.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-300">
                    <MailIcon />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {editing && (
        <HeirSheet
          caseId={caseId}
          heir={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await onChanged();
          }}
        />
      )}
    </Card>
  );
}

function HeirSheet({ caseId, heir, onClose, onSaved }: { caseId: string; heir: Heir | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const supabase = dealsSupabase()!;
  const [d, setD] = useState<Draft>(
    heir
      ? {
          name: heir.name,
          relationship: heir.relationship ?? "",
          phone: heir.phone ?? "",
          email: heir.email ?? "",
          address: heir.address ?? "",
          share: heir.share ?? "",
          consent: heir.consent,
          notes: heir.notes ?? "",
        }
      : empty,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setD((p) => ({ ...p, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!d.name.trim()) return setError("Enter the heir's name.");
    setBusy(true);
    const clean = (v: string) => (v.trim() === "" ? null : v.trim());
    const row = {
      name: d.name.trim(),
      relationship: clean(d.relationship),
      phone: clean(d.phone),
      email: clean(d.email),
      address: clean(d.address),
      share: clean(d.share),
      consent: d.consent,
      notes: clean(d.notes),
    };
    const res = heir ? await supabase.from("probate_heirs").update(row).eq("id", heir.id) : await supabase.from("probate_heirs").insert({ ...row, case_id: caseId });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    await onSaved();
  }

  async function remove() {
    if (!heir || !window.confirm(`Remove ${heir.name}?`)) return;
    const { error } = await supabase.from("probate_heirs").delete().eq("id", heir.id);
    if (error) return setError(error.message);
    await onSaved();
  }

  return (
    <Sheet title={heir ? "Edit Heir" : "Add Heir"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Name">
          <input value={d.name} onChange={set("name")} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Relationship">
            <input value={d.relationship} onChange={set("relationship")} placeholder="Daughter" className={inputCls} />
          </Field>
          <Field label="Share">
            <input value={d.share} onChange={set("share")} placeholder="25%" className={inputCls} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone">
            <input type="tel" value={d.phone} onChange={set("phone")} className={inputCls} />
          </Field>
          <Field label="Email">
            <input type="email" value={d.email} onChange={set("email")} className={inputCls} />
          </Field>
        </div>
        <Field label="Address">
          <input value={d.address} onChange={set("address")} className={inputCls} />
        </Field>
        <Field label="On board with the sale?">
          <select value={d.consent} onChange={set("consent")} className={inputCls}>
            {CONSENT_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field label="Notes">
          <textarea rows={3} value={d.notes} onChange={set("notes")} className={inputCls} />
        </Field>
        {error && <p className="rounded-xl bg-red-500/10 p-3 font-semibold text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
        </div>
        {heir && (
          <button type="button" onClick={remove} className="w-full py-2 text-sm font-semibold text-red-400 hover:underline">
            Remove Heir
          </button>
        )}
      </form>
    </Sheet>
  );
}
