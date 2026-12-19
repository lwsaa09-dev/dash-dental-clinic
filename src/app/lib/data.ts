import type { ProcedureKey, Shade, StockItem } from "./types";

export const DEFAULT_STOCK: StockItem[] = [
  { id: "septanest", fr: "Septanest (carpules)", ar: "سبتانست (كاربول تخدير)", category: "anesthetic", unit: "carpule", qty: 50, threshold: 20, price: 90 },
  { id: "lidocaine", fr: "Lidocaïne (carpules)", ar: "ليدوكايين (كاربول تخدير)", category: "anesthetic", unit: "carpule", qty: 40, threshold: 15, price: 70 },
  { id: "comp-a1", fr: "Seringue composite A1", ar: "حقنة كومبوزيت A1", category: "composite", unit: "syringe", qty: 8, threshold: 3, price: 1800 },
  { id: "comp-a2", fr: "Seringue composite A2", ar: "حقنة كومبوزيت A2", category: "composite", unit: "syringe", qty: 10, threshold: 3, price: 1800 },
  { id: "comp-a3", fr: "Seringue composite A3", ar: "حقنة كومبوزيت A3", category: "composite", unit: "syringe", qty: 8, threshold: 3, price: 1800 },
  { id: "alginate", fr: "Alginate (empreinte)", ar: "ألجينات (طبعة)", category: "impression", unit: "sachet", qty: 10, threshold: 3, price: 900 },
  { id: "silicone", fr: "Silicone (empreinte)", ar: "سيليكون (طبعة)", category: "impression", unit: "cartridge", qty: 6, threshold: 2, price: 3500 },
  { id: "canules", fr: "Canules d'aspiration", ar: "أنابيب الشفط", category: "consumable", unit: "piece", qty: 100, threshold: 30, price: 12 },
  { id: "gants", fr: "Gants d'examen", ar: "قفازات الفحص", category: "consumable", unit: "piece", qty: 200, threshold: 60, price: 15 },
  { id: "compresses", fr: "Compresses stériles", ar: "ضمادات معقمة", category: "consumable", unit: "piece", qty: 150, threshold: 50, price: 10 },
  { id: "sachets", fr: "Sachets de stérilisation", ar: "أكياس التعقيم", category: "consumable", unit: "piece", qty: 120, threshold: 40, price: 20 },
];

export const PROCEDURES: ProcedureKey[] = [
  "detartrage",
  "devitalisation",
  "composite",
  "extraction",
  "orthodontie",
  "implant",
];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export interface Consumption {
  id: string;
  qty: number;
}

const BASE: Record<ProcedureKey, Consumption[]> = {
  detartrage: [
    { id: "gants", qty: 2 },
    { id: "canules", qty: 1 },
    { id: "sachets", qty: 1 },
  ],
  devitalisation: [
    { id: "septanest", qty: 2 },
    { id: "gants", qty: 2 },
    { id: "canules", qty: 1 },
    { id: "compresses", qty: 4 },
    { id: "sachets", qty: 2 },
  ],
  composite: [
    { id: "septanest", qty: 1 },
    { id: "comp-a2", qty: 1 },
    { id: "gants", qty: 2 },
    { id: "canules", qty: 1 },
    { id: "compresses", qty: 2 },
    { id: "sachets", qty: 1 },
  ],
  extraction: [
    { id: "lidocaine", qty: 2 },
    { id: "gants", qty: 2 },
    { id: "compresses", qty: 6 },
    { id: "canules", qty: 1 },
    { id: "sachets", qty: 1 },
  ],
  orthodontie: [
    { id: "alginate", qty: 1 },
    { id: "gants", qty: 2 },
    { id: "sachets", qty: 1 },
  ],
  implant: [
    { id: "septanest", qty: 3 },
    { id: "silicone", qty: 1 },
    { id: "gants", qty: 4 },
    { id: "compresses", qty: 8 },
    { id: "canules", qty: 2 },
    { id: "sachets", qty: 3 },
  ],
};

export function consumptionFor(procedure: ProcedureKey, shade: Shade | null): Consumption[] {
  return BASE[procedure].map((c) =>
    c.id === "comp-a2" && shade ? { id: `comp-${shade.toLowerCase()}`, qty: c.qty } : c,
  );
}

export const CARE_PROCEDURES: ProcedureKey[] = ["extraction", "implant", "devitalisation"];
