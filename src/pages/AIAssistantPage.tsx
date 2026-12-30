import React, { useState } from "react";
import {
  Activity,
  BellRing,
  CalendarCheck,
  CopyCheck,
  CreditCard,
  FileBarChart,
  FileScan,
  Loader2,
  UserPlus,
} from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { MediAssistChatWindow } from "../components/chat/MediAssistChatbot";
import { Modal, TiltCard } from "../components/ui/MotionPrimitives";
import { detectDuplicatePatients, formatCurrency } from "../utils/exports";

interface AutomationCardConfig {
  id: string;
  title: string;
  description: string;
  modeLabel: "Live (Gemini)" | "Local Algorithm (Demo)";
  status: "Ready" | "Configured" | "Demo Preview";
  icon: React.ComponentType<{ className?: string }>;
  actionLabel: string;
}

const AUTOMATIONS: AutomationCardConfig[] = [
  {
    id: "smart-scheduling",
    title: "Smart Appointment Scheduling",
    description: "Finds open non-conflicting doctor slots and recommends balanced clinic allocations.",
    modeLabel: "Local Algorithm (Demo)",
    status: "Ready",
    icon: CalendarCheck,
    actionLabel: "Find Open Slots",
  },
  {
    id: "registration-assist",
    title: "Patient Registration Assistance",
    description: "Validates incoming intake completeness and suggests missing administrative fields.",
    modeLabel: "Local Algorithm (Demo)",
    status: "Demo Preview",
    icon: UserPlus,
    actionLabel: "Audit Directory",
  },
  {
    id: "duplicate-detection",
    title: "Duplicate Patient Detection",
    description: "Scans registered patients for matching names, phone numbers, or email addresses.",
    modeLabel: "Local Algorithm (Demo)",
    status: "Ready",
    icon: CopyCheck,
    actionLabel: "Run Duplicate Scan",
  },
  {
    id: "payment-alerts",
    title: "Pending Payment Alerts",
    description: "Identifies overdue, pending, and partial invoices and prepares follow-up notifications.",
    modeLabel: "Local Algorithm (Demo)",
    status: "Ready",
    icon: CreditCard,
    actionLabel: "Scan Receivables",
  },
  {
    id: "report-generation",
    title: "Administrative Report Generation",
    description: "Uses Gemini to draft a structured executive monthly hospital operations report.",
    modeLabel: "Live (Gemini)",
    status: "Configured",
    icon: FileBarChart,
    actionLabel: "Generate Report",
  },
  {
    id: "doc-extraction",
    title: "Document Information Extraction",
    description: "Extracts OCR text, key entities, and non-clinical workflow summaries from uploads.",
    modeLabel: "Live (Gemini)",
    status: "Configured",
    icon: FileScan,
    actionLabel: "Open Documents",
  },
  {
    id: "appointment-reminders",
    title: "Appointment Reminder Management",
    description: "Prepares reminder queues for upcoming Confirmed and Pending appointments (no SMS sent).",
    modeLabel: "Local Algorithm (Demo)",
    status: "Demo Preview",
    icon: BellRing,
    actionLabel: "Preview Queue",
  },
  {
    id: "activity-summarization",
    title: "Hospital Activity Summarization",
    description: "Uses Gemini to condense recent logs and pending workload into a concise briefing.",
    modeLabel: "Live (Gemini)",
    status: "Configured",
    icon: Activity,
    actionLabel: "Summarize Activity",
  },
];

