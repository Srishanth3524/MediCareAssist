import React, { useMemo, useState } from "react";
import { Calendar, Edit2, Mail, Phone, Plus, Search, Trash2, UserCheck } from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { DEPARTMENTS, STANDARD_DAYS, STANDARD_TIME_SLOTS } from "../data/seedData";
import { DepartmentName, Doctor } from "../types/hospital";
import { ConfirmDialog, Modal, TiltCard } from "../components/ui/MotionPrimitives";

export const DoctorsPage: React.FC = () => {
  const { doctors, addDoctor, updateDoctor, deleteDoctor, appointments } = useHospital();

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [availabilityTarget, setAvailabilityTarget] = useState<Doctor | null>(null);
  const [profileTarget, setProfileTarget] = useState<Doctor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);

  const [form, setForm] = useState<{
    name: string;
    specialization: string;
    department: DepartmentName;
    contact: string;
    email: string;
    status: Doctor["status"];
    experienceYears: string;
    consultationFee: string;
    availableDays: string[];
    timeSlots: string[];
  }>({
    name: "",
    specialization: "",
    department: "Cardiology",
    contact: "",
    email: "",
    status: "Available",
    experienceYears: "8",
    consultationFee: "180",
    availableDays: ["Mon", "Wed", "Fri"],
    timeSlots: ["09:00 AM", "10:00 AM", "02:00 PM"],
  });
  const [formError, setFormError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q);
      const matchDept = deptFilter === "All" || d.department === deptFilter;
      return matchQ && matchDept;
    });
  }, [deptFilter, doctors, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: "",
      specialization: "",
      department: "General Medicine",
      contact: "",
      email: "",
      status: "Available",
      experienceYears: "10",
      consultationFee: "180",
      availableDays: ["Mon", "Tue", "Thu", "Fri"],
      timeSlots: ["09:30 AM", "10:30 AM", "02:00 PM", "03:30 PM"],
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (d: Doctor) => {
    setEditing(d);
    setForm({
      name: d.name,
      specialization: d.specialization,
      department: d.department,
      contact: d.contact,
      email: d.email,
      status: d.status,
      experienceYears: String(d.experienceYears),
      consultationFee: String(d.consultationFee),
      availableDays: d.availableDays,
      timeSlots: d.timeSlots,
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormError("Doctor name is required.");
    if (!form.specialization.trim()) return setFormError("Specialization is required.");
    if (!form.contact.trim()) return setFormError("Contact phone is required.");

    const payload = {
      name: form.name.trim(),
      specialization: form.specialization.trim(),
      department: form.department,
      contact: form.contact.trim(),
      email: form.email.trim() || `${form.name.toLowerCase().replace(/[^a-z]/g, "")}@aureliamedical.org`,
      status: form.status,
      experienceYears: Math.max(1, Number(form.experienceYears) || 1),
      consultationFee: Math.max(0, Number(form.consultationFee) || 150),
      availableDays: form.availableDays.length ? form.availableDays : ["Mon", "Wed", "Fri"],
      timeSlots: form.timeSlots.length ? form.timeSlots : ["09:00 AM", "11:00 AM", "02:00 PM"],
    };

    if (editing) {
      updateDoctor({ ...editing, ...payload });
    } else {
      addDoctor(payload);
    }
    setFormOpen(false);
  };

  const toggleDayOnAvailability = (day: string) => {
    if (!availabilityTarget) return;
    const exists = availabilityTarget.availableDays.includes(day);
    const next = exists
      ? availabilityTarget.availableDays.filter((d) => d !== day)
      : [...availabilityTarget.availableDays, day];
    setAvailabilityTarget({ ...availabilityTarget, availableDays: next });
  };

  const toggleSlotOnAvailability = (slot: string) => {
    if (!availabilityTarget) return;
    const exists = availabilityTarget.timeSlots.includes(slot);
    const next = exists
      ? availabilityTarget.timeSlots.filter((s) => s !== slot)
      : [...availabilityTarget.timeSlots, slot];
    setAvailabilityTarget({ ...availabilityTarget, timeSlots: next });
  };

  const getInitials = (name: string) =>
    name
      .replace(/^Dr\.\s*/i, "")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Doctor Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {doctors.length} physicians across {new Set(doctors.map((d) => d.department)).size} departments · Manage schedules and slots.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Doctor
        </button>
      </div>

      {/* Filters */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors by name, ID, or specialization..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm focus:border-[#1D5B9B] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", ...Array.from(new Set(doctors.map((d) => d.department)))].map((dept) => (
            <button
              key={dept}
              onClick={() => setDeptFilter(dept)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                deptFilter === dept
                  ? "bg-[#0A1D37] text-white dark:bg-teal-600"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Doctor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((doc) => (
          <TiltCard key={doc.id} intensity={4} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start gap-4">
                {doc.avatarUrl ? (
                  <img
                    src={doc.avatarUrl}
                    alt={doc.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D5B9B] to-[#0D9488] font-display text-base font-bold text-white">
                    {getInitials(doc.name)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {doc.id} · {doc.department}
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-semibold text-[#0A1D37] dark:text-white truncate">
                    {doc.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {doc.specialization}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                <p className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Status</span>
                  <span
                    className={`font-semibold ${
                      doc.status === "Available"
                        ? "text-teal-600 dark:text-teal-400"
                        : doc.status === "On Leave"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {doc.status}
                  </span>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Available Days</span>
                  <span className="font-medium text-right">{doc.availableDays.join(", ")}</span>
                </p>
                <p className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Time Slots</span>
                  <span className="tabular-nums font-medium">{doc.timeSlots.length} daily slots</span>
                </p>
                <p className="flex items-center gap-2 text-slate-500 dark:text-slate-400 pt-1">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono">{doc.contact}</span>
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAvailabilityTarget(doc)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F4F7FB] dark:bg-[#102744] px-2.5 py-1.5 text-xs font-medium text-[#1D5B9B] dark:text-teal-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Availability
                </button>
                <button
                  onClick={() => setProfileTarget(doc)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Profile
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEdit(doc)}
                  aria-label={`Edit ${doc.name}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1D5B9B] dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget(doc)}
                  aria-label={`Remove ${doc.name}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </TiltCard>
        ))}
      </div>

      {/* Add / Edit Doctor Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Doctor Profile" : "Add New Doctor"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Doctor Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Alex Morgan"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Specialization *
              </label>
              <input
                type="text"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                placeholder="e.g., Interventional Cardiology"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value as DepartmentName })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Current Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Doctor["status"] })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                <option value="Available">Available</option>
                <option value="In Surgery">In Surgery</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Contact Number *
              </label>
              <input
                type="text"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="+1 (512) 555-0299"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="doctor@aureliamedical.org"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={1}
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Consultation Fee (USD)
              </label>
              <input
                type="number"
                min={0}
                value={form.consultationFee}
                onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D5B9B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164a80]"
            >
              {editing ? "Save Changes" : "Add Doctor"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Availability Modal */}
      <Modal
        open={Boolean(availabilityTarget)}
        onClose={() => setAvailabilityTarget(null)}
        title={`Manage Availability — ${availabilityTarget?.name || ""}`}
        subtitle="Select active clinic days and bookable appointment time slots."
      >
        {availabilityTarget && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Available Days
              </p>
              <div className="flex flex-wrap gap-2">
                {STANDARD_DAYS.map((day) => {
                  const active = availabilityTarget.availableDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDayOnAvailability(day)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#1D5B9B] text-white dark:bg-teal-600"
                          : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Available Time Slots
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {STANDARD_TIME_SLOTS.map((slot) => {
                  const active = availabilityTarget.timeSlots.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleSlotOnAvailability(slot)}
                      className={`rounded-lg px-2 py-2 font-mono text-xs font-medium transition-colors ${
                        active
                          ? "bg-teal-600 text-white"
                          : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setAvailabilityTarget(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateDoctor(availabilityTarget);
                  setAvailabilityTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1D37] dark:bg-teal-600 px-5 py-2 text-sm font-semibold text-white"
              >
                <UserCheck className="h-4 w-4" />
                Save Schedule
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Doctor Profile Modal */}
      <Modal
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        title={profileTarget?.name || ""}
        subtitle={profileTarget ? `${profileTarget.specialization} · ${profileTarget.department}` : ""}
      >
        {profileTarget && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs text-slate-500">Doctor ID</p>
                <p className="font-mono font-medium">{profileTarget.id}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="font-medium tabular-nums">{profileTarget.experienceYears} years</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Consultation Fee</p>
                <p className="font-mono font-medium tabular-nums">${profileTarget.consultationFee}.00</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Scheduled Visits</p>
                <p className="font-medium tabular-nums">
                  {appointments.filter((a) => a.doctorId === profileTarget.id).length} appointments
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{profileTarget.email}</p>
              <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{profileTarget.contact}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1.5">Active Time Slots</p>
              <p className="font-mono text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {profileTarget.availableDays.join(", ")}  ·  {profileTarget.timeSlots.join(" / ")}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteDoctor(deleteTarget.id)}
        title="Remove Doctor"
        description={`Remove ${deleteTarget?.name} (${deleteTarget?.id}) from the active physician roster?`}
        confirmLabel="Remove Doctor"
      />
    </div>
  );
};
