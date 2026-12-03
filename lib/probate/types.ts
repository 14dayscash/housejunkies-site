// Probate suite (/hj-probate) data shapes, statuses and field lists.

export const CASE_STATUSES = [
  "Under Contract",
  "Petition Filed",
  "Letters Issued",
  "Notice Period",
  "Court Confirmation",
  "Escrow Opened",
  "Closed",
  "On Hold",
  "Cancelled",
] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];
export const DONE_STATUSES: CaseStatus[] = ["Closed", "Cancelled"];

export const CASE_STATUS_COLORS: Record<string, { pill: string; text: string; bar: string }> = {
  "Under Contract": { pill: "bg-brand-yellow/20 text-brand-yellow", text: "text-brand-yellow", bar: "bg-brand-yellow" },
  "Petition Filed": { pill: "bg-sky-500/20 text-sky-300", text: "text-sky-300", bar: "bg-sky-400" },
  "Letters Issued": { pill: "bg-indigo-500/20 text-indigo-300", text: "text-indigo-300", bar: "bg-indigo-400" },
  "Notice Period": { pill: "bg-orange-500/20 text-orange-300", text: "text-orange-300", bar: "bg-orange-400" },
  "Court Confirmation": { pill: "bg-purple-500/20 text-purple-300", text: "text-purple-300", bar: "bg-purple-400" },
  "Escrow Opened": { pill: "bg-teal-500/20 text-teal-300", text: "text-teal-300", bar: "bg-teal-400" },
  Closed: { pill: "bg-green-500/20 text-green-300", text: "text-green-300", bar: "bg-green-400" },
  "On Hold": { pill: "bg-gray-500/20 text-gray-300", text: "text-gray-300", bar: "bg-gray-400" },
  Cancelled: { pill: "bg-red-500/20 text-red-300", text: "text-red-300", bar: "bg-red-400" },
};
export const caseColor = (s: string) => CASE_STATUS_COLORS[s] ?? CASE_STATUS_COLORS["On Hold"];

export const COUNTIES = ["Tulare", "Kings", "Fresno", "Kern", "Madera", "Merced", "Other"];
export const SELLER_ROLES = ["Executor", "Administrator", "Trustee", "Heir", "Other"];
export const AUTHORITY_OPTIONS = ["Full IAEA", "Limited IAEA", "Court Supervised", "Trust (No Probate)", "Unknown"];
export const OCCUPANCY_OPTIONS = ["Vacant", "Heir Living There", "Tenant Occupied", "Unknown"];

export type ProbateCase = {
  id: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  status: CaseStatus;
  property_address: string;
  apn: string | null;
  county: string | null;
  property_type: string | null;
  occupancy: string | null;
  property_notes: string | null;
  decedent_name: string | null;
  date_of_death: string | null;
  case_number: string | null;
  court: string | null;
  authority: string | null;
  letters_issued_date: string | null;
  seller_name: string | null;
  seller_role: string | null;
  seller_phone: string | null;
  seller_email: string | null;
  seller_address: string | null;
  attorney_name: string | null;
  attorney_firm: string | null;
  attorney_phone: string | null;
  attorney_email: string | null;
  contract_price: number | null;
  contract_date: string | null;
  estimated_value: number | null;
  deposit: number | null;
  escrow_company: string | null;
  escrow_number: string | null;
  closing_date: string | null;
  summary: string | null;
};
export type CaseField = Exclude<keyof ProbateCase, "id" | "created_at" | "updated_at" | "created_by" | "status">;

export type Heir = {
  id: string;
  case_id: string;
  created_at: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  share: string | null;
  consent: "Unknown" | "Agrees" | "Signed" | "Objecting";
  notes: string | null;
};
export const CONSENT_OPTIONS: Heir["consent"][] = ["Unknown", "Agrees", "Signed", "Objecting"];
export const CONSENT_COLORS: Record<string, string> = {
  Unknown: "bg-gray-500/20 text-gray-300",
  Agrees: "bg-sky-500/20 text-sky-300",
  Signed: "bg-green-500/20 text-green-300",
  Objecting: "bg-red-500/20 text-red-300",
};

export const DATE_KINDS = ["Hearing", "Deadline", "Notice", "Filing", "Closing", "Call", "Other"] as const;
export type DateKind = (typeof DATE_KINDS)[number];
export type CaseDate = {
  id: string;
  case_id: string;
  created_at: string;
  title: string;
  kind: DateKind;
  due_date: string;
  done: boolean;
  notes: string | null;
};

