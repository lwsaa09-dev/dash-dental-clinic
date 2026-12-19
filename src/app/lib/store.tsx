"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dictionaries, type TKey } from "./i18n";
import { CARE_PROCEDURES, DEFAULT_STOCK, consumptionFor } from "./data";
import type {
  DB,
  Lang,
  MessageKind,
  MsgLang,
  Patient,
  ProcedureKey,
  QueuedMessage,
  Shade,
  StockItem,
} from "./types";
import { addDays, nowTime, remainingOf, todayStr, uid } from "./utils";

const DATA_KEY = "denta3d_data_v1";
const AUTH_KEY = "isAuthenticated";
const LANG_KEY = "denta3d_lang";

export interface NewPatientInput {
  name: string;
  phone: string;
  age: number | null;
  blood: string;
  history: string;
}

export interface NewSessionInput {
  date: string;
  time: string;
  procedure: ProcedureKey;
  teeth: number[];
  shade: Shade | null;
  notes: string;
  cost: number;
  nextAppointment: { date: string; time: string } | null;
}

export interface SendArgs {
  messageId?: string;
  patientId: string;
  kind: MessageKind;
  lang: MsgLang;
  time?: string;
}

interface Store {
  ready: boolean;
  authed: boolean;
  lang: Lang;
  dir: "ltr" | "rtl";
  t: (key: TKey) => string;
  setLang: (l: Lang) => void;
  login: (user: string, pass: string) => boolean;
  logout: () => void;

  patients: Patient[];
  stock: StockItem[];
  messages: QueuedMessage[];

  addPatient: (input: NewPatientInput) => string;
  deletePatient: (id: string) => void;
  toggleTooth: (id: string, tooth: number) => void;
  setTotalCost: (id: string, total: number) => void;
  addPayment: (id: string, amount: number, note: string) => void;
  addSession: (id: string, input: NewSessionInput) => void;
  setAppointment: (id: string, date: string, time: string) => void;

  adjustStock: (itemId: string, delta: number) => void;
  restock: (itemId: string, add: number, threshold: number) => void;

