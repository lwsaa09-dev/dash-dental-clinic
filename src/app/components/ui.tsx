"use client";

import { useEffect, type ReactNode } from "react";
import { Stethoscope, X } from "lucide-react";
import { useStore } from "../lib/store";
import type { FinStatus, ProcedureKey } from "../lib/types";
import type { TKey } from "../lib/i18n";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const { t } = useStore();
  const box = size === "lg" ? "h-14 w-14 rounded-2xl" : "h-11 w-11 rounded-2xl";
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${box} grid shrink-0 place-items-center text-ink`}
        style={{
          background: "linear-gradient(145deg,#6ee7d4,#2dd4bf)",
          boxShadow: "0 12px 24px -10px rgba(20,184,166,.7), inset 0 1px 0 rgba(255,255,255,.6)",
        }}
      >
        <Stethoscope size={size === "lg" ? 26 : 22} strokeWidth={2.2} />
      </div>
      <div className="leading-tight">
        <div className="text-lg font-extrabold tracking-tight text-ink">
          Denta<span className="text-[#14b8a6]">3D</span> DZ
        </div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a8176]">{t("tagline")}</div>
      </div>
    </div>
  );
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useStore();
  const base = "rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors";
  return (
    <div
      dir="ltr"
      className={`inline-flex items-center rounded-full border border-black/5 bg-[#efeae2] p-1 shadow-inner ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang("fr")}
        className={`${base} ${lang === "fr" ? "bg-ink text-white shadow" : "text-[#6f675d] hover:text-ink"}`}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLang("ar")}
        className={`${base} ${lang === "ar" ? "bg-ink text-white shadow" : "text-[#6f675d] hover:text-ink"}`}
      >
        عربي
      </button>
    </div>
  );
}

type Tone = "mint" | "coral" | "amber" | "gray" | "dark";
const TONES: Record<Tone, string> = {
  mint: "bg-[#d9f7f0] text-[#0d7a6b]",
  coral: "bg-[#fde4de] text-[#c2452d]",
  amber: "bg-[#fdf0cf] text-[#a36a00]",
  gray: "bg-[#ece7df] text-[#6f675d]",
  dark: "bg-ink text-white",
};

export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function FinBadge({ status }: { status: FinStatus }) {
  const { t } = useStore();
  if (status === "paid") return <Badge tone="mint">{t("stPaid")}</Badge>;
  if (status === "partial") return <Badge tone="amber">{t("stPartial")}</Badge>;
  if (status === "debt") return <Badge tone="coral">{t("stDebt")}</Badge>;
  return <Badge tone="gray">{t("stNone")}</Badge>;
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-[#2b2620]/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        className={`animate-pop clay-porcelain relative max-h-[92vh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-b-3xl ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h3 className="text-lg font-extrabold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#6f675d] shadow hover:text-ink"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-[#9a9083]">{hint}</p> : null}
    </div>
  );
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#f4c4b9] bg-[#fde4de] px-4 py-3 text-sm font-semibold text-[#b23a22]">
      {children}
    </div>
  );
}

export function procedureKey(p: ProcedureKey): TKey {
  const map: Record<ProcedureKey, TKey> = {
    detartrage: "pDetartrage",
    devitalisation: "pDevitalisation",
    composite: "pComposite",
    extraction: "pExtraction",
    orthodontie: "pOrthodontie",
    implant: "pImplant",
  };
  return map[p];
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink md:text-4xl">{title}</h1>
        {sub ? <p className="mt-1 text-sm text-[#8a8176]">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
