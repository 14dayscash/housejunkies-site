"use client";

import { useState, type ReactNode } from "react";
import { dealsSupabase } from "@/lib/deals/supabaseClient";
import { tidyAddress } from "@/lib/deals/calc";
import { CASE_STATUSES, COUNTIES, SELLER_ROLES, type CaseStatus } from "@/lib/probate/types";
import { CheckIcon, bigInputCls, btnPrimary, inputCls, moneyInput, parseNum } from "@/components/deals/ui";

const STEPS = ["Property", "Estate", "Seller", "Contract"] as const;

// New Case in 4 quick screens. Only the address is required; everything
// else can be filled in later on the case page.
export function NewCaseWizard({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const supabase = dealsSupabase()!;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"next" | "back">("next");
  const [f, setF] = useState({
    property_address: "",
    county: "Tulare",
    decedent_name: "",
    date_of_death: "",
    case_number: "",
    court: "",
    seller_name: "",
    seller_role: "Executor",
    seller_phone: "",
    seller_email: "",
    contract_price: "",
    contract_date: "",
    status: "Under Contract" as CaseStatus,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const next = () => {
    setError(null);
    if (step === 0 && f.property_address.trim().length < 5) return setError("Enter the property address.");
    setDir("next");
    setStep((s) => s + 1);
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    setError(null);
    setDir("back");
    if (step === 0) onCancel();
    else setStep((s) => s - 1);
  };

  async function create() {
    setBusy(true);
    setError(null);
    const blank = (v: string) => (v.trim() === "" ? null : v.trim());
    const row = {
      property_address: tidyAddress(f.property_address),
      county: f.county || null,
      decedent_name: blank(f.decedent_name),
      date_of_death: f.date_of_death || null,
      case_number: blank(f.case_number),
      court: blank(f.court) ?? (f.county && f.county !== "Other" ? `${f.county} County Superior Court` : null),
      seller_name: blank(f.seller_name),
      seller_role: f.seller_name.trim() ? f.seller_role : null,
      seller_phone: blank(f.seller_phone),
      seller_email: blank(f.seller_email),
      contract_price: parseNum(f.contract_price),
      contract_date: f.contract_date || null,
      status: f.status,
    };
    const { data, error } = await supabase.from("probate_cases").insert(row).select("id").single();
    setBusy(false);
    if (error) return setError(error.message);
    onCreated((data as { id: string }).id);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={back} className="font-semibold text-brand-yellow hover:underline">
          &larr; {step === 0 ? "Back to Cases" : "Back"}
        </button>
        <p className="text-sm font-bold text-gray-400">
          Step {step + 1} of {STEPS.length}
        </p>
      </div>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-brand-yellow shadow-[0_0_12px_rgba(245,197,24,0.6)] transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <div key={step} className={dir === "next" ? "hj-slide-next" : "hj-slide-back"}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step < STEPS.length - 1) next();
            else create();
          }}
          className="rounded-2xl border border-white/10 bg-brand-charcoal p-6 sm:p-8"
        >
          {step === 0 && (
            <Screen eyebrow="New Probate Case" title="Property Address">
              <input value={f.property_address} onChange={set("property_address")} placeholder="123 Main St, Visalia, CA 93291" className={bigInputCls} />
              <Field label="County">
                <select value={f.county} onChange={set("county")} className={inputCls}>
                  {COUNTIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </Screen>
          )}
          {step === 1 && (
            <Screen eyebrow="Estate" title="Estate and Court" sub="Skip anything you don't have yet.">
              <Field label="Decedent Name">
                <input value={f.decedent_name} onChange={set("decedent_name")} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date of Death">
                  <input type="date" value={f.date_of_death} onChange={set("date_of_death")} className={inputCls} />
                </Field>
                <Field label="Case Number">
                  <input value={f.case_number} onChange={set("case_number")} className={inputCls} />
                </Field>
              </div>
              <Field label="Court">
                <input value={f.court} onChange={set("court")} placeholder={f.county !== "Other" ? `${f.county} County Superior Court` : "Court"} className={inputCls} />
              </Field>
            </Screen>
          )}
          {step === 2 && (
            <Screen eyebrow="Seller" title="Seller / Personal Representative" sub="Who signs for the estate.">
              <Field label="Name">
                <input value={f.seller_name} onChange={set("seller_name")} className={inputCls} />
              </Field>
              <Field label="Role">
                <select value={f.seller_role} onChange={set("seller_role")} className={inputCls}>
                  {SELLER_ROLES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Phone">
                  <input type="tel" value={f.seller_phone} onChange={set("seller_phone")} className={inputCls} />
                </Field>
                <Field label="Email">
                  <input type="email" value={f.seller_email} onChange={set("seller_email")} className={inputCls} />
                </Field>
              </div>
            </Screen>
          )}
          {step === 3 && (
            <Screen eyebrow="Contract" title="Contract Details">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Contract Price">
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">$</span>
                    <input inputMode="numeric" value={f.contract_price} onChange={(e) => setF((p) => ({ ...p, contract_price: moneyInput(e.target.value) }))} className={`${inputCls} pl-8`} />
                  </div>
                </Field>
                <Field label="Contract Date">
                  <input type="date" value={f.contract_date} onChange={set("contract_date")} className={inputCls} />
                </Field>
              </div>
              <Field label="Status">
                <select value={f.status} onChange={set("status")} className={inputCls}>
                  {CASE_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </Screen>
          )}

          {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm font-semibold text-red-300">{error}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} mt-6 w-full`}>
            {step < STEPS.length - 1 ? (
              <>NEXT &rsaquo;</>
            ) : (
              <>
                <CheckIcon className="h-5 w-5" /> {busy ? "CREATING..." : "CREATE CASE"}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function Screen({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-brand-yellow">{eyebrow}</p>
      <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">{title}</h2>
      {sub && <p className="mt-1 text-sm text-gray-400">{sub}</p>}
      <div className="mt-6 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-400">{label}</span>
      {children}
    </label>
  );
}
