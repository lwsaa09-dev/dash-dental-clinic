"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, BellRing, Boxes, Users, Wallet } from "lucide-react";
import { useStore } from "../lib/store";
import type { Tab } from "../lib/types";
import {
  addDays,
  finStatus,
  formatDate,
  formatDZD,
  formatNumber,
  paidOf,
  remainingOf,
  todayStr,
  toISO,
} from "../lib/utils";
import { Badge, procedureKey } from "./ui";

type Period = "day" | "week" | "month";

interface Bucket {
  label: string;
  from: string;
  to: string;
}

function buildBuckets(period: Period, lang: "fr" | "ar"): Bucket[] {
  const locale = lang === "ar" ? "ar-DZ-u-nu-latn" : "fr-FR";
  const today = todayStr();
  const out: Bucket[] = [];
  for (let i = 6; i >= 0; i--) {
    if (period === "day") {
      const d = addDays(today, -i);
      const [y, m, dd] = d.split("-").map(Number);
      out.push({
        label: new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(y, m - 1, dd)),
        from: d,
        to: d,
      });
    } else if (period === "week") {
      const to = addDays(today, -7 * i);
      const from = addDays(to, -6);
      const [y, m, dd] = to.split("-").map(Number);
      out.push({
        label: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(y, m - 1, dd)),
        from,
        to,
      });
    } else {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const last = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      out.push({
        label: new Intl.DateTimeFormat(locale, { month: "short" }).format(first),
        from: toISO(first),
        to: toISO(last),
      });
    }
  }
  return out;
}

