"use client";

// Small pieces shared across the probate suite.
import { caseColor } from "@/lib/probate/types";

export function CaseStatusPill({ status }: { status: string }) {
  const c = caseColor(status);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${c.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.bar}`} />
      {status}
    </span>
  );
}

export function Chip({ label, cls }: { label: string; cls: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cls}`}>{label}</span>;
}

export function SectionCard({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-brand-charcoal p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-extrabold uppercase tracking-wide text-white sm:text-lg">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

export function smallBtn(kind: "yellow" | "ghost" | "red" = "yellow") {
  if (kind === "ghost")
    return "inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-bold text-gray-200 transition active:scale-95 hover:bg-white/5";
  if (kind === "red")
    return "inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-2 text-sm font-bold text-red-400 transition active:scale-95 hover:bg-red-500/10";
  return "inline-flex items-center gap-1.5 rounded-lg bg-brand-yellow px-3 py-2 text-sm font-bold text-black transition active:scale-95 hover:bg-brand-yellow-dark";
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

export function FileIcon({ mime, className = "h-6 w-6" }: { mime: string | null; className?: string }) {
  const label = !mime ? "FILE" : mime.includes("pdf") ? "PDF" : mime.startsWith("image/") ? "IMG" : mime.includes("word") ? "DOC" : mime.includes("sheet") || mime.includes("excel") ? "XLS" : "FILE";
  const color = label === "PDF" ? "text-red-300 bg-red-500/15" : label === "IMG" ? "text-teal-300 bg-teal-500/15" : label === "DOC" ? "text-sky-300 bg-sky-500/15" : label === "XLS" ? "text-green-300 bg-green-500/15" : "text-gray-300 bg-white/10";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-lg text-[10px] font-black tracking-wide ${color} ${className}`} style={{ width: 44, height: 44 }}>
      {label}
    </span>
  );
}