export const AIAssistantPage: React.FC = () => {
  const {
    patients,
    doctors,
    appointments,
    invoices,
    setActivePage,
    buildHospitalSnapshot,
    addNotification,
    logActivity,
    addToast,
  } = useHospital();

  const [runningId, setRunningId] = useState<string | null>(null);
  const [resultModal, setResultModal] = useState<{
    title: string;
    subtitle: string;
    content: React.ReactNode;
  } | null>(null);

  const runAutomation = async (card: AutomationCardConfig) => {
    if (card.id === "doc-extraction") {
      setActivePage("documents");
      return;
    }

    setRunningId(card.id);
    try {
      if (card.id === "duplicate-detection") {
        const dupes = detectDuplicatePatients(patients);
        logActivity(`Ran duplicate patient scan (${dupes.length} group(s) flagged)`, "AI");
        setResultModal({
          title: "Duplicate Patient Scan Results",
          subtitle: `${patients.length} records analyzed locally · ${dupes.length} potential duplicate group(s)`,
          content:
            dupes.length === 0 ? (
              <p className="text-sm text-teal-600 dark:text-teal-400">
                No duplicate patient candidates were found in the current directory.
              </p>
            ) : (
              <div className="space-y-3">
                {dupes.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/30 p-4 text-sm"
                  >
                    <p className="font-semibold text-[#0A1D37] dark:text-white">
                      {group.reason}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {group.patients.map((p) => (
                        <li key={p.id}>
                          <span className="font-mono font-semibold">{p.id}</span> — {p.fullName} ({p.department} · {p.registrationDate})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <button
                  onClick={() => {
                    setResultModal(null);
                    setActivePage("patients");
                  }}
                  className="rounded-xl bg-[#1D5B9B] px-4 py-2 text-xs font-semibold text-white"
                >
                  Open Patient Directory to Review
                </button>
              </div>
            ),
        });
        return;
      }

      if (card.id === "payment-alerts") {
        const unpaid = invoices.filter((i) => i.status !== "Paid");
        const totalDue = unpaid.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
        if (unpaid.length > 0) {
          addNotification({
            title: "Receivables Scan Completed",
            message: `${unpaid.length} unpaid invoice(s) totaling ${formatCurrency(totalDue)} queued for follow-up.`,
            type: "AI Automation",
          });
        }
        logActivity(`Scanned receivables: ${unpaid.length} unpaid invoice(s)`, "AI");
        setResultModal({
          title: "Pending Payment Alerts",
          subtitle: `Local billing scan · Total outstanding: ${formatCurrency(totalDue)}`,
          content: (
            <div className="space-y-3 text-sm">
              {unpaid.length === 0 ? (
                <p className="text-teal-600">All invoices are settled.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {unpaid.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold">{inv.patientName}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {inv.id} · Due {inv.dueDate} · {inv.status}
                        </p>
                      </div>
                      <p className="font-mono text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatCurrency(Math.max(0, inv.totalAmount - inv.paidAmount))}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => {
                  setResultModal(null);
                  setActivePage("billing");
                }}
                className="rounded-xl bg-[#1D5B9B] px-4 py-2 text-xs font-semibold text-white"
              >
                Go to Billing & Payments
              </button>
            </div>
          ),
        });
        return;
      }

      if (card.id === "smart-scheduling") {
        const today = new Date().toISOString().slice(0, 10);
        const recommendations = doctors
          .filter((d) => d.status === "Available")
          .map((doc) => {
            const booked = appointments
              .filter((a) => a.doctorId === doc.id && a.date === today && a.status !== "Cancelled")
              .map((a) => a.time);
            const openSlots = doc.timeSlots.filter((s) => !booked.includes(s));
            return { doc, openSlots };
          });
        setResultModal({
          title: "Smart Slot Availability Recommendations",
          subtitle: `Demo scheduling optimizer for ${today}`,
          content: (
            <div className="space-y-3 text-sm">
              {recommendations.map(({ doc, openSlots }) => (
                <div key={doc.id} className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <p className="font-semibold text-[#0A1D37] dark:text-white">
                    {doc.name} <span className="text-xs font-normal text-slate-500">· {doc.department}</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-teal-700 dark:text-teal-400">
                    {openSlots.length ? openSlots.join("  ·  ") : "Fully booked today"}
                  </p>
                </div>
              ))}
            </div>
          ),
        });
        return;
      }

      if (card.id === "registration-assist") {
        const incomplete = patients.filter((p) => !p.bloodGroup || !p.address || p.address.includes("not specified"));
        setResultModal({
          title: "Registration Completeness Audit",
          subtitle: `Local demo verification across ${patients.length} patient profiles`,
          content: (
            <div className="space-y-3 text-sm">
              <p className="text-slate-600 dark:text-slate-300">
                Complete profiles: <strong>{patients.length - incomplete.length}</strong> /{" "}
                <strong>{patients.length}</strong>
              </p>
              {incomplete.length === 0 ? (
                <p className="text-teal-600">All patient profiles contain required administrative fields.</p>
              ) : (
                <ul className="list-disc pl-5 text-xs space-y-1">
                  {incomplete.map((p) => (
                    <li key={p.id}>
                      {p.fullName} ({p.id}) — missing optional metadata (blood group or verified street address).
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ),
        });
        return;
      }

      if (card.id === "appointment-reminders") {
        const upcoming = appointments.filter((a) => a.status === "Confirmed" || a.status === "Pending");
        setResultModal({
          title: "Appointment Reminder Queue (Demo Preview)",
          subtitle: "Simulated reminder drafts — no external SMS or email messages are dispatched.",
          content: (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {upcoming.map((a) => (
                <div key={a.id} className="py-2.5">
                  <p className="font-semibold text-sm text-[#0A1D37] dark:text-white">
                    {a.patientName} · {a.date} at {a.time}
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    Draft: &ldquo;Reminder for your {a.department} appointment with {a.doctorName} on {a.date} at {a.time}.&rdquo;
                  </p>
                </div>
              ))}
            </div>
          ),
        });
        return;
      }

      // Live Gemini endpoints: monthly_report or activity_summary
      const mode = card.id === "report-generation" ? "monthly_report" : "activity_summary";
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalSnapshot: buildHospitalSnapshot(),
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast({
          type: "warning",
          title: "Gemini service unavailable",
          description: data.error || "Configure the Gemini API key to execute live reports.",
        });
        return;
      }
      logActivity(`Generated ${card.title} via Gemini`, "AI");
      setResultModal({
        title: card.title,
        subtitle: `Generated live via Gemini · ${new Date().toLocaleTimeString()}`,
        content: (
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#0A1D37] dark:text-slate-100">
            {data.text}
          </div>
        ),
      });
    } catch {
      addToast({ type: "error", title: "Execution failed", description: "Unable to complete workflow." });
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
          MediAssist AI & Automation Centre
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Natural-language administrative assistant powered by Gemini, paired with interactive hospital automation workflows.
        </p>
      </div>

      {/* Full-width embedded MediAssist AI Chat */}
      <MediAssistChatWindow mode="embedded" />

      {/* 8 Automation Cards */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0A1D37] dark:text-white">
            AI Automation Centre
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Each workflow clearly indicates whether it executes live through Gemini or runs locally as a demo utility on browser data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {AUTOMATIONS.map((card) => {
            const Icon = card.icon;
            const isRunning = runningId === card.id;
            return (
              <TiltCard key={card.id} intensity={4} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-[#1D5B9B] dark:text-teal-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        card.modeLabel === "Live (Gemini)"
                          ? "text-teal-600 dark:text-teal-400"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {card.status}
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-sm font-semibold text-[#0A1D37] dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.description}
                  </p>
                  <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Mode: {card.modeLabel}
                  </p>
                </div>

                <button
                  onClick={() => void runAutomation(card)}
                  disabled={isRunning}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1D37] dark:bg-[#1D5B9B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D5B9B] dark:hover:bg-teal-600 transition-colors disabled:opacity-60"
                >
                  {isRunning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isRunning ? "Running..." : card.actionLabel}
                </button>
              </TiltCard>
            );
          })}
        </div>
      </section>

      <Modal
        open={Boolean(resultModal)}
        onClose={() => setResultModal(null)}
        title={resultModal?.title || ""}
        subtitle={resultModal?.subtitle}
        maxWidth="max-w-2xl"
      >
        {resultModal?.content}
      </Modal>
    </div>
  );
};
