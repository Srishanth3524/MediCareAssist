import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getTodayISO,
  INITIAL_ACTIVITIES,
  INITIAL_AI_INSIGHTS,
  INITIAL_APPOINTMENTS,
  INITIAL_DOCTORS,
  INITIAL_DOCUMENTS,
  INITIAL_INVOICES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_SETTINGS,
  INITIAL_TASKS,
} from "../data/seedData";
import {
  ActivityLog,
  AdminTask,
  AIInsight,
  Appointment,
  AppointmentStatus,
  ChatMessage,
  Doctor,
  HospitalNotification,
  HospitalSettings,
  Invoice,
  MedicalDocument,
  NavPage,
  Patient,
  ToastMessage,
} from "../types/hospital";

const STORAGE_KEY = "aurelia_hospital_admin_state_v1";

interface PersistedState {
  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  invoices: Invoice[];
  documents: MedicalDocument[];
  notifications: HospitalNotification[];
  activities: ActivityLog[];
  tasks: AdminTask[];
  insights: AIInsight[];
  settings: HospitalSettings;
  chatMessages: ChatMessage[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        patients: Array.isArray(parsed.patients) ? parsed.patients : INITIAL_PATIENTS,
        doctors: Array.isArray(parsed.doctors) ? parsed.doctors : INITIAL_DOCTORS,
        appointments: Array.isArray(parsed.appointments) ? parsed.appointments : INITIAL_APPOINTMENTS,
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_INVOICES,
        documents: Array.isArray(parsed.documents) ? parsed.documents : INITIAL_DOCUMENTS,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
        activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_ACTIVITIES,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : INITIAL_TASKS,
        insights: Array.isArray(parsed.insights) ? parsed.insights : INITIAL_AI_INSIGHTS,
        settings: parsed.settings ? { ...INITIAL_SETTINGS, ...parsed.settings } : INITIAL_SETTINGS,
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      };
    }
  } catch {
    // Fallback cleanly to defaults if storage is unavailable or corrupted
  }
  return {
    patients: INITIAL_PATIENTS,
    doctors: INITIAL_DOCTORS,
    appointments: INITIAL_APPOINTMENTS,
    invoices: INITIAL_INVOICES,
    documents: INITIAL_DOCUMENTS,
    notifications: INITIAL_NOTIFICATIONS,
    activities: INITIAL_ACTIVITIES,
    tasks: INITIAL_TASKS,
    insights: INITIAL_AI_INSIGHTS,
    settings: INITIAL_SETTINGS,
    chatMessages: [],
  };
}

interface HospitalContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean | ((p: boolean) => boolean)) => void;
  chatOpen: boolean;
  setChatOpen: (open: boolean) => void;

  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  invoices: Invoice[];
  documents: MedicalDocument[];
  notifications: HospitalNotification[];
  activities: ActivityLog[];
  tasks: AdminTask[];
  insights: AIInsight[];
  settings: HospitalSettings;
  chatMessages: ChatMessage[];
  toasts: ToastMessage[];
  aiConfigured: boolean | null;
  checkAiStatus: () => Promise<void>;

  addToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  addNotification: (n: Omit<HospitalNotification, "id" | "timestamp" | "read">) => void;
  logActivity: (action: string, category: ActivityLog["category"], actor?: string) => void;

  // Patient CRUD
  generatePatientId: () => string;
  addPatient: (patient: Omit<Patient, "id"> & { id?: string }) => Patient;
  updatePatient: (patient: Patient) => void;
  deletePatient: (id: string) => void;

  // Doctor CRUD
  addDoctor: (doctor: Omit<Doctor, "id">) => Doctor;
  updateDoctor: (doctor: Doctor) => void;
  deleteDoctor: (id: string) => void;

  // Appointment CRUD
  checkDoubleBooking: (doctorId: string, date: string, time: string, excludeId?: string) => Appointment | undefined;
  addAppointment: (apt: Omit<Appointment, "id">) => { ok: boolean; error?: string; appointment?: Appointment };
  updateAppointment: (apt: Appointment) => { ok: boolean; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  deleteAppointment: (id: string) => void;

  // Billing CRUD
  addInvoice: (invoice: Omit<Invoice, "id">) => Invoice;
  recordPayment: (invoiceId: string, amount: number, method: NonNullable<Invoice["paymentMethod"]>) => void;
  deleteInvoice: (id: string) => void;

  // Documents CRUD
  addDocument: (doc: Omit<MedicalDocument, "id">) => MedicalDocument;
  updateDocument: (doc: MedicalDocument) => void;
  deleteDocument: (id: string) => void;

  // Tasks
  toggleTask: (id: string) => void;
  addTask: (task: Omit<AdminTask, "id">) => void;
  deleteTask: (id: string) => void;

  // Notifications
  toggleNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;

  // AI Insights & Chat
  setInsights: (items: AIInsight[]) => void;
  appendChatMessage: (msg: Omit<ChatMessage, "id" | "timestamp">) => ChatMessage;
  clearChatHistory: () => void;
  buildHospitalSnapshot: () => Record<string, unknown>;

  // Settings & Reset
  updateSettings: (partial: Partial<HospitalSettings>) => void;
  toggleTheme: () => void;
  resetDemoData: () => void;
}

