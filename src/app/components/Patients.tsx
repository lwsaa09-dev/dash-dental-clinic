"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Phone, Plus, Search, UserPlus } from "lucide-react";
import { useStore } from "../lib/store";
import { BLOOD_GROUPS } from "../lib/data";
import { finStatus, formatDZD, formatPhone, isValidDzMobile, matchesQuery, normalizePhone, remainingOf } from "../lib/utils";
import { Badge, ErrorBanner, Field, FinBadge, Modal, PageHeader } from "./ui";
import PatientFile from "./PatientFile";

function PatientModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { t, addPatient, patients } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [blood, setBlood] = useState("");
  const [history, setHistory] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError(t("nameRequired"));
    if (!isValidDzMobile(phone)) return setError(t("phoneInvalid"));
    const normalized = normalizePhone(phone);
    if (patients.some((p) => normalizePhone(p.phone) === normalized)) return setError(t("phoneExists"));
    const ageNum = age.trim() ? Math.max(0, Math.min(120, Number(age))) : null;
    const id = addPatient({
      name,
      phone: normalized,
      age: ageNum !== null && Number.isFinite(ageNum) ? ageNum : null,
      blood,
      history,
    });
    onCreated(id);
    onClose();
  };

  return (
    <Modal title={t("newPatientTitle")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorBanner>{error}</ErrorBanner> : null}
        <Field label={t("fName")}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <Field label={t("fPhone")} hint={t("fPhoneHint")}>
            <input
              className="input"
              inputMode="tel"
              dir="ltr"
              placeholder="05XX XX XX XX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field label={t("fAge")}>
            <input
              className="input"
              type="number"
              min={0}
              max={120}
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </Field>
        </div>
        <Field label={t("fBlood")}>
          <div className="flex flex-wrap gap-2">
            {BLOOD_GROUPS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBlood(blood === b ? "" : b)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${
                  blood === b ? "bg-ink text-white" : "bg-white text-[#6f675d] hover:bg-[#ece7df]"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </Field>
        <Field label={t("fHistory")}>
          <textarea
            className="input min-h-24 resize-y"
            placeholder={t("fHistoryPh")}
            value={history}
            onChange={(e) => setHistory(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-light">
            {t("cancel")}
          </button>
          <button type="submit" className="btn btn-dark">
            {t("save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function EmptyIllustration() {
  return (
    <svg viewBox="0 0 160 130" className="mx-auto h-36 w-44" fill="none">
      <ellipse cx="80" cy="116" rx="52" ry="8" fill="#e8e2d9" />
      <rect x="30" y="18" width="100" height="86" rx="20" fill="#fff" stroke="#e4ddd2" strokeWidth="2" />
      <rect x="44" y="34" width="44" height="8" rx="4" fill="#d9f7f0" />
      <rect x="44" y="50" width="72" height="6" rx="3" fill="#ece7df" />
      <rect x="44" y="62" width="58" height="6" rx="3" fill="#ece7df" />
      <circle cx="116" cy="38" r="8" fill="#2dd4bf" />
      <path
        d="M70 92c-5 0-8 3-8 8 0 3 1 5 2 8 1 2 1 5 3 5s2-4 3-5 2-1 3 0 1 5 3 5 2-3 3-5c1-3 2-5 2-8 0-5-3-8-8-8-2 0-3 1-3 1s-1-1-3-1z"
        transform="translate(14 -34) scale(.9)"
        fill="#fff"
        stroke="#2dd4bf"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="128" cy="98" r="14" fill="#1e1e1e" />
      <path d="M128 91v14M121 98h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Patients({
  query,
  setQuery,
  selectedId,
  setSelectedId,
  newPatientSignal,
}: {
  query: string;
  setQuery: (q: string) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  newPatientSignal: number;
}) {
  const { t, patients } = useStore();
  // Open the registration modal right away when requested from the dashboard.
  const [modalOpen, setModalOpen] = useState(newPatientSignal > 0);

  const filtered = useMemo(() => patients.filter((p) => matchesQuery(p, query)), [patients, query]);
  const selected = selectedId ? patients.find((p) => p.id === selectedId) ?? null : null;

  if (selected) {
    return <PatientFile patient={selected} onBack={() => setSelectedId(null)} />;
  }

  return (
    <div>
      <PageHeader
        title={t("patientsTitle")}
        sub={t("patientsSub")}
        actions={
          patients.length > 0 ? (
            <button type="button" className="btn btn-dark" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> {t("newPatient").replace("+ ", "")}
            </button>
          ) : null
        }
      />

      {patients.length > 0 ? (
        <div className="relative mb-5">
          <Search size={20} className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-[#14b8a6]" />
          <input
            className="input !rounded-full !py-4 !ps-14 text-base shadow-[0_10px_30px_-10px_rgba(0,0,0,0.08)]"
            placeholder={t("searchPatient")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      ) : null}

      {patients.length === 0 ? (
        <div className="clay px-6 py-14 text-center">
          <EmptyIllustration />
          <h2 className="mt-4 text-xl font-extrabold">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#8a8176]">{t("emptyText")}</p>
          <button type="button" className="btn btn-dark mt-6 !px-7 !py-3" onClick={() => setModalOpen(true)}>
            <UserPlus size={17} /> {t("newPatient")}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="clay px-6 py-14 text-center text-sm text-[#8a8176]">{t("noResult")}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className="clay p-5 text-start transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#d9f7f0] text-lg font-extrabold text-[#0d7a6b]">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-extrabold">{p.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#8a8176]" dir="ltr">
                      <Phone size={12} /> {formatPhone(p.phone)}
                    </div>
                  </div>
                </div>
                <FinBadge status={finStatus(p)} />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {p.age !== null ? (
                    <Badge>
                      {p.age} {t("years")}
                    </Badge>
                  ) : null}
                  {p.blood ? <Badge tone="coral">{p.blood}</Badge> : null}
                </div>
                <span className="font-extrabold text-ink" dir="ltr">
                  {remainingOf(p) > 0 ? formatDZD(remainingOf(p)) : "—"}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {modalOpen ? (
        <PatientModal onClose={() => setModalOpen(false)} onCreated={(id) => setSelectedId(id)} />
      ) : null}
    </div>
  );
}
