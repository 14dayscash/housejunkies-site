"use client";

// Shared pieces for the probate suite. Calm, readable, larger type: this tool
// is used all day by our paralegal, so fewer boxes and more breathing room.
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { caseColor } from "@/lib/probate/types";

export function StatusDot({ status, big }: { status: string; big?: boolean }) {
  const c = caseColor(status);
  return (
    <span className={`inline-flex items-center gap-2 font-semibold ${c.text} ${big ? "text-base" : "text-sm"}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${c.bar}`} />
      {status}
    </span>
  );
}

// Kept for older imports.
export const CaseStatusPill = StatusDot;

export function Chip({ label, cls }: { label: string; cls: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

// A plain card: one surface, a title, an optional action on the right.
export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.08] bg-[#141414] ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          {title && <h2 className="font-display text-lg font-bold text-white">{title}</h2>}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
// Kept for older imports.
export const SectionCard = Card;

export function textBtn(kind: "yellow" | "plain" | "red" = "yellow") {
  if (kind === "plain") return "rounded-lg px-3 py-2 text-sm font-semibold text-gray-300 transition hover:bg-white/5 active:scale-95";
  if (kind === "red") return "rounded-lg px-3 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 active:scale-95";
  return "rounded-lg bg-brand-yellow px-3.5 py-2 text-sm font-bold text-black transition hover:bg-brand-yellow-dark active:scale-95";
}
export const smallBtn = (k: "yellow" | "ghost" | "red" = "yellow") => textBtn(k === "ghost" ? "plain" : k);

// Label on the left, value on the right. Used for every detail list.
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-white/[0.06] py-3 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-sm text-gray-400">{label}</dt>
      <dd className="break-words text-[17px] text-white sm:text-right">{children}</dd>
    </div>
  );
}

// Pop-up sheet, drawn at the top of the page so nothing on the page can trap it.
// Slides up from the bottom on phones, centered on computers.
export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`hj-pop max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#161616] px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:rounded-2xl sm:px-7 ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold text-white">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-xl text-gray-300 hover:bg-white/10">
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

// Labeled form field with normal-case labels.
export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-gray-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

export function PhoneIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

export function MailIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

export function BellIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
    </svg>
  );
}

// A paper document with a colored corner tag for its type.
export function DocIcon({ mime, name }: { mime: string | null; name: string }) {
  const ext = (name.split(".").pop() ?? "").toUpperCase().slice(0, 4);
  const label = mime?.includes("pdf") ? "PDF" : mime?.startsWith("image/") ? "IMG" : ext || "FILE";
  const tag =
    label === "PDF" ? "bg-red-500" : label === "IMG" || ["JPG", "JPEG", "PNG", "HEIC"].includes(label) ? "bg-teal-500" : ["DOC", "DOCX"].includes(label) ? "bg-sky-500" : ["XLS", "XLSX", "CSV"].includes(label) ? "bg-green-600" : "bg-gray-500";
  return (
    <span className="relative mx-auto block h-[72px] w-[56px]">
      <span className="absolute inset-0 rounded-[6px] bg-[#f3efe6] shadow-[0_2px_8px_rgba(0,0,0,0.5)] [clip-path:polygon(0_0,72%_0,100%_22%,100%_100%,0_100%)]" />
      <span className="absolute right-0 top-0 h-[16px] w-[16px] rounded-bl-[4px] bg-[#d9d2c3]" />
      <span className="absolute inset-x-[8px] top-[26px] space-y-[5px]">
        <span className="block h-[3px] rounded bg-black/15" />
        <span className="block h-[3px] rounded bg-black/15" />
        <span className="block h-[3px] w-2/3 rounded bg-black/15" />
      </span>
      <span className={`absolute -left-1 bottom-2 rounded px-1 py-[1px] text-[9px] font-black text-white ${tag}`}>{label}</span>
    </span>
  );
}
