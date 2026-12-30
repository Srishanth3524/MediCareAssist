import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Plus,
  Search,
  XCircle,
} from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { getTodayISO, STANDARD_TIME_SLOTS } from "../data/seedData";
import { Appointment, AppointmentStatus } from "../types/hospital";
import { ConfirmDialog, Modal } from "../components/ui/MotionPrimitives";

export const AppointmentsPage: React.FC = () => {
  const {
    appointments,
    patients,
    doctors,
    addAppointment,
    updateAppointment,
    updateAppointmentStatus,
    checkDoubleBooking,
  } = useHospital();

  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [bookOpen, setBookOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const [form, setForm] = useState({
    patientId: patients[0]?.id || "",
    doctorId: doctors[0]?.id || "",
    date: getTodayISO(),
    time: "10:00 AM",
    reason: "",
    status: "Confirmed" as AppointmentStatus,
  });
  const [formError, setFormError] = useState("");

  const [reschedForm, setReschedForm] = useState({ date: "", time: "" });
  const [reschedError, setReschedError] = useState("");

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === form.doctorId),
    [doctors, form.doctorId]
  );

  const liveConflict = useMemo(() => {
    if (!form.doctorId || !form.date || !form.time) return undefined;
    return checkDoubleBooking(form.doctorId, form.date, form.time);
  }, [checkDoubleBooking, form.date, form.doctorId, form.time]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchQ =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctorName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q);
      const matchStatus = statusFilter === "All" || a.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [appointments, search, statusFilter]);

  const selectedDateAppts = useMemo(
    () =>
      filtered
        .filter((a) => a.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [filtered, selectedDate]
  );

  // Build calendar cells
  const calendarCells = useMemo(() => {
    const firstDay = new Date(calendarCursor.year, calendarCursor.month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(calendarCursor.year, calendarCursor.month + 1, 0).getDate();
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: `pad-${i}`, day: 0, inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(calendarCursor.month + 1).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      cells.push({ iso: `${calendarCursor.year}-${mm}-${dd}`, day, inMonth: true });
    }
    return cells;
  }, [calendarCursor]);

  const monthLabel = new Date(calendarCursor.year, calendarCursor.month, 1).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" }
  );

  const openBookModal = (presetDate?: string) => {
    setForm({
      patientId: patients[0]?.id || "",
      doctorId: doctors[0]?.id || "",
      date: presetDate || selectedDate,
      time: doctors[0]?.timeSlots[0] || "10:00 AM",
      reason: "",
      status: "Confirmed",
    });
    setFormError("");
    setBookOpen(true);
  };

  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === form.patientId);
    const doctor = doctors.find((d) => d.id === form.doctorId);
    if (!patient || !doctor) return setFormError("Select both a patient and a doctor.");
    if (!form.date || !form.time) return setFormError("Select a valid date and time slot.");

    const result = addAppointment({
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: doctor.id,
      doctorName: doctor.name,
      department: doctor.department,
      date: form.date,
      time: form.time,
      status: form.status,
      reason: form.reason.trim() || "Scheduled outpatient consultation",
    });

    if (!result.ok) {
      setFormError(result.error || "Selected time slot is unavailable.");
      return;
    }
    setSelectedDate(form.date);
    setBookOpen(false);
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const result = updateAppointment({
      ...rescheduleTarget,
      date: reschedForm.date,
      time: reschedForm.time,
      status: "Confirmed",
    });
    if (!result.ok) {
      setReschedError(result.error || "Slot unavailable.");
      return;
    }
    setSelectedDate(reschedForm.date);
    setRescheduleTarget(null);
  };

  const statusColor = (status: AppointmentStatus) =>
    status === "Confirmed"
      ? "text-teal-600 dark:text-teal-400"
      : status === "Completed"
        ? "text-[#1D5B9B] dark:text-sky-400"
        : status === "Pending"
          ? "text-amber-600 dark:text-amber-400"
          : "text-rose-600 dark:text-rose-400";

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Appointment Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Interactive scheduling calendar with real-time doctor availability & double-booking prevention.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1">
            <button
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "calendar"
                  ? "bg-white dark:bg-[#0C1D33] text-[#0A1D37] dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === "list"
                  ? "bg-white dark:bg-[#0C1D33] text-[#0A1D37] dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
          <button
            onClick={() => openBookModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Book Appointment
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient, doctor, department, or ID..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm focus:border-[#1D5B9B] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["All", "Pending", "Confirmed", "Completed", "Cancelled"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? "bg-[#0A1D37] text-white dark:bg-teal-600"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "calendar" ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Monthly Calendar Grid */}
          <div className="xl:col-span-7 surface-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#0A1D37] dark:text-white">
                {monthLabel}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    setCalendarCursor((c) =>
                      c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }
                    )
                  }
                  aria-label="Previous month"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    const now = new Date();
                    setCalendarCursor({ year: now.getFullYear(), month: now.getMonth() });
                    setSelectedDate(getTodayISO());
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Today
                </button>
                <button
                  onClick={() =>
                    setCalendarCursor((c) =>
                      c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }
                    )
                  }
                  aria-label="Next month"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                if (!cell.inMonth) return <div key={cell.iso} className="h-16 sm:h-20" />;
                const count = filtered.filter((a) => a.date === cell.iso).length;
                const isSelected = cell.iso === selectedDate;
                const isToday = cell.iso === getTodayISO();

                return (
                  <button
                    key={cell.iso}
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`flex h-16 sm:h-20 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all ${
                      isSelected
                        ? "border-[#1D5B9B] bg-[#1D5B9B] text-white dark:border-teal-500 dark:bg-teal-600"
                        : isToday
                          ? "border-teal-500/70 bg-teal-50/60 dark:bg-teal-950/30"
                          : "border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <span className="font-mono text-xs font-semibold tabular-nums">{cell.day}</span>
                    {count > 0 && (
                      <span
                        className={`text-[10px] sm:text-[11px] font-medium tabular-nums ${
                          isSelected ? "text-teal-100" : "text-[#1D5B9B] dark:text-teal-400"
                        }`}
                      >
                        {count} visit{count > 1 ? "s" : ""}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Schedule Panel */}
          <div className="xl:col-span-5 surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white">
                  Schedule for <span className="font-mono">{selectedDate}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {selectedDateAppts.length} appointment(s)
                </p>
              </div>
              <button
                onClick={() => openBookModal(selectedDate)}
                className="text-xs font-semibold text-[#1D5B9B] dark:text-teal-400 hover:underline"
              >
                + Add slot
              </button>
            </div>

            {selectedDateAppts.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No appointments scheduled for this date. Click &ldquo;+ Add slot&rdquo; to book one.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedDateAppts.map((apt) => (
                  <div key={apt.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-[#0A1D37] dark:text-white">
                          {apt.patientName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {apt.doctorName} · {apt.department}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs font-semibold tabular-nums flex items-center gap-1 justify-end">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {apt.time}
                        </p>
                        <p className={`text-xs font-medium ${statusColor(apt.status)}`}>
                          {apt.status}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{apt.reason}</p>
                    {apt.status !== "Cancelled" && apt.status !== "Completed" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {apt.status === "Pending" && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, "Confirmed")}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-100"
                          >
                            <Check className="h-3 w-3" /> Confirm
                          </button>
                        )}
                        <button
                          onClick={() => updateAppointmentStatus(apt.id, "Completed")}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-[#1D5B9B] dark:text-sky-300 hover:bg-slate-200"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => {
                            setRescheduleTarget(apt);
                            setReschedForm({ date: apt.date, time: apt.time });
                            setReschedError("");
                          }}
                          className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                        >
                          Reschedule
                        </button>
                        <button
                          onClick={() => setCancelTarget(apt)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#09182C] text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Patient</th>
                  <th className="py-3.5 px-4">Doctor</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-[#1D5B9B] dark:text-teal-400">
                      {apt.id}
                    </td>
                    <td className="py-3 px-4 font-medium">{apt.patientName}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{apt.doctorName}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{apt.department}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {apt.date} · {apt.time}
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold ${statusColor(apt.status)}`}>
                      {apt.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      {apt.status !== "Cancelled" && apt.status !== "Completed" && (
                        <>
                          <button
                            onClick={() => {
                              setRescheduleTarget(apt);
                              setReschedForm({ date: apt.date, time: apt.time });
                              setReschedError("");
                            }}
                            className="text-xs font-medium text-[#1D5B9B] dark:text-teal-400 hover:underline"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => setCancelTarget(apt)}
                            className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Book Appointment Modal */}
      <Modal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title="Book New Appointment"
        subtitle="Automatically checks doctor schedules and prevents double bookings."
      >
        <form onSubmit={handleBookSubmit} className="space-y-4">
          {formError && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Patient
              </label>
              <select
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Doctor
              </label>
              <select
                value={form.doctorId}
                onChange={(e) => {
                  const doc = doctors.find((d) => d.id === e.target.value);
                  setForm({
                    ...form,
                    doctorId: e.target.value,
                    time: doc?.timeSlots[0] || "10:00 AM",
                  });
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.department}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Time Slot
              </label>
              <select
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 font-mono text-sm"
              >
                {(selectedDoctor?.timeSlots || STANDARD_TIME_SLOTS).map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                    {checkDoubleBooking(form.doctorId, form.date, slot) ? " (Booked)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {liveConflict && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Double-booking detected: {liveConflict.doctorName} is already booked with{" "}
                {liveConflict.patientName} at {liveConflict.time}. Select another slot.
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Initial Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as AppointmentStatus })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Visit Reason (Administrative)
            </label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="e.g., Outpatient consultation, follow-up review"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBookOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(liveConflict)}
              className="rounded-xl bg-[#1D5B9B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164a80] disabled:opacity-45"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.patientName} with ${rescheduleTarget.doctorName}`
            : ""
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          {reschedError && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {reschedError}
            </p>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              New Date
            </label>
            <input
              type="date"
              value={reschedForm.date}
              onChange={(e) => setReschedForm({ ...reschedForm, date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              New Time Slot
            </label>
            <select
              value={reschedForm.time}
              onChange={(e) => setReschedForm({ ...reschedForm, time: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 font-mono text-sm"
            >
              {STANDARD_TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>{slot}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D5B9B] px-5 py-2 text-sm font-semibold text-white"
            >
              Save New Slot
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && updateAppointmentStatus(cancelTarget.id, "Cancelled")}
        title="Cancel Appointment"
        description={`Cancel appointment ${cancelTarget?.id} for ${cancelTarget?.patientName} on ${cancelTarget?.date} at ${cancelTarget?.time}?`}
        confirmLabel="Cancel Appointment"
      />
    </div>
  );
};