function Kpi({
  icon,
  label,
  value,
  sub,
  onClick,
  highlight = false,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub: string;
  onClick?: () => void;
  highlight?: boolean;
}) {
  return (
    <div
      onClick={onClick}
      className={`${highlight ? "clay-mint" : "clay"} flex flex-col justify-between p-5 ${
        onClick ? "cursor-pointer transition-transform hover:-translate-y-0.5" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`text-sm font-semibold ${highlight ? "text-white/90" : "text-[#8a8176]"}`}>{label}</span>
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
            highlight ? "bg-white/25 text-white" : "bg-[#f3efe8] text-ink"
          }`}
        >
          {icon}
        </span>
      </div>
      <div className="mt-5">
        <div className="text-[1.7rem] font-extrabold leading-none tracking-tight">{value}</div>
        <div
          className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
            highlight ? "bg-white/25 text-white" : "bg-[#f3efe8] text-[#6f675d]"
          }`}
        >
          {sub}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({
  onNewPatient,
  onGoTab,
}: {
  onNewPatient: () => void;
  onGoTab: (t: Tab) => void;
}) {
  const { t, lang, patients, stock, messages } = useStore();
  const [period, setPeriod] = useState<Period>("month");
  const [hover, setHover] = useState<number | null>(null);

  const today = todayStr();

  const stats = useMemo(() => {
    const from = period === "day" ? today : period === "week" ? addDays(today, -6) : addDays(today, -29);
    const allPayments = patients.flatMap((p) => p.payments);
    const revenue = allPayments.filter((x) => x.date >= from && x.date <= today).reduce((s, x) => s + x.amount, 0);
    const totalBilled = patients.reduce((s, p) => s + p.totalCost, 0);
    const totalPaid = patients.reduce((s, p) => s + paidOf(p), 0);
    const due = patients.reduce((s, p) => s + remainingOf(p), 0);
    const rate = totalBilled > 0 ? Math.min(100, Math.round((Math.min(totalPaid, totalBilled) / totalBilled) * 100)) : 0;
    return { revenue, totalBilled, totalPaid, due, rate };
  }, [patients, period, today]);

  const lowStock = stock.filter((s) => s.qty <= s.threshold).length;
  const pendingMsgs = messages.filter((m) => m.status !== "sent").length;

  const buckets = useMemo(() => buildBuckets(period, lang), [period, lang]);
  const chart = useMemo(() => {
    const payments = patients.flatMap((p) => p.payments);
    const sessions = patients.flatMap((p) => p.sessions);
    const rows = buckets.map((b) => {
      const collected = payments.filter((x) => x.date >= b.from && x.date <= b.to).reduce((s, x) => s + x.amount, 0);
      const material = sessions.filter((x) => x.date >= b.from && x.date <= b.to).reduce((s, x) => s + x.materialCost, 0);
      return { label: b.label, collected, profit: collected - material };
    });
    const max = Math.max(1, ...rows.map((r) => Math.max(r.collected, r.profit)));
    const peak = rows.reduce((best, r, i) => (r.collected > rows[best].collected ? i : best), rows.length - 1);
    return { rows, max, peak };
  }, [buckets, patients]);

  const activities = useMemo(() => {
    const items = patients.flatMap((p) => {
      const st = finStatus(p);
      const sessionStatus: "done" | "partial" | "pending" =
        st === "paid" ? "done" : st === "partial" ? "partial" : "pending";
      const s = p.sessions.map((x) => ({
        id: x.id,
        patient: p.name,
        label: t(procedureKey(x.procedure)),
        amount: x.cost,
        income: false,
        status: sessionStatus,
        date: x.date,
        time: x.time,
      }));
      const pay = p.payments.map((x) => ({
        id: x.id,
        patient: p.name,
        label: t("paymentReceived"),
        amount: x.amount,
        income: true,
        status: "done" as const,
        date: x.date,
        time: x.time,
      }));
      return [...s, ...pay];
    });
    return items.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 8);
  }, [patients, t]);

  const periodLabel = period === "day" ? t("periodDayLabel") : period === "week" ? t("periodWeekLabel") : t("periodMonthLabel");
  const dateText = formatDate(today, lang, { weekday: "long", day: "numeric", month: "long" });
  const active = hover ?? chart.peak;

  return (
    <div className="space-y-5">
      {/* Greeting + period filter */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">{t("greeting")}</h1>
          <p className="mt-1 text-sm capitalize text-[#8a8176]">
            {t("dashSub")} · {dateText}
          </p>
        </div>
        <div className="clay inline-flex rounded-full !p-1">
          {(["day", "week", "month"] as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${
                period === p ? "bg-ink text-white shadow" : "text-[#6f675d] hover:text-ink"
              }`}
            >
              {p === "day" ? t("periodDay") : p === "week" ? t("periodWeek") : t("periodMonth")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_1fr_1.25fr]">
        {/* Balance hero */}
        <div className="clay flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#8a8176]">
              <Wallet size={16} /> {t("balanceDue")}
            </div>
            <div className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl">
              {formatNumber(stats.due)} <span className="text-xl font-bold text-[#b0a79b]">DZD</span>
            </div>
            <div className="mt-3">
              <Badge tone={stats.due > 0 ? "amber" : "mint"}>
                {patients.length} {t("patientsRegistered")}
              </Badge>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#6f675d]">
              <span>{t("collectionRate")}</span>
              <span>{stats.rate}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#ece7df]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#34d399] to-[#2dd4bf] transition-all duration-700"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-[#9a9083]">
              <span>
                {t("collected")} {formatDZD(stats.totalPaid)}
              </span>
              <span>
                {t("billed")} {formatDZD(stats.totalBilled)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={onNewPatient} className="btn btn-dark flex-1">
              {t("newPatientBtn")}
            </button>
            <button type="button" onClick={() => onGoTab("whatsapp")} className="btn btn-light flex-1">
              {t("seeReminders")}
            </button>
          </div>
        </div>

        {/* KPI grid */}
        <div className="grid grid-cols-2 gap-5">
          <Kpi
            highlight
            icon={<ArrowUpRight size={18} />}
            label={t("kpiRevenue")}
            value={
              <>
                {formatNumber(stats.revenue)} <span className="text-sm font-bold opacity-80">DZD</span>
              </>
            }
            sub={periodLabel}
          />
          <Kpi
            icon={<Users size={17} />}
            label={t("kpiPatients")}
            value={patients.length}
            sub={t("patientsRegistered")}
            onClick={() => onGoTab("patients")}
          />
          <Kpi
            icon={<BellRing size={17} />}
            label={t("kpiReminders")}
            value={pendingMsgs}
            sub={t("toSend")}
            onClick={() => onGoTab("whatsapp")}
          />
          <Kpi
            icon={<Boxes size={17} />}
            label={t("kpiStock")}
            value={<span className={lowStock > 0 ? "text-[#c2452d]" : ""}>{lowStock}</span>}
            sub={lowStock > 0 ? t("lowStockItems") : t("allStockOk")}
            onClick={() => onGoTab("stock")}
          />
        </div>

        {/* Chart */}
        <div className="clay p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold">{t("chartTitle")}</h3>
              <p className="text-xs text-[#9a9083]">{t("chartSub")}</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold text-[#6f675d]">
              <span className="flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-[#2dd4bf]" /> {t("legendCollected")}
              </span>
              <span className="flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-full bg-ink" /> {t("legendProfit")}
              </span>
            </div>
          </div>

          <div dir="ltr" className="mt-4 flex h-52 items-end justify-between gap-1.5 sm:gap-3">
            {chart.rows.map((r, i) => {
              const isActive = active === i;
              const h1 = r.collected > 0 ? Math.max(6, (r.collected / chart.max) * 100) : 3;
              const h2 = r.profit > 0 ? Math.max(6, (r.profit / chart.max) * 100) : 3;
              return (
                <div
                  key={i}
                  className={`relative flex h-full flex-1 flex-col items-center justify-end rounded-2xl pb-1 transition-colors ${
                    isActive ? "bg-[#f3efe8]" : ""
                  }`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => setHover(i)}
                >
                  {isActive && r.collected > 0 ? (
                    <div className="absolute -top-3 z-10 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold text-white shadow-lg">
                      +{formatNumber(r.collected)}
                    </div>
                  ) : null}
                  <div className="flex h-[88%] items-end gap-1">
                    <div
                      className="bar-grow w-2.5 rounded-full bg-gradient-to-t from-[#2dd4bf] to-[#6ee7b7] sm:w-3.5"
                      style={{ height: `${h1}%`, opacity: r.collected > 0 ? 1 : 0.35 }}
                    />
                    <div
                      className="bar-grow w-2.5 rounded-full bg-ink sm:w-3.5"
                      style={{ height: `${h2}%`, opacity: r.profit > 0 ? 1 : 0.2 }}
                    />
                  </div>
                  <span className={`mt-1.5 text-[10px] font-semibold ${isActive ? "text-ink" : "text-[#9a9083]"}`}>
                    {r.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div className="clay p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold">{t("activityTitle")}</h3>
        </div>
        {activities.length === 0 ? (
          <p className="rounded-2xl bg-[#f8f5f0] px-4 py-10 text-center text-sm text-[#8a8176]">{t("noActivity")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="text-start text-[11px] font-bold uppercase tracking-wider text-[#a39b8f]">
                  <th className="pb-3 text-start font-bold">{t("colPatient")}</th>
                  <th className="pb-3 text-start font-bold">{t("colActivity")}</th>
                  <th className="pb-3 text-start font-bold">{t("colAmount")}</th>
                  <th className="pb-3 text-start font-bold">{t("colStatus")}</th>
                  <th className="pb-3 text-start font-bold">{t("colDate")}</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((a) => (
                  <tr key={a.id} className="border-t border-black/5">
                    <td className="py-3.5 font-bold">{a.patient}</td>
                    <td className="py-3.5 text-[#4a443c]">{a.label}</td>
                    <td className={`py-3.5 font-extrabold ${a.income ? "text-[#0f9d8a]" : ""}`}>
                      <span dir="ltr">
                        {a.income ? "+" : ""}
                        {formatDZD(a.amount)}
                      </span>
                    </td>
                    <td className="py-3.5">
                      {a.status === "done" ? (
                        <Badge tone="mint">{t("statusDone")}</Badge>
                      ) : a.status === "partial" ? (
                        <Badge tone="amber">{t("statusPartial")}</Badge>
                      ) : (
                        <Badge tone="coral">{t("statusPending")}</Badge>
                      )}
                    </td>
                    <td className="py-3.5 text-[#8a8176]">
                      {formatDate(a.date, lang, { day: "numeric", month: "short" })} · {a.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
