import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, FileSpreadsheet } from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { MONTHLY_REVENUE_SERIES, REGISTRATION_TREND_SERIES } from "../data/seedData";
import { downloadCSV, downloadHospitalReportPDF, formatCurrency } from "../utils/exports";

const PIE_COLORS = ["#0D9488", "#1D5B9B", "#06B6D4", "#D97706", "#DC2626"];

export const ReportsPage: React.FC = () => {
  const { patients, doctors, appointments, invoices, settings, addToast } = useHospital();
  const [range, setRange] = useState<"30d" | "90d" | "6m" | "all">("6m");

  const isDark = settings.theme === "dark";
  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)";

  const rangeLabel =
    range === "30d" ? "Last 30 Days" : range === "90d" ? "Last 90 Days" : range === "6m" ? "Last 6 Months" : "All Records";

  const filteredRevenueSeries = useMemo(() => {
    if (range === "30d") return MONTHLY_REVENUE_SERIES.slice(-2);
    if (range === "90d") return MONTHLY_REVENUE_SERIES.slice(-3);
    return MONTHLY_REVENUE_SERIES;
  }, [range]);

  const apptStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    appointments.forEach((a) => counts.set(a.status, (counts.get(a.status) || 0) + 1));
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [appointments]);

  const deptPerformance = useMemo(() => {
    const map = new Map<string, { department: string; patients: number; appointments: number; revenue: number }>();
    patients.forEach((p) => {
      const curr = map.get(p.department) || { department: p.department, patients: 0, appointments: 0, revenue: 0 };
      curr.patients += 1;
      map.set(p.department, curr);
    });
    appointments.forEach((a) => {
      const curr = map.get(a.department) || { department: a.department, patients: 0, appointments: 0, revenue: 0 };
      curr.appointments += 1;
      map.set(a.department, curr);
    });
    invoices.forEach((i) => {
      const curr = map.get(i.department) || { department: i.department, patients: 0, appointments: 0, revenue: 0 };
      curr.revenue += i.paidAmount;
      map.set(i.department, curr);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [appointments, invoices, patients]);

  const handleExportPDF = () => {
    downloadHospitalReportPDF({
      settings,
      dateRangeLabel: rangeLabel,
      patients,
      doctors,
      appointments,
      invoices,
    });
    addToast({ type: "success", title: "PDF report exported", description: rangeLabel });
  };

  const handleExportCSV = () => {
    downloadCSV(
      `hospital_department_report_${new Date().toISOString().slice(0, 10)}.csv`,
      ["Department", "Patients", "Appointments", "Collected Revenue (USD)"],
      deptPerformance.map((d) => [d.department, d.patients, d.appointments, d.revenue.toFixed(2)])
    );
    addToast({ type: "success", title: "CSV report downloaded" });
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Hospital operational metrics, department performance, and exportable PDF/CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            {(
              [
                { id: "30d", label: "30D" },
                { id: "90d", label: "90D" },
                { id: "6m", label: "6M" },
                { id: "all", label: "All" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  range === opt.id
                    ? "bg-white dark:bg-[#0C1D33] text-[#0A1D37] dark:text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1D33] px-3.5 py-2 text-xs font-semibold text-[#0A1D37] dark:text-white hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-teal-600" />
            Export CSV
          </button>
          <button
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            <Download className="h-4 w-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold mb-1">Revenue Analytics ({rangeLabel})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Sample historical baseline · Monthly collected vs pending receivables
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredRevenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0)} />
                <Area type="monotone" dataKey="revenue" name="Collected" stroke="#0D9488" fill="#0D9488" fillOpacity={0.2} strokeWidth={2.2} />
                <Area type="monotone" dataKey="pending" name="Pending" stroke="#1D5B9B" fill="#1D5B9B" fillOpacity={0.14} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold mb-1">Appointment Status Distribution</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Live breakdown across {appointments.length} scheduled appointments
          </p>
          <div className="h-[260px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={apptStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {apptStatusData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-slate-600 dark:text-slate-300 mt-2">
            {apptStatusData.map((item, i) => (
              <span key={item.name} className="inline-flex items-center gap-1.5 tabular-nums">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                {item.name}: <strong>{item.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-2">
          <h2 className="font-display text-base font-semibold mb-1">Patient Intake vs Follow-Up Trends</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Sample historical baseline · Monthly outpatient registration volume
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={REGISTRATION_TREND_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="newPatients" name="New Registrations" fill="#1D5B9B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="followUps" name="Follow-Up Visits" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Performance Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="border-b border-slate-200/80 dark:border-slate-800 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
            Department Performance Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#09182C] text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5 text-right">Patients</th>
                <th className="py-3 px-5 text-right">Appointments</th>
                <th className="py-3 px-5 text-right">Collected Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {deptPerformance.map((row) => (
                <tr key={row.department} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-5 font-medium text-[#0A1D37] dark:text-white">{row.department}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums">{row.patients}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums">{row.appointments}</td>
                  <td className="py-3 px-5 text-right font-mono font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                    {formatCurrency(row.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
