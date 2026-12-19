export type Lang = "fr" | "ar";
export type MsgLang = "fr" | "dz";

export type ProcedureKey =
  | "detartrage"
  | "devitalisation"
  | "composite"
  | "extraction"
  | "orthodontie"
  | "implant";

export type Shade = "A1" | "A2" | "A3";

export interface Session {
  id: string;
  date: string;
  time: string;
  procedure: ProcedureKey;
  teeth: number[];
  shade: Shade | null;
  notes: string;
  cost: number;
  materialCost: number;
}

export interface Payment {
  id: string;
  date: string;
  time: string;
  amount: number;
  note: string;
}

export interface Appointment {
  date: string;
  time: string;
}

export interface Patient {
  id: string;
  name: string;
  phone: string;
  age: number | null;
  blood: string;
  history: string;
  createdAt: string;
  totalCost: number;
  teeth: number[];
  sessions: Session[];
  payments: Payment[];
  nextAppointment: Appointment | null;
}

export type StockCategory = "anesthetic" | "composite" | "impression" | "consumable";
export type StockUnit = "carpule" | "syringe" | "sachet" | "cartridge" | "piece";

export interface StockItem {
  id: string;
  fr: string;
  ar: string;
  category: StockCategory;
  unit: StockUnit;
  qty: number;
  threshold: number;
  price: number;
}

export type MessageKind = "reminder" | "balance" | "care";
export type MessageStatus = "scheduled" | "pending" | "sent";

export interface QueuedMessage {
  id: string;
  patientId: string;
  kind: MessageKind;
  status: MessageStatus;
  createdAt: string;
  scheduledFor: string | null;
  time: string | null;
  sentAt: string | null;
  lang: MsgLang | null;
}

export interface DB {
  patients: Patient[];
  stock: StockItem[];
  messages: QueuedMessage[];
}

export type FinStatus = "paid" | "partial" | "debt" | "none";
export type Tab = "dashboard" | "patients" | "stock" | "whatsapp";
