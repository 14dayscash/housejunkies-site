"use client";

import { useState } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { CONSENT_COLORS, CONSENT_OPTIONS, type Heir } from "@/lib/probate/types";
import { CheckIcon, PencilIcon, btnGhost, btnPrimary, inputCls } from "@/components/deals/ui";
import { Chip, MailIcon, PhoneIcon, SectionCard, smallBtn } from "./ui";

type Draft = { name: string; relationship: string; phone: string; email: string; address: string; share: string; consent: Heir["consent"]; notes: string };
const empty: Draft = { name: "", relationship: "", phone: "", email: "", address: "", share: "", consent: "Unknown", notes: "" };

// Heirs and beneficiaries on the estate, with how they feel about the sale.
export function CaseHeirs({ caseId, heirs, onChanged }: { caseId: string; heirs: Heir[]; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<Heir | "new" | null>(null);
  const signed = heirs.filter((h) => h.consent === "Signed" || h.consent === "Agrees").length;

  return (
    <SectionCard
      title={`Heirs and Beneficiaries${heirs.length ? ` (${signed}/${heirs.length} On Board)` : ""}`}
      action={
        <button onClick={() => setEditing("new")} className={smallBtn()}>
          + ADD HEIR
        </button>
      }
    >
      {heirs.length === 0 ? (
        <p className="text-sm text-gray-400">No heirs added yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {heirs.map((h) => (
            <li key={h.id} className="relative rounded-xl border border-white/10 bg-white/5 p-4">
              <button onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`} className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand-yellow text-black transition active:scale-90">
                <PencilIcon className="h-3.5 w-3.5" />
              </button>
              <p className="pr-10 font-bold text-white">{h.name}</p>
              <p className="text-sm text-gray-400">
                {[h.relationship, h.share && `Share: ${h.share}`].filter(Boolean).join(" • ") || "Relationship not added"}
              </p>
              <p className="mt-2">
                <Chip label={h.consent} cls={CONSENT_COLORS[h.consent]} />
              </p>
              {h.address && <p className="mt-2 text-sm text-gray-300">{h.address}</p>}
              {h.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-400">{h.notes}</p>}
              {(h.phone || h.email) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {h.phone && (
                    <a href={`tel:${h.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-green-500/20 px-3 py-1.5 text-xs font-bold text-green-300">
                      <PhoneIcon /> {h.phone}
                    </a>
                  )}
                  {h.email && (
                    <a href={`mailto:${h.email}`} className="inline-flex items-center gap-1.5 break-all rounded-full bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-300">
                      <MailIcon /> {h.email}
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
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
    </SectionCard>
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
    const row = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === "string" && v.trim() === "" && k !== "consent" ? null : typeof v === "string" ? v.trim() : v]));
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
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="hj-pop max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-brand-charcoal p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold text-white">{heir ? "EDIT HEIR" : "ADD HEIR"}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl font-bold leading-none text-gray-400 hover:text-white">
            &times;
          </button>
        </div>
        <L label="Name">
          <input value={d.name} onChange={set("name")} className={inputCls} autoFocus />
        </L>
        <div className="grid grid-cols-2 gap-3">
          <L label="Relationship">
            <input value={d.relationship} onChange={set("relationship")} placeholder="Son, Daughter..." className={inputCls} />
          </L>
          <L label="Share">
            <input value={d.share} onChange={set("share")} placeholder="25%" className={inputCls} />
          </L>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <L label="Phone">
            <input type="tel" value={d.phone} onChange={set("phone")} className={inputCls} />
          </L>
          <L label="Email">
            <input type="email" value={d.email} onChange={set("email")} className={inputCls} />
          </L>
        </div>
        <L label="Address">
          <input value={d.address} onChange={set("address")} className={inputCls} />
        </L>
        <L label="On Board With the Sale?">
          <div className="grid grid-cols-4 gap-1.5">
            {CONSENT_OPTIONS.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => setD((p) => ({ ...p, consent: o }))}
                className={`rounded-lg border-2 py-2 text-[11px] font-extrabold uppercase transition ${d.consent === o ? "border-brand-yellow bg-brand-yellow/15 text-white" : "border-white/10 bg-white/5 text-gray-400"}`}
              >
                {o}
              </button>
            ))}
          </div>
        </L>
        <L label="Notes">
          <textarea rows={3} value={d.notes} onChange={set("notes")} className={inputCls} />
        </L>
        {error && <p className="rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button type="submit" disabled={busy} className={btnPrimary}>
            <CheckIcon className="h-5 w-5" /> {busy ? "SAVING..." : "SAVE"}
          </button>
          <button type="button" onClick={onClose} className={btnGhost}>
            CANCEL
          </button>
        </div>
        {heir && (
          <button type="button" onClick={remove} className="w-full pt-1 text-sm font-bold text-red-400 hover:underline">
            REMOVE HEIR
          </button>
        )}
      </form>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">{label}</span>
      {children}
    </label>
  );
}
