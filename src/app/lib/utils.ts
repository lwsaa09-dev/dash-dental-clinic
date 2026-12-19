import type { FinStatus, MessageKind, MsgLang, Patient } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function todayStr(): string {
  return toISO(new Date());
}
export function nowTime(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return toISO(new Date(y, m - 1, d + n));
}
export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(Math.round(n));
}
export function formatDZD(n: number): string {
  return `${formatNumber(n)} DZD`;
}
export function formatDate(iso: string, lang: "fr" | "ar", opts?: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const locale = lang === "ar" ? "ar-DZ-u-nu-latn" : "fr-FR";
  return new Intl.DateTimeFormat(locale, opts ?? { day: "numeric", month: "short", year: "numeric" }).format(date);
}

/* ---------- Algerian phone helpers ---------- */

/** Normalizes any Algerian input (+213, 00213, 213, 0X) into local digits "0XXXXXXXXX". */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/[^\d+]/g, "");
  let rest: string | null = null;
  if (d.startsWith("+213")) rest = d.slice(4);
  else if (d.startsWith("00213")) rest = d.slice(5);
  else if (d.startsWith("213") && d.length >= 11) rest = d.slice(3);
  if (rest !== null) {
    rest = rest.replace(/\D/g, "").replace(/^0+/, "");
    d = "0" + rest;
  }
  return d.replace(/\D/g, "");
}
export function isValidDzMobile(raw: string): boolean {
  return /^0[567]\d{8}$/.test(normalizePhone(raw));
}
/** 0555123456 -> 213555123456 */
export function toInternational(raw: string): string {
  const n = normalizePhone(raw);
  return n.startsWith("0") ? "213" + n.slice(1) : n;
}
export function formatPhone(raw: string): string {
  const n = normalizePhone(raw);
  return n.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
}

export function matchesQuery(p: Patient, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (p.name.toLowerCase().includes(q)) return true;
  const digits = normalizePhone(q);
  if (digits.length >= 3 && /^[\d\s+().-]+$/.test(q)) {
    return normalizePhone(p.phone).includes(digits);
  }
  return false;
}

/* ---------- Finance helpers ---------- */

export function paidOf(p: Patient): number {
  return p.payments.reduce((s, x) => s + x.amount, 0);
}
export function remainingOf(p: Patient): number {
  return Math.max(0, p.totalCost - paidOf(p));
}
export function finStatus(p: Patient): FinStatus {
  const paid = paidOf(p);
  if (p.totalCost <= 0 && paid <= 0) return "none";
  if (paid >= p.totalCost) return "paid";
  if (paid > 0) return "partial";
  return "debt";
}

/* ---------- WhatsApp templates ---------- */

export function buildMessage(
  kind: MessageKind,
  lang: MsgLang,
  data: { name: string; time: string; amount: number },
): string {
  const { name, time, amount } = data;
  const amt = formatNumber(amount);
  if (lang === "fr") {
    if (kind === "reminder")
      return `Bonjour ${name}, rappel de votre rendez-vous dentaire demain à ${time} au cabinet. Merci de confirmer votre présence.`;
    if (kind === "balance")
      return `Bonjour ${name}, un rappel concernant le solde restant de votre traitement: ${amt} DZD. Merci.`;
    return `Bonjour ${name}, voici les conseils après votre soin dentaire : mordez sur la compresse pendant 30 minutes, évitez les boissons et aliments chauds pendant 24 h, privilégiez une alimentation molle et tiède, ne crachez pas et ne rincez pas la bouche vigoureusement. En cas de saignement ou de douleur importante, contactez le cabinet. Prompt rétablissement !`;
  }
  if (kind === "reminder")
    return `سلام ${name}، نفكروك بلي عندك موعد عند طبيب الأسنان غدوا على ${time}. نتمنى تأكدلنا حضورك.`;
  if (kind === "balance")
    return `سلام ${name}، تذكير لطيف بخصوص باقي حساب العلاج تاعك: ${amt} DZD. بارك الله فيك.`;
  return `سلام ${name}، نصائح بعد العلاج: ماتشربش السخون، ماتكولش على جيهة الضرسة، ورتاح مليح.`;
}

export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${toInternational(phone)}?text=${encodeURIComponent(text)}`;
}
