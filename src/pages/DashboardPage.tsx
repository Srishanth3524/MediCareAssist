import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckSquare,
  CreditCard,
  Plus,
  RefreshCw,
  Square,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import {
  getTodayISO,
  MONTHLY_REVENUE_SERIES,
  REGISTRATION_TREND_SERIES,
  WEEKLY_APPOINTMENTS_SERIES,
} from "../data/seedData";
import { formatCurrency, formatRelativeTime } from "../utils/exports";
import { MedicalCrossHero3D } from "../components/three/MedicalCrossHero3D";
import { AnimatedCounter, TiltCard } from "../components/ui/MotionPrimitives";

export const DashboardPage: React.FC = () => {
  const {
    patients,
    doctors,
    appointments,
    invoices,
    activities,
    tasks,
    insights,
    setInsights,
    toggleTask,
    addTask,
    setActivePage,
    setChatOpen,
    settings,
    buildHospitalSnapshot,
    addToast,
  } = useHospital();

  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const today = getTodayISO();
  const isDark = settings.theme === "dark";

  const metrics = useMemo(() => {
    const todayAppts = appointments.filter((a) => a.date === today).length;
    const pendingAppts = appointments.filter((a) => a.status === "Pending").length;
    const totalRevenue = invoices.reduce((s, inv) => s + inv.paidAmount, 0);
    const pendingPayments = invoices.reduce(
      (s, inv) => s + Math.max(0, inv.totalAmount - inv.paidAmount),
      0
    );
    return {
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      todayAppts,
      pendingAppts,
      totalRevenue,
      pendingPayments,
    };
  }, [appointments, doctors.length, invoices, patients.length, today]);

  const departmentStats = useMemo(() => {
    const map = new Map<string, number>();
    patients.forEach((p) => {
      map.set(p.department, (map.get(p.department) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([department, count]) => ({ department, patients: count }))
      .sort((a, b) => b.patients - a.patients);
  }, [patients]);

  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.status === "Confirmed" || a.status === "Pending")
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, 5),
    [appointments]
  );

  const recentPatients = useMemo(() => patients.slice(0, 5), [patients]);

  const handleRefreshInsights = async () => {
    setRefreshingInsights(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalSnapshot: buildHospitalSnapshot(),
          mode: "dashboard_insights",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast({
          type: "warning",
          title: "Insights unavailable",
          description: data.error || "Could not refresh AI insights.",
        });
        return;
      }
      if (Array.isArray(data.insights) && data.insights.length > 0) {
        setInsights(data.insights);
        addToast({ type: "success", title: "AI insights updated", description: "Refreshed using live hospital records." });
      }
    } catch {
      addToast({ type: "error", title: "Connection issue", description: "Unable to reach AI insights endpoint." });
    } finally {
      setRefreshingInsights(false);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    addTask({
      title: trimmed,
      category: "Administration",
      priority: "Medium",
      dueDate: today,
      completed: false,
    });
    setNewTaskTitle("");
  };

  const kpiCards = [
    {
      label: "Total Patients",
      value: metrics.totalPatients,
      sub: "Active directory records",
      icon: Users,
      accent: "text-[#1D5B9B] dark:text-sky-400",
      page: "patients" as const,
      isCurrency: false,
    },
    {
      label: "Total Doctors",
      value: metrics.totalDoctors,
      sub: `${doctors.filter((d) => d.status === "Available").length} currently available`,
      icon: Stethoscope,
      accent: "text-teal-600 dark:text-teal-400",
      page: "doctors" as const,
      isCurrency: false,
    },
    {
      label: "Today's Appointments",
      value: metrics.todayAppts,
      sub: `Scheduled for ${today}`,
      icon: CalendarClock,
      accent: "text-cyan-600 dark:text-cyan-400",
      page: "appointments" as const,
      isCurrency: false,
    },
    {
      label: "Pending Appointments",
      value: metrics.pendingAppts,
      sub: "Awaiting confirmation",
      icon: CalendarClock,
      accent: "text-amber-600 dark:text-amber-400",
      page: "appointments" as const,
      isCurrency: false,
    },
    {
      label: "Total Revenue",
      value: metrics.totalRevenue,
      sub: "Collected from invoices",
      icon: Wallet,
      accent: "text-teal-600 dark:text-teal-400",
      page: "billing" as const,
      isCurrency: true,
    },
    {
      label: "Pending Payments",
      value: metrics.pendingPayments,
      sub: `${invoices.filter((i) => i.status !== "Paid").length} unpaid or partial`,
      icon: CreditCard,
      accent: "text-rose-600 dark:text-rose-400",
      page: "billing" as const,
      isCurrency: true,
    },
  ];

  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)";
  const tooltipStyle = {
    backgroundColor: isDark ? "#0C1D33" : "#FFFFFF",
    borderColor: isDark ? "#334155" : "#E2E8F0",
    borderRadius: "10px",
    fontSize: "12px",
    color: isDark ? "#F1F5F9" : "#0A1D37",
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner with Real Interactive 3D Rotating Medical Cross */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A1D37] via-[#11315B] to-[#0B4F6C] text-white shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center p-6 sm:p-8 lg:p-10 z-10">
            <p className="text-xs font-medium tracking-wide text-teal-200">
              {settings.hospitalName} · Administrative Operations
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
              Good Morning, Administrator
            </h1>
            <p className="mt-2.5 max-w-xl text-sm sm:text-base text-slate-200/90 leading-relaxed">
              Welcome to your Intelligent Healthcare Administration Dashboard. Monitor live scheduling,
              patient directories, billing collections, and MediAssist AI insights in one unified workspace.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setActivePage("appointments")}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-[#061121] hover:bg-teal-400 transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarClock className="h-4 w-4" />
                Manage Appointments
              </button>
              <button
                onClick={() => setChatOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="h-4 w-4 text-teal-200" />
                Open MediAssist AI
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-[300px]">
            <MedicalCrossHero3D
              isDark={true}
              reducedMotion={settings.reducedMotion3D}
              className="h-full w-full"
            />
            <span className="pointer-events-none absolute bottom-3 right-4 text-[11px] text-slate-300/80">
              Move pointer to tilt 3D emblem
            </span>
          </div>
        </div>
      </section>

      {/* 6 Animated KPI Tilt Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <TiltCard
              key={card.label}
              onClick={() => setActivePage(card.page)}
              className="p-5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                  <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
                    {card.isCurrency ? (
                      <AnimatedCounter value={card.value} prefix="$" decimals={2} />
                    ) : (
                      <AnimatedCounter value={card.value} />
                    )}
                  </p>
                </div>
                <Icon className={`h-5 w-5 shrink-0 ${card.accent}`} />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                <span>{card.sub}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </div>
            </TiltCard>
          );
        })}
      </section>

      {/* Interactive Recharts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
                Weekly Appointment Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sample historical baseline · Confirmed vs pending vs completed
              </p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_APPOINTMENTS_SERIES} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="confirmed" name="Confirmed" fill="#1D5B9B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Monthly Revenue Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sample historical baseline · Collected revenue vs pending receivables (USD)
            </p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_REVENUE_SERIES} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1D5B9B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1D5B9B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(val) => formatCurrency(Number(val) || 0)} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0D9488" strokeWidth={2.2} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="pending" name="Pending" stroke="#1D5B9B" strokeWidth={2} fill="url(#pendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Patient Registration Trends
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sample historical baseline · New intakes vs returning follow-ups
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={REGISTRATION_TREND_SERIES} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="newPatients" name="New Patients" stroke="#1D5B9B" strokeWidth={2.4} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="followUps" name="Follow-Ups" stroke="#0D9488" strokeWidth={2.4} dot={{ r: 3.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Department-wise Patient Statistics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live breakdown from your active patient directory ({patients.length} total)
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} layout="vertical" margin={{ top: 4, right: 16, left: 24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" stroke={axisColor} fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="department" stroke={axisColor} fontSize={11.5} width={96} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="patients" name="Patients" fill="#1D5B9B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* AI-Generated Insights Panel */}
      <section className="surface-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0A1D37] dark:text-white">
              AI-Generated Administrative Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Synthesized operational recommendations from hospital records (administrative only, non-clinical)
            </p>
          </div>
          <button
            onClick={handleRefreshInsights}
            disabled={refreshingInsights}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#1D5B9B] dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingInsights ? "animate-spin" : ""}`} />
            {refreshingInsights ? "Analyzing..." : "Refresh with Gemini"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {insights.map((ins, i) => (
            <div
              key={`${ins.title}-${i}`}
              className="border-t border-slate-200/80 dark:border-slate-800 pt-3.5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ins.category} <span aria-hidden="true">·</span>{" "}
                  <span
                    className={
                      ins.priority === "High"
                        ? "font-medium text-rose-600 dark:text-rose-400"
                        : ins.priority === "Medium"
                          ? "font-medium text-amber-600 dark:text-amber-400"
                          : "font-medium text-teal-600 dark:text-teal-400"
                    }
                  >
                    {ins.priority} priority
                  </span>
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-[#0A1D37] dark:text-white leading-snug">
                  {ins.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ins.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Operational Lists Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Upcoming Appointments */}
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Upcoming Appointments
            </h2>
            <button
              onClick={() => setActivePage("appointments")}
              className="text-xs font-medium text-[#1D5B9B] dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              View calendar
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingAppointments.map((apt) => (
              <div key={apt.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0A1D37] dark:text-white">
                    {apt.patientName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {apt.doctorName} · {apt.department}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xs tabular-nums text-[#0A1D37] dark:text-slate-200">
                    {apt.date} · {apt.time}
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      apt.status === "Confirmed"
                        ? "text-teal-600 dark:text-teal-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {apt.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Patient Registrations */}
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Recent Patient Registrations
            </h2>
            <button
              onClick={() => setActivePage("patients")}
              className="text-xs font-medium text-[#1D5B9B] dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              Manage patients
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentPatients.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0A1D37] dark:text-white">
                    {p.fullName}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{p.id}</span> · {p.department}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {p.registrationDate}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Administrative Tasks */}
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Pending Administrative Tasks
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {tasks.filter((t) => !t.completed).length} open
            </span>
          </div>

          <form onSubmit={handleAddTask} className="mb-3 flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add administrative task..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] px-3 py-2 text-xs text-[#0A1D37] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D5B9B] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#0A1D37] dark:bg-teal-600 px-3 py-2 text-xs font-medium text-white hover:bg-[#1D5B9B] dark:hover:bg-teal-500 transition-colors shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[260px] overflow-y-auto">
            {tasks.map((task) => (
              <button
                key={task.id}
                onClick={() => toggleTask(task.id)}
                className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-1.5 transition-colors"
              >
                {task.completed ? (
                  <CheckSquare className="h-4 w-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${
                      task.completed
                        ? "line-through text-slate-400 dark:text-slate-500"
                        : "text-[#0A1D37] dark:text-slate-100"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {task.category} · Due {task.dueDate} · {task.priority}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
              Recent Activities
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Live log</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[305px] overflow-y-auto">
            {activities.slice(0, 7).map((act) => (
              <div key={act.id} className="py-2.5">
                <p className="text-sm text-[#0A1D37] dark:text-slate-100">{act.action}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {act.actor} · {act.category} · {formatRelativeTime(act.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