const HospitalContext = createContext<HospitalContextValue | null>(null);

export const HospitalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);
  const [activePage, setActivePage] = useState<NavPage>("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const [patients, setPatients] = useState<Patient[]>(initial.patients);
  const [doctors, setDoctors] = useState<Doctor[]>(initial.doctors);
  const [appointments, setAppointments] = useState<Appointment[]>(initial.appointments);
  const [invoices, setInvoices] = useState<Invoice[]>(initial.invoices);
  const [documents, setDocuments] = useState<MedicalDocument[]>(initial.documents);
  const [notifications, setNotifications] = useState<HospitalNotification[]>(initial.notifications);
  const [activities, setActivities] = useState<ActivityLog[]>(initial.activities);
  const [tasks, setTasks] = useState<AdminTask[]>(initial.tasks);
  const [insights, setInsights] = useState<AIInsight[]>(initial.insights);
  const [settings, setSettings] = useState<HospitalSettings>(initial.settings);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initial.chatMessages);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [settings.theme]);

  // Persist to localStorage (strip large binary data URLs if needed to stay under quota)
  useEffect(() => {
    try {
      const safeDocs = documents.map((d) => ({
        ...d,
        previewDataUrl:
          d.previewDataUrl && d.previewDataUrl.length > 250_000 ? undefined : d.previewDataUrl,
      }));
      const payload: PersistedState = {
        patients,
        doctors,
        appointments,
        invoices,
        documents: safeDocs,
        notifications,
        activities: activities.slice(0, 40),
        tasks,
        insights,
        settings,
        chatMessages: chatMessages.slice(-40),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota exceeded silently
    }
  }, [
    patients,
    doctors,
    appointments,
    invoices,
    documents,
    notifications,
    activities,
    tasks,
    insights,
    settings,
    chatMessages,
  ]);

  const checkAiStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/status");
      if (!res.ok) {
        setAiConfigured(false);
        return;
      }
      const data = (await res.json()) as { configured?: boolean };
      setAiConfigured(Boolean(data.configured));
    } catch {
      setAiConfigured(false);
    }
  }, []);

  useEffect(() => {
    void checkAiStatus();
  }, [checkAiStatus]);

  const addToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addNotification = useCallback(
    (n: Omit<HospitalNotification, "id" | "timestamp" | "read">) => {
      setNotifications((prev) => [
        {
          ...n,
          id: `NOT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);
    },
    []
  );

  const logActivity = useCallback(
    (action: string, category: ActivityLog["category"], actor?: string) => {
      setActivities((prev) => [
        {
          id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          action,
          category,
          timestamp: new Date().toISOString(),
          actor: actor || settings.adminName,
        },
        ...prev.slice(0, 39),
      ]);
    },
    [settings.adminName]
  );

  // Patient CRUD
  const generatePatientId = useCallback(() => {
    const nums = patients
      .map((p) => parseInt(p.id.replace(/\D/g, "").slice(-4), 10))
      .filter((n) => !Number.isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1001;
    return `PT-2026-${next}`;
  }, [patients]);

  const addPatient = useCallback(
    (patient: Omit<Patient, "id"> & { id?: string }) => {
      const created: Patient = {
        ...patient,
        id: patient.id?.trim() || generatePatientId(),
      };
      setPatients((prev) => [created, ...prev]);
      logActivity(`Registered patient ${created.fullName} (${created.id})`, "Patient");
      if (settings.notificationsPrefs.newPatients) {
        addNotification({
          title: "New Patient Registered",
          message: `${created.fullName} (${created.id}) added to ${created.department}.`,
          type: "Patient",
        });
      }
      addToast({ type: "success", title: "Patient added", description: `${created.fullName} (${created.id})` });
      return created;
    },
    [addNotification, addToast, generatePatientId, logActivity, settings.notificationsPrefs.newPatients]
  );

  const updatePatient = useCallback(
    (patient: Patient) => {
      setPatients((prev) => prev.map((p) => (p.id === patient.id ? patient : p)));
      logActivity(`Updated patient profile for ${patient.fullName} (${patient.id})`, "Patient");
      addToast({ type: "success", title: "Patient updated", description: patient.fullName });
    },
    [addToast, logActivity]
  );

  const deletePatient = useCallback(
    (id: string) => {
      const target = patients.find((p) => p.id === id);
      setPatients((prev) => prev.filter((p) => p.id !== id));
      if (target) {
        logActivity(`Removed patient record ${target.fullName} (${target.id})`, "Patient");
        addToast({ type: "info", title: "Patient deleted", description: target.fullName });
      }
    },
    [addToast, logActivity, patients]
  );

  // Doctor CRUD
  const addDoctor = useCallback(
    (doctor: Omit<Doctor, "id">) => {
      const nums = doctors.map((d) => parseInt(d.id.replace(/\D/g, ""), 10)).filter((n) => !Number.isNaN(n));
      const next = nums.length ? Math.max(...nums) + 1 : 101;
      const created: Doctor = { ...doctor, id: `DR-${next}` };
      setDoctors((prev) => [...prev, created]);
      logActivity(`Added doctor ${created.name} (${created.department})`, "Doctor");
      addToast({ type: "success", title: "Doctor added", description: created.name });
      return created;
    },
    [addToast, doctors, logActivity]
  );

  const updateDoctor = useCallback(
    (doctor: Doctor) => {
      setDoctors((prev) => prev.map((d) => (d.id === doctor.id ? doctor : d)));
      logActivity(`Updated profile/availability for ${doctor.name}`, "Doctor");
      addToast({ type: "success", title: "Doctor updated", description: doctor.name });
    },
    [addToast, logActivity]
  );

  const deleteDoctor = useCallback(
    (id: string) => {
      const target = doctors.find((d) => d.id === id);
      setDoctors((prev) => prev.filter((d) => d.id !== id));
      if (target) {
        logActivity(`Removed doctor ${target.name} (${target.id})`, "Doctor");
        addToast({ type: "info", title: "Doctor removed", description: target.name });
      }
    },
    [addToast, doctors, logActivity]
  );

  // Appointment CRUD with double-booking guard
  const checkDoubleBooking = useCallback(
    (doctorId: string, date: string, time: string, excludeId?: string) => {
      return appointments.find(
        (a) =>
          a.id !== excludeId &&
          a.doctorId === doctorId &&
          a.date === date &&
          a.time === time &&
          a.status !== "Cancelled"
      );
    },
    [appointments]
  );

  const addAppointment = useCallback(
    (apt: Omit<Appointment, "id">) => {
      const conflict = checkDoubleBooking(apt.doctorId, apt.date, apt.time);
      if (conflict) {
        return {
          ok: false,
          error: `${apt.doctorName} already has a ${conflict.status.toLowerCase()} appointment (${conflict.patientName}) on ${apt.date} at ${apt.time}.`,
        };
      }
      const nextNum = 3001 + appointments.length + Math.floor(Math.random() * 40);
      const created: Appointment = { ...apt, id: `APT-${nextNum}` };
      setAppointments((prev) => [created, ...prev]);
      logActivity(`Booked appointment ${created.id} for ${created.patientName} with ${created.doctorName}`, "Appointment");
      if (settings.notificationsPrefs.appointments) {
        addNotification({
          title: "New Appointment Scheduled",
          message: `${created.patientName} with ${created.doctorName} on ${created.date} at ${created.time}.`,
          type: "Appointment",
        });
      }
      addToast({ type: "success", title: "Appointment booked", description: `${created.date} · ${created.time}` });
      return { ok: true, appointment: created };
    },
    [addNotification, addToast, appointments.length, checkDoubleBooking, logActivity, settings.notificationsPrefs.appointments]
  );

  const updateAppointment = useCallback(
    (apt: Appointment) => {
      if (apt.status !== "Cancelled") {
        const conflict = checkDoubleBooking(apt.doctorId, apt.date, apt.time, apt.id);
        if (conflict) {
          return {
            ok: false,
            error: `Time slot conflict with ${conflict.patientName} on ${apt.date} at ${apt.time}.`,
          };
        }
      }
      setAppointments((prev) => prev.map((a) => (a.id === apt.id ? apt : a)));
      logActivity(`Rescheduled appointment ${apt.id} (${apt.date} · ${apt.time})`, "Appointment");
      addToast({ type: "success", title: "Appointment updated", description: `${apt.patientName} · ${apt.date}` });
      return { ok: true };
    },
    [addToast, checkDoubleBooking, logActivity]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      const target = appointments.find((a) => a.id === id);
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      if (target) {
        logActivity(`Marked appointment ${id} (${target.patientName}) as ${status}`, "Appointment");
        if (status === "Cancelled" && settings.notificationsPrefs.cancellations) {
          addNotification({
            title: "Appointment Cancelled",
            message: `${target.patientName}'s ${target.department} visit (${target.date} ${target.time}) was cancelled.`,
            type: "Appointment",
          });
        }
        addToast({ type: "info", title: `Status: ${status}`, description: target.patientName });
      }
    },
    [addNotification, addToast, appointments, logActivity, settings.notificationsPrefs.cancellations]
  );

  const deleteAppointment = useCallback(
    (id: string) => {
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      addToast({ type: "info", title: "Appointment removed" });
    },
    [addToast]
  );

  // Billing CRUD
  const addInvoice = useCallback(
    (invoice: Omit<Invoice, "id">) => {
      const nextNum = 408 + invoices.length;
      const created: Invoice = { ...invoice, id: `INV-2026-${nextNum}` };
      setInvoices((prev) => [created, ...prev]);
      logActivity(`Generated invoice ${created.id} for ${created.patientName}`, "Billing");
      if (created.status !== "Paid" && settings.notificationsPrefs.pendingPayments) {
        addNotification({
          title: "New Pending Invoice",
          message: `${created.id} created for ${created.patientName} ($${created.totalAmount.toFixed(2)}).`,
          type: "Billing",
        });
      }
      addToast({ type: "success", title: "Invoice generated", description: created.id });
      return created;
    },
    [addNotification, addToast, invoices.length, logActivity, settings.notificationsPrefs.pendingPayments]
  );

  const recordPayment = useCallback(
    (invoiceId: string, amount: number, method: NonNullable<Invoice["paymentMethod"]>) => {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== invoiceId) return inv;
          const nextPaid = Math.min(inv.totalAmount, Number((inv.paidAmount + amount).toFixed(2)));
          const nextStatus =
            nextPaid >= inv.totalAmount - 0.01 ? "Paid" : nextPaid > 0 ? "Partial" : inv.status;
          return { ...inv, paidAmount: nextPaid, paymentMethod: method, status: nextStatus };
        })
      );
      logActivity(`Recorded $${amount.toFixed(2)} payment (${method}) for ${invoiceId}`, "Billing");
      addToast({ type: "success", title: "Payment recorded", description: `${invoiceId} · $${amount.toFixed(2)}` });
    },
    [addToast, logActivity]
  );

  const deleteInvoice = useCallback(
    (id: string) => {
      setInvoices((prev) => prev.filter((inv) => inv.id !== id));
      addToast({ type: "info", title: "Invoice deleted", description: id });
    },
    [addToast]
  );

  // Documents CRUD
  const addDocument = useCallback(
    (doc: Omit<MedicalDocument, "id">) => {
      const created: MedicalDocument = {
        ...doc,
        id: `DOC-${504 + documents.length + Math.floor(Math.random() * 50)}`,
      };
      setDocuments((prev) => [created, ...prev]);
      logActivity(`Uploaded document "${created.title}"`, "Document");
      addToast({ type: "success", title: "Document uploaded", description: created.fileName });
      return created;
    },
    [addToast, documents.length, logActivity]
  );

  const updateDocument = useCallback((doc: MedicalDocument) => {
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? doc : d)));
  }, []);

  const deleteDocument = useCallback(
    (id: string) => {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      addToast({ type: "info", title: "Document removed" });
    },
    [addToast]
  );

  // Tasks
  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }, []);

  const addTask = useCallback(
    (task: Omit<AdminTask, "id">) => {
      const created: AdminTask = { ...task, id: `TSK-${Date.now()}` };
      setTasks((prev) => [created, ...prev]);
      addToast({ type: "success", title: "Task added", description: created.title });
    },
    [addToast]
  );

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Notifications
  const toggleNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast({ type: "info", title: "All notifications marked read" });
  }, [addToast]);

  const deleteNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Chat
  const appendChatMessage = useCallback((msg: Omit<ChatMessage, "id" | "timestamp">) => {
    const created: ChatMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, created]);
    return created;
  }, []);

  const clearChatHistory = useCallback(() => {
    setChatMessages([]);
    addToast({ type: "info", title: "Conversation cleared" });
  }, [addToast]);

  const buildHospitalSnapshot = useCallback(() => {
    return {
      hospitalName: settings.hospitalName,
      today: getTodayISO(),
      patients: settings.aiAuthorizedModules.patients
        ? patients.map(({ id, fullName, age, gender, department, status, contact, email, registrationDate }) => ({
            id,
            fullName,
            age,
            gender,
            department,
            status,
            contact,
            email,
            registrationDate,
          }))
        : [],
      doctors: settings.aiAuthorizedModules.doctors
        ? doctors.map(({ id, name, specialization, department, availableDays, timeSlots, contact, status }) => ({
            id,
            name,
            specialization,
            department,
            availableDays,
            timeSlots,
            contact,
            status,
          }))
        : [],
      appointments: settings.aiAuthorizedModules.appointments ? appointments : [],
      invoices: settings.aiAuthorizedModules.billing
        ? invoices.map(({ id, patientId, patientName, department, totalAmount, paidAmount, status, date, dueDate }) => ({
            id,
            patientId,
            patientName,
            department,
            totalAmount,
            paidAmount,
            status,
            date,
            dueDate,
          }))
        : [],
      tasks: settings.aiAuthorizedModules.tasks ? tasks : [],
      recentActivities: activities.slice(0, 12).map(({ action, timestamp, category }) => ({
        action,
        timestamp,
        category,
      })),
    };
  }, [activities, appointments, doctors, invoices, patients, settings, tasks]);

  const updateSettings = useCallback((partial: Partial<HospitalSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" }));
  }, []);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setPatients(INITIAL_PATIENTS);
    setDoctors(INITIAL_DOCTORS);
    setAppointments(INITIAL_APPOINTMENTS);
    setInvoices(INITIAL_INVOICES);
    setDocuments(INITIAL_DOCUMENTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setActivities(INITIAL_ACTIVITIES);
    setTasks(INITIAL_TASKS);
    setInsights(INITIAL_AI_INSIGHTS);
    setChatMessages([]);
    addToast({ type: "success", title: "Demo data restored", description: "Default hospital records reloaded." });
  }, [addToast]);

  const value: HospitalContextValue = {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    sidebarCollapsed,
    setSidebarCollapsed,
    chatOpen,
    setChatOpen,
    patients,
    doctors,
    appointments,
    invoices,
    documents,
    notifications,
    activities,
    tasks,
    insights,
    settings,
    chatMessages,
    toasts,
    aiConfigured,
    checkAiStatus,
    addToast,
    dismissToast,
    addNotification,
    logActivity,
    generatePatientId,
    addPatient,
    updatePatient,
    deletePatient,
    addDoctor,
    updateDoctor,
    deleteDoctor,
    checkDoubleBooking,
    addAppointment,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment,
    addInvoice,
    recordPayment,
    deleteInvoice,
    addDocument,
    updateDocument,
    deleteDocument,
    toggleTask,
    addTask,
    deleteTask,
    toggleNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    setInsights,
    appendChatMessage,
    clearChatHistory,
    buildHospitalSnapshot,
    updateSettings,
    toggleTheme,
    resetDemoData,
  };

  return <HospitalContext.Provider value={value}>{children}</HospitalContext.Provider>;
};

export function useHospital(): HospitalContextValue {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error("useHospital must be used inside HospitalProvider");
  return ctx;
}
