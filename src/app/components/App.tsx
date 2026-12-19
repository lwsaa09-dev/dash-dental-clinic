"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Boxes, LayoutDashboard, LogOut, MessageCircle, Search, Users } from "lucide-react";
import { useStore } from "../lib/store";
import type { Tab } from "../lib/types";
import type { TKey } from "../lib/i18n";
import { matchesQuery, normalizePhone } from "../lib/utils";
import { LangToggle, Logo } from "./ui";
import LoginScreen from "./LoginScreen";
import Dashboard from "./Dashboard";
import Patients from "./Patients";
import Stock from "./Stock";
import WhatsApp from "./WhatsApp";

const NAV: { tab: Tab; label: TKey; icon: ReactNode }[] = [
  { tab: "dashboard", label: "navDashboard", icon: <LayoutDashboard size={19} /> },
  { tab: "patients", label: "navPatients", icon: <Users size={19} /> },
  { tab: "stock", label: "navStock", icon: <Boxes size={19} /> },
  { tab: "whatsapp", label: "navWhatsApp", icon: <MessageCircle size={19} /> },
];

export default function App() {
  const { ready, authed, t, dir, logout, patients, stock, messages } = useStore();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [query, setQueryState] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newPatientSignal, setNewPatientSignal] = useState(0);

  const lowCount = useMemo(() => stock.filter((s) => s.qty <= s.threshold).length, [stock]);
  const pendingCount = useMemo(() => messages.filter((m) => m.status !== "sent").length, [messages]);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#2dd4bf]/30 border-t-[#2dd4bf]" />
      </div>
    );
  }

  if (!authed) return <LoginScreen />;

  const badgeFor = (tabKey: Tab): number => (tabKey === "stock" ? lowCount : tabKey === "whatsapp" ? pendingCount : 0);

  const goTab = (next: Tab) => {
    setTab(next);
    setNewPatientSignal(0);
    if (next === "patients") setSelectedId(null);
  };

  // Search: instantly pulls up the patient's file when a full phone number matches.
  const setQuery = (q: string) => {
    setQueryState(q);
    if (q.trim()) setTab("patients");
    const digits = normalizePhone(q);
    if (/^[\d\s+().-]+$/.test(q) && digits.length === 10) {
      const found = patients.filter((p) => matchesQuery(p, q));
      if (found.length === 1) setSelectedId(found[0].id);
    } else {
      setSelectedId(null);
    }
  };

  const openNewPatient = () => {
    setTab("patients");
    setSelectedId(null);
    setNewPatientSignal((n) => n + 1);
  };

  return (
    <div dir={dir} className="flex min-h-screen gap-4 p-3 md:p-4">
      {/* Floating sidebar */}
      <aside className="clay sticky top-4 hidden h-[calc(100vh-2rem)] w-72 shrink-0 flex-col p-5 lg:flex">
        <Logo />
        <nav className="mt-8 flex flex-1 flex-col gap-1.5">
          {NAV.map((n) => {
            const active = tab === n.tab;
            const badge = badgeFor(n.tab);
            return (
              <button
                key={n.tab}
                type="button"
                onClick={() => goTab(n.tab)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-start text-sm font-bold transition-all ${
                  active
                    ? "bg-ink text-white shadow-[0_14px_24px_-14px_rgba(0,0,0,0.6)]"
                    : "text-[#6f675d] hover:bg-[#f3efe8] hover:text-ink"
                }`}
              >
                <span className={active ? "text-[#2dd4bf]" : ""}>{n.icon}</span>
                <span className="flex-1">{t(n.label)}</span>
                {badge > 0 ? (
                  <span
                    className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[11px] font-extrabold ${
                      n.tab === "stock" ? "bg-[#fde4de] text-[#c2452d]" : "bg-[#2dd4bf] text-[#0b3b34]"
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="clay-inset p-3">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-[#2dd4bf] text-lg">🦷</div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-extrabold">{t("doctor")}</div>
              <div className="truncate text-[11px] text-[#8a8176]">{t("clinicRole")}</div>
            </div>
          </div>
          <button type="button" onClick={logout} className="btn btn-dark mt-3 w-full">
            <LogOut size={16} className="rtl:rotate-180" />
            {t("logout")}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 lg:pb-4">
        {/* Top bar */}
        <header className="clay mb-5 flex flex-wrap items-center gap-3 px-4 py-3 md:px-5">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="relative order-last w-full min-w-0 flex-1 md:order-none md:w-auto">
            <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-[#9a9083]" />
            <input
              className="input !rounded-full !bg-[#f3efe8] !ps-11"
              placeholder={t("searchGlobal")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="ms-auto flex items-center gap-2">
            <LangToggle />
            <button type="button" onClick={logout} className="btn btn-dark btn-sm hidden sm:inline-flex lg:hidden">
              <LogOut size={14} className="rtl:rotate-180" />
              {t("logout")}
            </button>
            <button
              type="button"
              onClick={logout}
              className="btn btn-light btn-sm hidden lg:inline-flex"
              title={t("logout")}
            >
              <LogOut size={14} className="rtl:rotate-180" />
              {t("logout")}
            </button>
            <button
              type="button"
              onClick={logout}
              className="btn btn-dark btn-sm !px-3 sm:hidden"
              aria-label={t("logout")}
            >
              <LogOut size={15} className="rtl:rotate-180" />
            </button>
          </div>
        </header>

        <main key={tab}>
          {tab === "dashboard" && <Dashboard onNewPatient={openNewPatient} onGoTab={goTab} />}
          {tab === "patients" && (
            <Patients
              query={query}
              setQuery={setQuery}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              newPatientSignal={newPatientSignal}
            />
          )}
          {tab === "stock" && <Stock />}
          {tab === "whatsapp" && <WhatsApp />}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="clay fixed inset-x-3 bottom-3 z-40 flex items-center justify-around p-2 lg:hidden">
        {NAV.map((n) => {
          const active = tab === n.tab;
          const badge = badgeFor(n.tab);
          return (
            <button
              key={n.tab}
              type="button"
              onClick={() => goTab(n.tab)}
              aria-label={t(n.label)}
              className={`relative grid h-12 w-14 place-items-center rounded-2xl ${
                active ? "bg-ink text-[#2dd4bf]" : "text-[#6f675d]"
              }`}
            >
              {n.icon}
              {badge > 0 ? (
                <span className="absolute -top-1 end-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#2dd4bf] px-1 text-[10px] font-extrabold text-[#0b3b34]">
                  {badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
