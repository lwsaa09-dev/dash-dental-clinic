"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Minus, PackagePlus, Plus } from "lucide-react";
import { useStore } from "../lib/store";
import { PROCEDURES, consumptionFor } from "../lib/data";
import type { StockCategory, StockItem } from "../lib/types";
import type { TKey } from "../lib/i18n";
import { formatDZD } from "../lib/utils";
import { Badge, Field, Modal, PageHeader, procedureKey } from "./ui";

const CATS: { key: StockCategory; label: TKey }[] = [
  { key: "anesthetic", label: "catAnesthetic" },
  { key: "composite", label: "catComposite" },
  { key: "impression", label: "catImpression" },
  { key: "consumable", label: "catConsumable" },
];

function RestockModal({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const { t, lang, restock } = useStore();
  const [add, setAdd] = useState("10");
  const [threshold, setThreshold] = useState(String(item.threshold));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    restock(item.id, Math.max(0, Number(add) || 0), Number(threshold) || 0);
    onClose();
  };

  return (
    <Modal title={`${t("restockTitle")} — ${lang === "ar" ? item.ar : item.fr}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="clay-inset flex items-center justify-between px-4 py-3 text-sm">
          <span className="font-semibold text-[#6f675d]">{t("currentQty")}</span>
          <span className="font-extrabold">
            {item.qty} {t(`unit_${item.unit}` as TKey)}
          </span>
        </div>
        <Field label={t("addQty")}>
          <input
            className="input"
            type="number"
            min={0}
            dir="ltr"
            value={add}
            onChange={(e) => setAdd(e.target.value)}
            autoFocus
          />
        </Field>
        <Field label={t("thresholdLabel")}>
          <input
            className="input"
            type="number"
            min={0}
            dir="ltr"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-light" onClick={onClose}>
            {t("cancel")}
          </button>
          <button type="submit" className="btn btn-mint">
            {t("save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Stock() {
  const { t, lang, stock, adjustStock } = useStore();
  const [restockItem, setRestockItem] = useState<StockItem | null>(null);

  const low = stock.filter((s) => s.qty <= s.threshold).length;
  const value = stock.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <div>
      <PageHeader title={t("stockTitle")} sub={t("stockSub")} />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="clay p-5">
          <div className="text-sm font-semibold text-[#8a8176]">{t("totalItems")}</div>
          <div className="mt-2 text-3xl font-extrabold">{stock.length}</div>
        </div>
        <div className={low > 0 ? "clay p-5 !bg-[#fde4de]" : "clay-mint p-5"}>
          <div className={`text-sm font-semibold ${low > 0 ? "text-[#c2452d]" : "text-white/90"}`}>{t("lowItems")}</div>
          <div className={`mt-2 text-3xl font-extrabold ${low > 0 ? "text-[#c2452d]" : ""}`}>{low}</div>
        </div>
        <div className="clay p-5">
          <div className="text-sm font-semibold text-[#8a8176]">{t("stockValue")}</div>
          <div className="mt-2 text-3xl font-extrabold" dir="ltr">
            {formatDZD(value)}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {CATS.map((cat) => {
          const items = stock.filter((s) => s.category === cat.key);
          if (items.length === 0) return null;
          return (
            <div key={cat.key} className="clay p-6">
              <h3 className="mb-4 text-lg font-extrabold">{t(cat.label)}</h3>
              <ul className="divide-y divide-black/5">
                {items.map((item) => {
                  const out = item.qty === 0;
                  const isLow = item.qty <= item.threshold;
                  const pct = Math.min(100, Math.round((item.qty / Math.max(1, item.threshold * 3)) * 100));
                  return (
                    <li key={item.id} className="flex flex-wrap items-center gap-4 py-4">
                      <div className="min-w-[180px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{lang === "ar" ? item.ar : item.fr}</span>
                          {out ? (
                            <Badge tone="coral">
                              <AlertTriangle size={11} /> {t("stOut")}
                            </Badge>
                          ) : isLow ? (
                            <Badge tone="amber">
                              <AlertTriangle size={11} /> {t("stLow")}
                            </Badge>
                          ) : (
                            <Badge tone="mint">{t("stOk")}</Badge>
                          )}
                        </div>
                        <div className="mt-2 h-2 max-w-xs overflow-hidden rounded-full bg-[#ece7df]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              out ? "bg-[#e5654b]" : isLow ? "bg-[#f0b429]" : "bg-gradient-to-r from-[#34d399] to-[#2dd4bf]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[11px] text-[#9a9083]">
                          {t("thresholdLabel")} : {item.threshold}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="grid h-9 w-9 place-items-center rounded-full bg-[#f3efe8] hover:bg-[#ece7df]"
                          onClick={() => adjustStock(item.id, -1)}
                          aria-label="-1"
                        >
                          <Minus size={15} />
                        </button>
                        <div className="min-w-20 text-center">
                          <div className={`text-xl font-extrabold ${isLow ? "text-[#c2452d]" : ""}`}>{item.qty}</div>
                          <div className="text-[10px] font-semibold text-[#9a9083]">{t(`unit_${item.unit}` as TKey)}</div>
                        </div>
                        <button
                          type="button"
                          className="grid h-9 w-9 place-items-center rounded-full bg-[#f3efe8] hover:bg-[#ece7df]"
                          onClick={() => adjustStock(item.id, 1)}
                          aria-label="+1"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <button type="button" className="btn btn-dark btn-sm" onClick={() => setRestockItem(item)}>
                        <PackagePlus size={14} /> {t("restock")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        <div className="clay p-6">
          <h3 className="text-lg font-extrabold">{t("autoDeductTitle")}</h3>
          <p className="mb-4 text-xs text-[#9a9083]">{t("autoDeductSub")}</p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {PROCEDURES.map((p) => (
              <div key={p} className="rounded-2xl bg-[#f8f5f0] p-4">
                <div className="mb-2 font-extrabold">{t(procedureKey(p))}</div>
                <div className="flex flex-wrap gap-1.5">
                  {consumptionFor(p, null).map((c) => {
                    const item = stock.find((s) => s.id === c.id);
                    if (!item) return null;
                    return (
                      <span key={c.id} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#4a443c]">
                        −{c.qty} {lang === "ar" ? item.ar : item.fr}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {restockItem ? <RestockModal item={restockItem} onClose={() => setRestockItem(null)} /> : null}
    </div>
  );
}