export const NOTE_KINDS = ["Note", "Call", "Email", "Text", "Court", "Property"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export const NOTE_COLORS: Record<string, string> = {
  Note: "bg-gray-500/20 text-gray-300",
  Call: "bg-green-500/20 text-green-300",
  Email: "bg-sky-500/20 text-sky-300",
  Text: "bg-teal-500/20 text-teal-300",
  Court: "bg-purple-500/20 text-purple-300",
  Property: "bg-orange-500/20 text-orange-300",
};
export type CaseNote = {
  id: string;
  case_id: string;
  created_at: string;
  created_by: string | null;
  author_name: string | null;
  kind: NoteKind;
  body: string;
};

export const FILE_CATEGORIES = ["Court Filing", "Letters", "Contract", "Notice", "Escrow", "ID", "Photos", "Other"] as const;
export type FileCategory = (typeof FILE_CATEGORIES)[number];
export type CaseFile = {
  id: string;
  case_id: string;
  created_at: string;
  created_by: string | null;
  name: string;
  path: string;
  size: number | null;
  mime: string | null;
  category: FileCategory;
};
export const PROBATE_BUCKET = "probate-files";

// Overview sections. Each one edits on its own.
export type FieldKind = "text" | "tel" | "email" | "date" | "money" | "select" | "textarea";
export type FieldDef = { key: CaseField; label: string; kind: FieldKind; options?: string[]; wide?: boolean };
export const CASE_SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Property",
    fields: [
      { key: "property_address", label: "Property Address", kind: "text", wide: true },
      { key: "apn", label: "APN", kind: "text" },
      { key: "county", label: "County", kind: "select", options: COUNTIES },
      { key: "property_type", label: "Property Type", kind: "text" },
      { key: "occupancy", label: "Occupancy", kind: "select", options: OCCUPANCY_OPTIONS },
      { key: "property_notes", label: "Property Notes", kind: "textarea", wide: true },
    ],
  },
  {
    title: "Estate and Court",
    fields: [
      { key: "decedent_name", label: "Decedent", kind: "text" },
      { key: "date_of_death", label: "Date of Death", kind: "date" },
      { key: "case_number", label: "Case Number", kind: "text" },
      { key: "court", label: "Court", kind: "text" },
      { key: "authority", label: "Authority", kind: "select", options: AUTHORITY_OPTIONS },
      { key: "letters_issued_date", label: "Letters Issued", kind: "date" },
    ],
  },
  {
    title: "Seller / Personal Representative",
    fields: [
      { key: "seller_name", label: "Name", kind: "text" },
      { key: "seller_role", label: "Role", kind: "select", options: SELLER_ROLES },
      { key: "seller_phone", label: "Phone", kind: "tel" },
      { key: "seller_email", label: "Email", kind: "email" },
      { key: "seller_address", label: "Mailing Address", kind: "text", wide: true },
    ],
  },
  {
    title: "Estate Attorney",
    fields: [
      { key: "attorney_name", label: "Attorney", kind: "text" },
      { key: "attorney_firm", label: "Firm", kind: "text" },
      { key: "attorney_phone", label: "Phone", kind: "tel" },
      { key: "attorney_email", label: "Email", kind: "email" },
    ],
  },
  {
    title: "Contract and Escrow",
    fields: [
      { key: "contract_price", label: "Contract Price", kind: "money" },
      { key: "contract_date", label: "Contract Date", kind: "date" },
      { key: "estimated_value", label: "Estimated Value", kind: "money" },
      { key: "deposit", label: "Deposit", kind: "money" },
      { key: "escrow_company", label: "Escrow Company", kind: "text" },
      { key: "escrow_number", label: "Escrow Number", kind: "text" },
      { key: "closing_date", label: "Closing Date", kind: "date" },
    ],
  },
  {
    title: "Case Summary",
    fields: [{ key: "summary", label: "Summary", kind: "textarea", wide: true }],
  },
];

// Days from today (negative = past). Dates are plain YYYY-MM-DD.
export function daysUntil(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function whenLabel(iso: string) {
  const n = daysUntil(iso);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n < 0 ? `${-n} Days Late` : `In ${n} Days`;
}

export function isoDaysFromToday(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fileSizeLabel(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
