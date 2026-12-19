"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Droplets,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { useStore } from "../lib/store";
import { PROCEDURES, consumptionFor } from "../lib/data";
import type { Patient, ProcedureKey, Shade } from "../lib/types";
import {
  finStatus,
  formatDate,
  formatDZD,
  formatNumber,
  formatPhone,
  nowTime,
  paidOf,
  remainingOf,
  todayStr,
} from "../lib/utils";
import { Badge, ErrorBanner, Field, FinBadge, Modal, procedureKey } from "./ui";
import ToothGrid from "./ToothGrid";
import { Dispatcher } from "./WhatsApp";

/* ---------------- Payment modal ---------------- */
function PaymentModal({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { t, addPayment } = useStore();
  const remaining = remainingOf(patient);
  const [amount, setAmount] = useState(remaining > 0 ? String(remaining) : "");
  const [note, setNote] = useState("");
  const [error, setError] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return setError(true);
    addPayment(patient.id, n, note);
    onClose();
  };

  return (
    <Modal title={t("addPayment")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorBanner>{t("amountInvalid")}</ErrorBanner> : null}
        <div className="clay-inset flex items-center justify-between px-4 py-3 text-sm">
          <span className="font-semibold text-[#6f675d]">{t("remaining")}</span>
          <span className="font-extrabold">{formatDZD(remaining)}</span>
        </div>
        <Field label={t("payAmount")}>
          <input
            className="input"
            type="number"
            min={1}
            inputMode="numeric"
            dir="ltr"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(false);
            }}
            autoFocus
          />
        </Field>
        {remaining > 0 ? (
          <button type="button" className="btn btn-light btn-sm" onClick={() => setAmount(String(remaining))}>
            {t("payAll")}
          </button>
        ) : null}
        <Field label={t("payNote")}>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn btn-light">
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

