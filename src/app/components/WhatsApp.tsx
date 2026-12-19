"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Copy, Send, Trash2 } from "lucide-react";
import { useStore } from "../lib/store";
import type { MessageKind, MessageStatus, MsgLang } from "../lib/types";
import type { TKey } from "../lib/i18n";
import {
  buildMessage,
  formatDate,
  formatPhone,
  isValidDzMobile,
  normalizePhone,
  remainingOf,
  toInternational,
  whatsappUrl,
} from "../lib/utils";
import { Badge, Field, Modal, PageHeader } from "./ui";

const KINDS: { kind: MessageKind; label: TKey }[] = [
  { kind: "reminder", label: "kindReminder" },
  { kind: "balance", label: "kindBalance" },
  { kind: "care", label: "kindCare" },
];

function prettyIntl(phone: string): string {
  const intl = toInternational(phone);
  if (!intl.startsWith("213") || intl.length !== 12) return `+${intl}`;
  const r = intl.slice(3);
  return `+213 ${r.slice(0, 3)} ${r.slice(3, 5)} ${r.slice(5, 7)} ${r.slice(7, 9)}`;
}

export function Dispatcher({
  patientId,
  kind: initialKind = "reminder",
  messageId,
  time: initialTime,
  onClose,
}: {
  patientId: string | null;
  kind?: MessageKind;
  messageId?: string;
  time?: string | null;
  onClose: () => void;
}) {
  const { t, patients, sendMessage } = useStore();
  const [pid, setPid] = useState(patientId ?? patients[0]?.id ?? "");
  const patient = patients.find((p) => p.id === pid) ?? null;
  const [kind, setKind] = useState<MessageKind>(initialKind);
  const [lang, setLang] = useState<MsgLang>("fr");
  const [time, setTime] = useState(initialTime ?? patient?.nextAppointment?.time ?? "09:00");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generated = patient
    ? buildMessage(kind, lang, { name: patient.name, time, amount: remainingOf(patient) })
    : "";
  const text = edited ?? generated;

  const send = () => {
    if (!patient || typeof window === "undefined") return;
    window.open(whatsappUrl(patient.phone, text), "_blank", "noopener,noreferrer");
    sendMessage({ messageId, patientId: patient.id, kind, lang, time });
    onClose();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const seg = (active: boolean) =>
    `flex-1 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
      active ? "bg-ink text-white shadow" : "text-[#6f675d] hover:text-ink"
    }`;

  return (
    <Modal title={t("dispatcherTitle")} onClose={onClose} wide>
      {patients.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#8a8176]">{t("noPatientsForMsg")}</p>
      ) : (
        <div className="space-y-4">
          <Field label={t("recipient")}>
            <select
              className="input"
              value={pid}
              onChange={(e) => {
                setPid(e.target.value);
                setEdited(null);
              }}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatPhone(p.phone)}
                </option>
              ))}
            </select>
          </Field>

          {patient ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="mint">
                <Send size={11} /> <span dir="ltr">{prettyIntl(patient.phone)}</span>
              </Badge>
              <span className="text-[#9a9083]" dir="ltr">
                wa.me/{toInternational(patient.phone)}
              </span>
            </div>
          ) : null}

          <Field label={t("msgType")}>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  onClick={() => {
                    setKind(k.kind);
                    setEdited(null);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                    kind === k.kind ? "bg-[#2dd4bf] text-[#0b3b34]" : "bg-white text-[#6f675d] hover:bg-[#ece7df]"
                  }`}
                >
                  {t(k.label)}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field label={t("msgLang")}>
              <div className="flex rounded-full bg-[#efeae2] p-1">
                <button
                  type="button"
                  className={seg(lang === "fr")}
                  onClick={() => {
                    setLang("fr");
                    setEdited(null);
                  }}
                >
                  {t("langFr")}
                </button>
                <button
                  type="button"
                  className={seg(lang === "dz")}
                  onClick={() => {
                    setLang("dz");
                    setEdited(null);
                  }}
                >
                  {t("langDz")}
                </button>
              </div>
            </Field>
            {kind === "reminder" ? (
              <Field label={t("apptTimeLabel")}>
                <input
                  type="time"
                  className="input"
                  value={time}
                  onChange={(e) => {
                    setTime(e.target.value);
                    setEdited(null);
                  }}
                />
              </Field>
            ) : null}
          </div>

          <Field label={t("preview")}>
            <textarea
              className="input min-h-32 resize-y leading-relaxed"
              dir={lang === "dz" ? "rtl" : "ltr"}
              value={text}
              onChange={(e) => setEdited(e.target.value)}
            />
          </Field>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" onClick={copy} className="btn btn-light">
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? t("copied") : t("copy")}
            </button>
            <button type="button" onClick={send} disabled={!patient} className="btn btn-mint !px-6">
              <Send size={16} className="rtl:-scale-x-100" /> {t("sendWa")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

type Filter = "all" | MessageStatus;

export default function WhatsApp() {
  const { t, lang, patients, messages, deleteMessage } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [dispatch, setDispatch] = useState<
    { patientId: string | null; kind: MessageKind; messageId?: string; time?: string | null } | null
  >(null);
  const [phoneInput, setPhoneInput] = useState("");

  const rows = useMemo(() => {
    const order: Record<MessageStatus, number> = { pending: 0, scheduled: 1, sent: 2 };
    return messages
      .filter((m) => filter === "all" || m.status === filter)
      .sort((a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt));
  }, [messages, filter]);

  const count = (s: MessageStatus) => messages.filter((m) => m.status === s).length;

  const statusBadge = (s: MessageStatus) =>
    s === "sent" ? (
      <Badge tone="mint">{t("stSent")}</Badge>
    ) : s === "scheduled" ? (
      <Badge tone="gray">
        <Clock size={11} /> {t("stScheduled")}
      </Badge>
    ) : (
      <Badge tone="amber">{t("stPendingMsg")}</Badge>
    );

  const kindLabel = (k: MessageKind): TKey => KINDS.find((x) => x.kind === k)!.label;
  const phoneValid = isValidDzMobile(phoneInput);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: `${t("all")} (${messages.length})` },
    { key: "pending", label: `${t("stPendingMsg")} (${count("pending")})` },
    { key: "scheduled", label: `${t("stScheduled")} (${count("scheduled")})` },
    { key: "sent", label: `${t("stSent")} (${count("sent")})` },
  ];

  return (
    <div>
      <PageHeader
        title={t("waTitle")}
        sub={t("waSub")}
        actions={
          <button
            type="button"
            className="btn btn-dark"
            onClick={() => setDispatch({ patientId: null, kind: "reminder" })}
          >
            {t("newMessage")}
          </button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="clay p-6">
          <h3 className="text-lg font-extrabold">{t("queueTitle")}</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  filter === f.key ? "bg-ink text-white" : "bg-[#f3efe8] text-[#6f675d] hover:bg-[#ece7df]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {rows.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-[#f8f5f0] px-4 py-10 text-center text-sm text-[#8a8176]">{t("queueEmpty")}</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {rows.map((m) => {
                const p = patients.find((x) => x.id === m.patientId);
                if (!p) return null;
                return (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f8f5f0] p-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold">{p.name}</span>
                        {statusBadge(m.status)}
                      </div>
                      <div className="mt-1 text-xs text-[#8a8176]">
                        {t(kindLabel(m.kind))}
                        {m.status === "scheduled" && m.scheduledFor
                          ? ` · ${t("scheduledFor")} ${formatDate(m.scheduledFor, lang, { day: "numeric", month: "short" })}`
                          : ""}
                        {m.status === "sent" && m.sentAt
                          ? ` · ${t("sentOn")} ${formatDate(m.sentAt, lang, { day: "numeric", month: "short" })}`
                          : ""}
                        {m.time && m.kind === "reminder" ? ` · ${m.time}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.status !== "sent" ? (
                        <button
                          type="button"
                          className="btn btn-mint btn-sm"
                          onClick={() =>
                            setDispatch({ patientId: p.id, kind: m.kind, messageId: m.id, time: m.time })
                          }
                        >
                          <Send size={13} className="rtl:-scale-x-100" /> {t("send")}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="rounded-full p-2 text-[#9a9083] hover:bg-white hover:text-[#c2452d]"
                        onClick={() => deleteMessage(m.id)}
                        aria-label={t("delete")}
                        title={t("delete")}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-5">
          <div className="clay-mint p-6">
            <h3 className="text-lg font-extrabold">{t("kpiReminders")}</h3>
            <div className="mt-3 text-5xl font-extrabold">{count("pending") + count("scheduled")}</div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-bold">
              <div className="rounded-2xl bg-white/25 py-2">
                <div className="text-lg">{count("pending")}</div>
                {t("stPendingMsg")}
              </div>
              <div className="rounded-2xl bg-white/25 py-2">
                <div className="text-lg">{count("scheduled")}</div>
                {t("stScheduled")}
              </div>
              <div className="rounded-2xl bg-white/25 py-2">
                <div className="text-lg">{count("sent")}</div>
                {t("stSent")}
              </div>
            </div>
          </div>

          <div className="clay p-6">
            <h3 className="text-lg font-extrabold">{t("sanitizer")}</h3>
            <p className="mt-1 text-xs text-[#9a9083]">{t("sanitizerSub")}</p>
            <input
              className="input mt-4"
              dir="ltr"
              inputMode="tel"
              placeholder="05XX XX XX XX"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
            <div className="clay-inset mt-3 px-4 py-3">
              <div className="text-[11px] font-bold uppercase text-[#9a9083]">{t("intlFormat")}</div>
              <div className={`mt-1 text-lg font-extrabold ${phoneValid ? "text-[#0f9d8a]" : "text-[#b0a79b]"}`} dir="ltr">
                {phoneInput.trim() ? (phoneValid ? `${toInternational(phoneInput)}` : normalizePhone(phoneInput) || "—") : "213XXXXXXXXX"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {dispatch ? (
        <Dispatcher
          patientId={dispatch.patientId}
          kind={dispatch.kind}
          messageId={dispatch.messageId}
          time={dispatch.time}
          onClose={() => setDispatch(null)}
        />
      ) : null}
    </div>
  );
}
