import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
} from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { AVATAR_ASSETS } from "../data/seedData";
import { HospitalNotification } from "../types/hospital";
import { formatRelativeTime } from "../utils/exports";
import { ConfirmDialog } from "../components/ui/MotionPrimitives";

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    toggleNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useHospital();

  const [filter, setFilter] = useState<"All" | "Unread" | HospitalNotification["type"]>("All");

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "All") return true;
      if (filter === "Unread") return !n.read;
      return n.type === filter;
    });
  }, [filter, notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Notification Centre
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {unreadCount} unread alert(s) · Real-time activity for registrations, bookings, billing, and AI automation.
          </p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1D33] px-4 py-2 text-xs font-semibold text-[#1D5B9B] dark:text-teal-400 hover:bg-slate-50 disabled:opacity-45"
        >
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(["All", "Unread", "Patient", "Appointment", "Billing", "Alert", "AI Automation"] as const).map(
          (item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === item
                  ? "bg-[#0A1D37] text-white dark:bg-teal-600"
                  : "bg-white dark:bg-[#0C1D33] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <div className="surface-card rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-slate-500">
            <Bell className="h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm">No notifications match this filter.</p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap sm:flex-nowrap items-start justify-between gap-4 px-5 py-4 transition-colors ${
                n.read
                  ? "bg-transparent"
                  : "bg-teal-50/45 dark:bg-teal-950/20"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {n.type} · {formatRelativeTime(n.timestamp)}{" "}
                  {!n.read && <span className="font-semibold text-teal-600 dark:text-teal-400">· Unread</span>}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold text-[#0A1D37] dark:text-white">
                  {n.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {n.message}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => toggleNotificationRead(n.id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {n.read ? "Mark unread" : "Mark read"}
                </button>
                <button
                  onClick={() => deleteNotification(n.id)}
                  aria-label="Delete notification"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    addToast,
    resetDemoData,
    aiConfigured,
    checkAiStatus,
  } = useHospital();

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [checkingAi, setCheckingAi] = useState(false);

  const handleSaveNotice = () => {
    addToast({ type: "success", title: "Settings saved", description: "Preferences updated locally." });
  };

  const handleVerifyAi = async () => {
    setCheckingAi(true);
    await checkAiStatus();
    setCheckingAi(false);
    addToast({
      type: aiConfigured ? "success" : "info",
      title: "AI connection checked",
      description: "Status refreshed from backend endpoint.",
    });
  };

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage hospital details, administrator profile, theme preferences, AI behavior, and notifications.
        </p>
      </div>

      {/* Hospital Profile */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
          Hospital Profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Hospital Name
            </label>
            <input
              type="text"
              value={settings.hospitalName}
              onChange={(e) => updateSettings({ hospitalName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Registration Code
            </label>
            <input
              type="text"
              value={settings.registrationCode}
              onChange={(e) => updateSettings({ registrationCode: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={settings.hospitalPhone}
              onChange={(e) => updateSettings({ hospitalPhone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Administrative Email
            </label>
            <input
              type="email"
              value={settings.hospitalEmail}
              onChange={(e) => updateSettings({ hospitalEmail: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Address
            </label>
            <input
              type="text"
              value={settings.hospitalAddress}
              onChange={(e) => updateSettings({ hospitalAddress: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            onClick={handleSaveNotice}
            className="rounded-xl bg-[#1D5B9B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#164a80]"
          >
            Save Hospital Profile
          </button>
        </div>
      </section>

      {/* User Profile & Account Settings */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-4">
          <img
            src={AVATAR_ASSETS.admin}
            alt={settings.adminName}
            referrerPolicy="no-referrer"
            className="h-14 w-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
          />
          <div>
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Administrator Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demo local profile · Authorized to view administrative records
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={settings.adminName}
              onChange={(e) => updateSettings({ adminName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Role Title
            </label>
            <input
              type="text"
              value={settings.adminRole}
              onChange={(e) => updateSettings({ adminRole: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={settings.adminEmail}
              onChange={(e) => updateSettings({ adminEmail: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Theme & 3D Settings */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
          Appearance & 3D Experience
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Color Theme</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Clean Clinical White and Deep Navy Dark Mode.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateSettings({ theme: "light" })}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors ${
                settings.theme === "light"
                  ? "border-[#1D5B9B] bg-[#1D5B9B] text-white"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> Light
            </button>
            <button
              onClick={() => updateSettings({ theme: "dark" })}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors ${
                settings.theme === "dark"
                  ? "border-teal-500 bg-teal-600 text-white"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> Dark
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">Reduce 3D Motion & Card Tilt</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pauses continuous 3D rotation and disables pointer tilt animations.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion3D}
            onChange={(e) => updateSettings({ reducedMotion3D: e.target.checked })}
            className="h-4 w-4 rounded accent-teal-600"
          />
        </label>
      </section>

      {/* AI Behavior & Data Access Scope (No API Key Inputs) */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              MediAssist AI Configuration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure response style and authorized hospital record scopes for server-side Gemini integration.
            </p>
          </div>
          <button
            onClick={() => void handleVerifyAi()}
            disabled={checkingAi}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingAi ? "animate-spin" : ""}`} />
            Check connection
          </button>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/80 dark:bg-[#081526] px-4 py-3 text-xs">
          {aiConfigured ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span className="text-slate-700 dark:text-slate-200">
                Server-side Gemini integration is active and connected.
              </span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="text-slate-700 dark:text-slate-200">
                AI Assistant configuration is incomplete. Please configure the Gemini API key in the server environment secrets.
              </span>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Response Style
            </label>
            <select
              value={settings.aiResponseTone}
              onChange={(e) =>
                updateSettings({ aiResponseTone: e.target.value as "concise" | "detailed" })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            >
              <option value="concise">Concise Executive Bullets</option>
              <option value="detailed">Detailed Administrative Summaries</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Reasoning Depth
            </label>
            <select
              value={settings.aiReasoningDepth}
              onChange={(e) =>
                updateSettings({
                  aiReasoningDepth: e.target.value as "minimal" | "low" | "medium",
                })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            >
              <option value="minimal">Fast (Minimal)</option>
              <option value="low">Balanced (Low)</option>
              <option value="medium">Thorough (Medium)</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            Authorized Data Modules for MediAssist AI
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {(
              [
                ["patients", "Patient Directory"],
                ["doctors", "Doctor Rosters"],
                ["appointments", "Appointments"],
                ["billing", "Billing & Invoices"],
                ["tasks", "Admin Tasks"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.aiAuthorizedModules[key]}
                  onChange={(e) =>
                    updateSettings({
                      aiAuthorizedModules: {
                        ...settings.aiAuthorizedModules,
                        [key]: e.target.checked,
                      },
                    })
                  }
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Notification Preferences & Reset */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
          Notification Preferences
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {(
            [
              ["newPatients", "New patient registration alerts"],
              ["appointments", "New appointment bookings"],
              ["cancellations", "Appointment cancellation alerts"],
              ["pendingPayments", "Pending invoice notifications"],
              ["aiUpdates", "AI automation updates"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.notificationsPrefs[key]}
                onChange={(e) =>
                  updateSettings({
                    notificationsPrefs: {
                      ...settings.notificationsPrefs,
                      [key]: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 rounded accent-teal-600"
              />
              <span className="text-slate-700 dark:text-slate-200">{label}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
          <div>
            <p className="text-sm font-medium text-[#0A1D37] dark:text-white">Reset Demo Data</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Restore the initial sample hospital dataset in local browser storage.
            </p>
          </div>
          <button
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-900 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset All Demo Data"
        description="This will restore the default sample patients, doctors, appointments, invoices, documents, and chat history."
        confirmLabel="Restore Defaults"
      />
    </div>
  );
};