/* ---------------- Session modal ---------------- */
function SessionModal({ patient, onClose }: { patient: Patient; onClose: () => void }) {
  const { t, lang, stock, addSession } = useStore();
  const [date, setDate] = useState(todayStr());
  const [time, setTime] = useState(nowTime());
  const [procedure, setProcedure] = useState<ProcedureKey>("detartrage");
  const [teeth, setTeeth] = useState<number[]>([]);
  const [shade, setShade] = useState<Shade>("A2");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [apptDate, setApptDate] = useState("");
  const [apptTime, setApptTime] = useState("09:00");

  const cons = consumptionFor(procedure, procedure === "composite" ? shade : null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const costNum = Math.max(0, Number(cost) || 0);
    addSession(patient.id, {
      date,
      time,
      procedure,
      teeth,
      shade: procedure === "composite" ? shade : null,
      notes,
      cost: costNum,
      nextAppointment: apptDate ? { date: apptDate, time: apptTime } : null,
    });
    onClose();
  };

  return (
    <Modal title={t("newSessionTitle")} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("sDate")}>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label={t("sTime")}>
            <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} required />
          </Field>
        </div>

        <Field label={t("sProcedure")}>
          <div className="flex flex-wrap gap-2">
            {PROCEDURES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProcedure(p)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  procedure === p ? "bg-ink text-white" : "bg-white text-[#6f675d] hover:bg-[#ece7df]"
                }`}
              >
                {t(procedureKey(p))}
              </button>
            ))}
          </div>
        </Field>

        {procedure === "composite" ? (
          <Field label={t("sShade")}>
            <div className="flex gap-2">
              {(["A1", "A2", "A3"] as Shade[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setShade(s)}
                  className={`rounded-full px-5 py-2 text-sm font-bold ${
                    shade === s ? "bg-[#2dd4bf] text-[#0b3b34]" : "bg-white text-[#6f675d] hover:bg-[#ece7df]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>
        ) : null}

        <Field label={`${t("sTeeth")} (${teeth.length} ${t("marked")})`}>
          <ToothGrid
            compact
            marked={teeth}
            onToggle={(n) => setTeeth((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]))}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("sCost")}>
            <input
              className="input"
              type="number"
              min={0}
              inputMode="numeric"
              dir="ltr"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="0"
            />
          </Field>
          <Field label={t("sNotes")}>
            <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        <div className="clay-inset p-4">
          <div className="label !mb-2">{t("sDeduction")}</div>
          <div className="flex flex-wrap gap-2">
            {cons.map((c) => {
              const item = stock.find((s) => s.id === c.id);
              if (!item) return null;
              const short = item.qty < c.qty;
              return (
                <span
                  key={c.id}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    short ? "bg-[#fde4de] text-[#c2452d]" : "bg-white text-[#4a443c]"
                  }`}
                >
                  −{c.qty} {lang === "ar" ? item.ar : item.fr}
                </span>
              );
            })}
          </div>
        </div>

        <div className="clay-inset p-4">
          <div className="label !mb-1">{t("nextAppt")}</div>
          <p className="mb-3 text-xs text-[#9a9083]">{t("apptHint")}</p>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="date"
              className="input"
              value={apptDate}
              min={todayStr()}
              onChange={(e) => setApptDate(e.target.value)}
            />
            <input type="time" className="input" value={apptTime} onChange={(e) => setApptTime(e.target.value)} />
          </div>
        </div>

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

/* ---------------- Patient file ---------------- */
export default function PatientFile({ patient, onBack }: { patient: Patient; onBack: () => void }) {
  const { t, lang, toggleTooth, setTotalCost, deletePatient, setAppointment } = useStore();
  const [payOpen, setPayOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [waOpen, setWaOpen] = useState(false);
  const [editTotal, setEditTotal] = useState(false);
  const [totalInput, setTotalInput] = useState("");
  const [apptDate, setApptDate] = useState(patient.nextAppointment?.date ?? "");
  const [apptTime, setApptTime] = useState(patient.nextAppointment?.time ?? "09:00");
  const [apptSaved, setApptSaved] = useState(false);

  const paid = paidOf(patient);
  const remaining = remainingOf(patient);
  const status = finStatus(patient);

  const onDelete = () => {
    if (typeof window !== "undefined" && window.confirm(t("confirmDelete"))) {
      deletePatient(patient.id);
      onBack();
    }
  };

  const saveTotal = () => {
    const n = Number(totalInput);
    if (Number.isFinite(n) && n >= 0) setTotalCost(patient.id, n);
    setEditTotal(false);
  };

  const saveAppt = () => {
    if (!apptDate) return;
    setAppointment(patient.id, apptDate, apptTime);
    setApptSaved(true);
    setTimeout(() => setApptSaved(false), 2000);
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="btn btn-light btn-sm">
        <ArrowLeft size={15} className="rtl:rotate-180" /> {t("back")}
      </button>

      {/* Header card */}
      <div className="clay flex flex-wrap items-center justify-between gap-5 p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#d9f7f0] text-2xl font-extrabold text-[#0d7a6b]">
            {patient.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-extrabold md:text-3xl">{patient.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge>
                <Phone size={11} /> <span dir="ltr">{formatPhone(patient.phone)}</span>
              </Badge>
              {patient.age !== null ? (
                <Badge>
                  {patient.age} {t("years")}
                </Badge>
              ) : null}
              {patient.blood ? (
                <Badge tone="coral">
                  <Droplets size={11} /> {patient.blood}
                </Badge>
              ) : null}
              <FinBadge status={status} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setWaOpen(true)} className="btn btn-mint">
            <MessageCircle size={16} /> {t("whatsappBtn")}
          </button>
          <button type="button" onClick={onDelete} className="btn btn-light text-[#c2452d]">
            <Trash2 size={16} /> <span className="hidden sm:inline">{t("deletePatient")}</span>
          </button>
        </div>
        <div className="w-full rounded-2xl bg-[#f8f5f0] px-4 py-3 text-sm">
          <span className="font-bold text-[#6f675d]">{t("medicalHistory")} : </span>
          <span className="text-[#4a443c]">{patient.history || t("none")}</span>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <div className="space-y-5">
          {/* Ledger */}
          <div className="clay p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-extrabold">
                <Wallet size={18} /> {t("ledger")}
              </h3>
              <FinBadge status={status} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="clay-inset p-4">
                <div className="text-[11px] font-bold uppercase text-[#9a9083]">{t("totalCost")}</div>
                {editTotal ? (
                  <div className="mt-2 flex gap-1">
                    <input
                      className="input !px-3 !py-1.5"
                      type="number"
                      min={0}
                      dir="ltr"
                      value={totalInput}
                      onChange={(e) => setTotalInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveTotal()}
                      autoFocus
                    />
                    <button type="button" onClick={saveTotal} className="btn btn-dark btn-sm !px-3">
                      OK
                    </button>
                  </div>
                ) : (
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xl font-extrabold" dir="ltr">
                      {formatNumber(patient.totalCost)}
                    </span>
                    <button
                      type="button"
                      title={t("editTotal")}
                      aria-label={t("editTotal")}
                      onClick={() => {
                        setTotalInput(String(patient.totalCost));
                        setEditTotal(true);
                      }}
                      className="rounded-full p-1.5 text-[#8a8176] hover:bg-white hover:text-ink"
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                )}
              </div>
              <div className="rounded-2xl bg-[#d9f7f0] p-4">
                <div className="text-[11px] font-bold uppercase text-[#0d7a6b]">{t("paidAmount")}</div>
                <div className="mt-1 text-xl font-extrabold text-[#0d7a6b]" dir="ltr">
                  {formatNumber(paid)}
                </div>
              </div>
              <div className={`rounded-2xl p-4 ${remaining > 0 ? "bg-[#fde4de]" : "bg-[#ece7df]"}`}>
                <div className={`text-[11px] font-bold uppercase ${remaining > 0 ? "text-[#c2452d]" : "text-[#8a8176]"}`}>
                  {t("remaining")}
                </div>
                <div className={`mt-1 text-xl font-extrabold ${remaining > 0 ? "text-[#c2452d]" : "text-[#6f675d]"}`} dir="ltr">
                  {formatNumber(remaining)}
                </div>
              </div>
            </div>
            <p className="mt-2 text-end text-[11px] font-semibold text-[#9a9083]">DZD</p>
            <button type="button" onClick={() => setPayOpen(true)} className="btn btn-dark mt-2 w-full">
              <Plus size={16} /> {t("addPayment")}
            </button>

            <div className="mt-5">
              <div className="label">{t("payHistory")}</div>
              {patient.payments.length === 0 ? (
                <p className="text-sm text-[#9a9083]">{t("noPayments")}</p>
              ) : (
                <ul className="divide-y divide-black/5">
                  {patient.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <div className="font-bold text-[#0f9d8a]" dir="ltr">
                          +{formatDZD(p.amount)}
                        </div>
                        {p.note ? <div className="text-xs text-[#9a9083]">{p.note}</div> : null}
                      </div>
                      <div className="text-xs text-[#8a8176]">
                        {formatDate(p.date, lang, { day: "numeric", month: "short", year: "numeric" })} · {p.time}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Teeth */}
          <div className="clay p-6">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{t("teethTitle")}</h3>
              <Badge tone="mint">
                {patient.teeth.length} {t("treatedTeeth")}
              </Badge>
            </div>
            <p className="mb-4 text-xs text-[#9a9083]">{t("teethHint")}</p>
            <ToothGrid marked={patient.teeth} onToggle={(n) => toggleTooth(patient.id, n)} />
          </div>
        </div>

        <div className="space-y-5">
          {/* Next appointment */}
          <div className="clay p-6">
            <h3 className="mb-1 flex items-center gap-2 text-lg font-extrabold">
              <CalendarClock size={18} /> {t("nextAppt")}
            </h3>
            <p className="mb-4 text-xs text-[#9a9083]">
              {patient.nextAppointment
                ? `${formatDate(patient.nextAppointment.date, lang, { weekday: "long", day: "numeric", month: "long" })} · ${patient.nextAppointment.time}`
                : t("noAppt")}
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                className="input !w-auto flex-1"
                value={apptDate}
                min={todayStr()}
                onChange={(e) => setApptDate(e.target.value)}
              />
              <input type="time" className="input !w-auto" value={apptTime} onChange={(e) => setApptTime(e.target.value)} />
              <button type="button" onClick={saveAppt} disabled={!apptDate} className="btn btn-mint">
                {apptSaved ? "✓" : t("scheduleReminder")}
              </button>
            </div>
          </div>

          {/* Sessions */}
          <div className="clay p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-lg font-extrabold">{t("sessionsTitle")}</h3>
              <button type="button" onClick={() => setSessionOpen(true)} className="btn btn-dark btn-sm">
                {t("newSession")}
              </button>
            </div>
            {patient.sessions.length === 0 ? (
              <p className="rounded-2xl bg-[#f8f5f0] px-4 py-8 text-center text-sm text-[#8a8176]">{t("noSessions")}</p>
            ) : (
              <ol className="relative space-y-3 border-s-2 border-[#ece7df] ps-5">
                {patient.sessions.map((s) => (
                  <li key={s.id} className="relative rounded-2xl bg-[#f8f5f0] p-4">
                    <span className="absolute -start-[1.65rem] top-5 h-3 w-3 rounded-full border-2 border-white bg-[#2dd4bf]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-extrabold">
                        {t(procedureKey(s.procedure))}
                        {s.shade ? <span className="ms-2 text-xs font-bold text-[#0d7a6b]">{s.shade}</span> : null}
                      </div>
                      <div className="text-xs font-semibold text-[#8a8176]">
                        {formatDate(s.date, lang, { day: "numeric", month: "short", year: "numeric" })} · {s.time}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {s.teeth.map((n) => (
                        <span key={n} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#4a443c]">
                          {n}
                        </span>
                      ))}
                      {s.cost > 0 ? (
                        <span className="ms-auto text-sm font-extrabold" dir="ltr">
                          {formatDZD(s.cost)}
                        </span>
                      ) : null}
                    </div>
                    {s.notes ? <p className="mt-2 text-sm text-[#6f675d]">{s.notes}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {payOpen ? <PaymentModal patient={patient} onClose={() => setPayOpen(false)} /> : null}
      {sessionOpen ? <SessionModal patient={patient} onClose={() => setSessionOpen(false)} /> : null}
      {waOpen ? <Dispatcher patientId={patient.id} onClose={() => setWaOpen(false)} /> : null}
    </div>
  );
}