  queueMessage: (patientId: string, kind: MessageKind) => void;
  sendMessage: (args: SendArgs) => void;
  deleteMessage: (id: string) => void;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

const EMPTY_DB: DB = { patients: [], stock: DEFAULT_STOCK, messages: [] };

/* ---------- queue helpers (pure) ---------- */

function newMessage(
  patientId: string,
  kind: MessageKind,
  status: QueuedMessage["status"],
  extra?: Partial<QueuedMessage>,
): QueuedMessage {
  return {
    id: uid(),
    patientId,
    kind,
    status,
    createdAt: todayStr(),
    scheduledFor: null,
    time: null,
    sentAt: null,
    lang: null,
    ...extra,
  };
}

function queueReminder(
  messages: QueuedMessage[],
  patientId: string,
  date: string,
  time: string,
): QueuedMessage[] {
  const rest = messages.filter(
    (m) => !(m.patientId === patientId && m.kind === "reminder" && m.status !== "sent"),
  );
  return [newMessage(patientId, "reminder", "scheduled", { scheduledFor: addDays(date, -1), time }), ...rest];
}

function queueUnsent(messages: QueuedMessage[], patientId: string, kind: MessageKind): QueuedMessage[] {
  const exists = messages.some((m) => m.patientId === patientId && m.kind === kind && m.status !== "sent");
  return exists ? messages : [newMessage(patientId, kind, "pending"), ...messages];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [lang, setLangState] = useState<Lang>("fr");
  const [db, setDb] = useState<DB>(EMPTY_DB);

  // Load from localStorage once on the client (never during SSR).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      const raw = window.localStorage.getItem(DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DB>;
        setDb({
          patients: Array.isArray(parsed.patients) ? parsed.patients : [],
          stock: Array.isArray(parsed.stock) && parsed.stock.length > 0 ? parsed.stock : DEFAULT_STOCK,
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        });
      }
      setAuthed(window.localStorage.getItem(AUTH_KEY) === "true");
      const savedLang = window.localStorage.getItem(LANG_KEY);
      if (savedLang === "fr" || savedLang === "ar") setLangState(savedLang);
    } catch {
      // corrupted storage: start clean
    }
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Persist data.
  useEffect(() => {
    if (!ready || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DATA_KEY, JSON.stringify(db));
    } catch {
      // storage full / unavailable
    }
  }, [db, ready]);

  // Language + direction on <html>.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") window.localStorage.setItem(LANG_KEY, l);
  }, []);

  const login = useCallback((user: string, pass: string) => {
    if (user.trim() === "docteur" && pass === "admin1234") {
      setAuthed(true);
      if (typeof window !== "undefined") window.localStorage.setItem(AUTH_KEY, "true");
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setAuthed(false);
    if (typeof window !== "undefined") window.localStorage.setItem(AUTH_KEY, "false");
  }, []);

  const t = useCallback((key: TKey) => dictionaries[lang][key], [lang]);

  const updatePatient = useCallback((id: string, fn: (p: Patient) => Patient) => {
    setDb((prev) => ({ ...prev, patients: prev.patients.map((p) => (p.id === id ? fn(p) : p)) }));
  }, []);

  const addPatient = useCallback((input: NewPatientInput) => {
    const id = uid();
    const patient: Patient = {
      id,
      name: input.name.trim(),
      phone: input.phone.trim(),
      age: input.age,
      blood: input.blood,
      history: input.history.trim(),
      createdAt: todayStr(),
      totalCost: 0,
      teeth: [],
      sessions: [],
      payments: [],
      nextAppointment: null,
    };
    setDb((prev) => ({ ...prev, patients: [patient, ...prev.patients] }));
    return id;
  }, []);

  const deletePatient = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      patients: prev.patients.filter((p) => p.id !== id),
      messages: prev.messages.filter((m) => m.patientId !== id),
    }));
  }, []);

  const toggleTooth = useCallback(
    (id: string, tooth: number) => {
      updatePatient(id, (p) => ({
        ...p,
        teeth: p.teeth.includes(tooth) ? p.teeth.filter((x) => x !== tooth) : [...p.teeth, tooth],
      }));
    },
    [updatePatient],
  );

  const setTotalCost = useCallback(
    (id: string, total: number) => {
      setDb((prev) => {
        const patients = prev.patients.map((p) => (p.id === id ? { ...p, totalCost: Math.max(0, total) } : p));
        const target = patients.find((p) => p.id === id);
        const messages =
          target && remainingOf(target) <= 0
            ? prev.messages.filter((m) => !(m.patientId === id && m.kind === "balance" && m.status !== "sent"))
            : prev.messages;
        return { ...prev, patients, messages };
      });
    },
    [],
  );

  const addPayment = useCallback((id: string, amount: number, note: string) => {
    setDb((prev) => {
      const patients = prev.patients.map((p) =>
        p.id === id
          ? {
              ...p,
              payments: [
                { id: uid(), date: todayStr(), time: nowTime(), amount, note: note.trim() },
                ...p.payments,
              ],
            }
          : p,
      );
      const target = patients.find((p) => p.id === id);
      const messages =
        target && remainingOf(target) <= 0
          ? prev.messages.filter((m) => !(m.patientId === id && m.kind === "balance" && m.status !== "sent"))
          : prev.messages;
      return { ...prev, patients, messages };
    });
  }, []);

  const addSession = useCallback((id: string, input: NewSessionInput) => {
    setDb((prev) => {
      const patient = prev.patients.find((p) => p.id === id);
      if (!patient) return prev;

      // Auto-deduction engine
      const cons = consumptionFor(input.procedure, input.shade);
      let materialCost = 0;
      const stock = prev.stock.map((item) => {
        const c = cons.find((x) => x.id === item.id);
        if (!c) return item;
        materialCost += c.qty * item.price;
        return { ...item, qty: Math.max(0, item.qty - c.qty) };
      });

      const session = {
        id: uid(),
        date: input.date,
        time: input.time,
        procedure: input.procedure,
        teeth: input.teeth,
        shade: input.procedure === "composite" ? input.shade : null,
        notes: input.notes.trim(),
        cost: input.cost,
        materialCost,
      };

      const updated: Patient = {
        ...patient,
        sessions: [session, ...patient.sessions],
        teeth: Array.from(new Set([...patient.teeth, ...input.teeth])),
        totalCost: patient.totalCost + input.cost,
        nextAppointment: input.nextAppointment ?? patient.nextAppointment,
      };

      let messages = prev.messages;
      if (input.nextAppointment) {
        messages = queueReminder(messages, id, input.nextAppointment.date, input.nextAppointment.time);
      }
      if (CARE_PROCEDURES.includes(input.procedure)) messages = queueUnsent(messages, id, "care");
      if (remainingOf(updated) > 0) messages = queueUnsent(messages, id, "balance");

      return {
        ...prev,
        stock,
        messages,
        patients: prev.patients.map((p) => (p.id === id ? updated : p)),
      };
    });
  }, []);

  const setAppointment = useCallback((id: string, date: string, time: string) => {
    setDb((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === id ? { ...p, nextAppointment: { date, time } } : p)),
      messages: queueReminder(prev.messages, id, date, time),
    }));
  }, []);

  const adjustStock = useCallback((itemId: string, delta: number) => {
    setDb((prev) => ({
      ...prev,
      stock: prev.stock.map((s) => (s.id === itemId ? { ...s, qty: Math.max(0, s.qty + delta) } : s)),
    }));
  }, []);

  const restock = useCallback((itemId: string, add: number, threshold: number) => {
    setDb((prev) => ({
      ...prev,
      stock: prev.stock.map((s) =>
        s.id === itemId ? { ...s, qty: Math.max(0, s.qty + add), threshold: Math.max(0, threshold) } : s,
      ),
    }));
  }, []);

  const queueMessage = useCallback((patientId: string, kind: MessageKind) => {
    setDb((prev) => ({ ...prev, messages: queueUnsent(prev.messages, patientId, kind) }));
  }, []);

  const sendMessage = useCallback((args: SendArgs) => {
    setDb((prev) => {
      const patch = { status: "sent" as const, sentAt: todayStr(), lang: args.lang };
      if (args.messageId && prev.messages.some((m) => m.id === args.messageId)) {
        return {
          ...prev,
          messages: prev.messages.map((m) => (m.id === args.messageId ? { ...m, ...patch } : m)),
        };
      }
      return {
        ...prev,
        messages: [
          newMessage(args.patientId, args.kind, "sent", { ...patch, time: args.time ?? null }),
          ...prev.messages,
        ],
      };
    });
  }, []);

  const deleteMessage = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, messages: prev.messages.filter((m) => m.id !== id) }));
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      authed,
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      t,
      setLang,
      login,
      logout,
      patients: db.patients,
      stock: db.stock,
      messages: db.messages,
      addPatient,
      deletePatient,
      toggleTooth,
      setTotalCost,
      addPayment,
      addSession,
      setAppointment,
      adjustStock,
      restock,
      queueMessage,
      sendMessage,
      deleteMessage,
    }),
    [
      ready,
      authed,
      lang,
      t,
      setLang,
      login,
      logout,
      db,
      addPatient,
      deletePatient,
      toggleTooth,
      setTotalCost,
      addPayment,
      addSession,
      setAppointment,
      adjustStock,
      restock,
      queueMessage,
      sendMessage,
      deleteMessage,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
