import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { DEPARTMENTS, getTodayISO } from "../data/seedData";
import { DepartmentName, Patient } from "../types/hospital";
import { ConfirmDialog, Modal } from "../components/ui/MotionPrimitives";

const PAGE_SIZE = 7;

export const PatientsPage: React.FC = () => {
  const {
    patients,
    appointments,
    invoices,
    documents,
    generatePatientId,
    addPatient,
    updatePatient,
    deletePatient,
    addDocument,
    addToast,
  } = useHospital();

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [genderFilter, setGenderFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [profilePatient, setProfilePatient] = useState<Patient | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);

  // Form state
  const [form, setForm] = useState<{
    id: string;
    fullName: string;
    age: string;
    gender: Patient["gender"];
    contact: string;
    email: string;
    address: string;
    department: DepartmentName;
    status: Patient["status"];
    registrationDate: string;
    bloodGroup: string;
    notes: string;
  }>({
    id: "",
    fullName: "",
    age: "",
    gender: "Male",
    contact: "",
    email: "",
    address: "",
    department: "Cardiology",
    status: "Active",
    registrationDate: getTodayISO(),
    bloodGroup: "O+",
    notes: "",
  });
  const [formError, setFormError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchQ =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.contact.toLowerCase().includes(q);
      const matchDept = deptFilter === "All" || p.department === deptFilter;
      const matchStatus = statusFilter === "All" || p.status === statusFilter;
      const matchGender = genderFilter === "All" || p.gender === genderFilter;
      return matchQ && matchDept && matchStatus && matchGender;
    });
  }, [deptFilter, genderFilter, patients, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAddModal = () => {
    setEditing(null);
    setForm({
      id: generatePatientId(),
      fullName: "",
      age: "",
      gender: "Female",
      contact: "",
      email: "",
      address: "",
      department: "Cardiology",
      status: "Active",
      registrationDate: getTodayISO(),
      bloodGroup: "O+",
      notes: "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (p: Patient) => {
    setEditing(p);
    setForm({
      id: p.id,
      fullName: p.fullName,
      age: String(p.age),
      gender: p.gender,
      contact: p.contact,
      email: p.email,
      address: p.address,
      department: p.department,
      status: p.status,
      registrationDate: p.registrationDate,
      bloodGroup: p.bloodGroup || "",
      notes: p.notes || "",
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ageNum = Number(form.age);
    if (!form.fullName.trim()) return setFormError("Full name is required.");
    if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 125)
      return setFormError("Enter a valid age between 0 and 125.");
    if (!form.contact.trim()) return setFormError("Contact number is required.");
    if (!form.email.includes("@")) return setFormError("Enter a valid email address.");

    const payload = {
      id: form.id.trim() || generatePatientId(),
      fullName: form.fullName.trim(),
      age: ageNum,
      gender: form.gender,
      contact: form.contact.trim(),
      email: form.email.trim(),
      address: form.address.trim() || "Address not specified",
      department: form.department,
      status: form.status,
      registrationDate: form.registrationDate || getTodayISO(),
      bloodGroup: form.bloodGroup.trim(),
      notes: form.notes.trim(),
    };

    if (editing) {
      updatePatient(payload);
    } else {
      addPatient(payload);
    }
    setFormOpen(false);
  };

  const handleQuickDocUpload = (e: React.ChangeEvent<HTMLInputElement>, patient: Patient) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      addDocument({
        title: `${file.name.replace(/\.[^.]+$/, "")} — ${patient.fullName}`,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        category: "Insurance Form",
        patientId: patient.id,
        patientName: patient.fullName,
        uploadedAt: getTodayISO(),
        previewDataUrl:
          typeof reader.result === "string" && file.type.startsWith("image/")
            ? reader.result
            : undefined,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
    addToast({ type: "info", title: "Attached to patient profile", description: file.name });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Patient Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {patients.length} registered patients · Add, edit, filter records, and manage linked documents.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Patient
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by Patient ID, name, phone, or email..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm focus:border-[#1D5B9B] focus:outline-none"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm text-[#0A1D37] dark:text-slate-100 focus:border-[#1D5B9B] focus:outline-none"
        >
          <option value="All">All Departments</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <select
          value={genderFilter}
          onChange={(e) => {
            setGenderFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm text-[#0A1D37] dark:text-slate-100 focus:border-[#1D5B9B] focus:outline-none"
        >
          <option value="All">All Genders</option>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm text-[#0A1D37] dark:text-slate-100 focus:border-[#1D5B9B] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Follow-Up">Follow-Up</option>
          <option value="Discharged">Discharged</option>
        </select>
      </div>

      {/* Patient Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#09182C] text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Patient ID</th>
                <th className="py-3.5 px-4">Full Name</th>
                <th className="py-3.5 px-4">Age / Gender</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Registered</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    No matching patient records found. Adjust your filters or add a new patient.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-[#1D5B9B] dark:text-teal-400 tabular-nums whitespace-nowrap">
                      {p.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0A1D37] dark:text-white">{p.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                        {p.email}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {p.age} · {p.gender}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {p.department}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {p.contact}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {p.registrationDate}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                      <span
                        className={
                          p.status === "Active"
                            ? "text-teal-600 dark:text-teal-400"
                            : p.status === "Follow-Up"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-slate-500 dark:text-slate-400"
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setProfilePatient(p)}
                          title="View profile"
                          aria-label={`View profile for ${p.fullName}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1D5B9B] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-400"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          title="Edit patient"
                          aria-label={`Edit ${p.fullName}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1D5B9B] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          title="Delete patient"
                          aria-label={`Delete ${p.fullName}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 dark:border-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} records
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="tabular-nums font-medium text-[#0A1D37] dark:text-slate-200">
              Page {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Patient Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Patient Record" : "Register New Patient"}
        subtitle="Patient ID can be auto-generated or customized for migration imports."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Patient ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  disabled={Boolean(editing)}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] px-3 py-2 font-mono text-sm disabled:opacity-60"
                />
                {!editing && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, id: generatePatientId() })}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-[#1D5B9B] dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Generate
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g., Jordan Patel"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Age *
              </label>
              <input
                type="number"
                min={0}
                max={125}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Gender
              </label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Patient["gender"] })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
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
                placeholder="+1 (512) 555-0100"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="patient@example.com"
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
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Patient["status"] })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Follow-Up">Follow-Up</option>
                <option value="Discharged">Discharged</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Registration Date
              </label>
              <input
                type="date"
                value={form.registrationDate}
                onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Blood Group (Optional)
              </label>
              <input
                type="text"
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                placeholder="e.g., O+"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, City, State"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Administrative Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Scheduling preferences, insurance notes..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D5B9B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164a80] transition-colors"
            >
              {editing ? "Save Changes" : "Register Patient"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Patient Profile Modal */}
      <Modal
        open={Boolean(profilePatient)}
        onClose={() => setProfilePatient(null)}
        title={profilePatient?.fullName || ""}
        subtitle={
          profilePatient
            ? `${profilePatient.id} · ${profilePatient.department} · Registered ${profilePatient.registrationDate}`
            : ""
        }
      >
        {profilePatient && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Age / Gender</p>
                <p className="font-medium mt-0.5">{profilePatient.age} · {profilePatient.gender}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Phone</p>
                <p className="font-mono text-xs mt-1">{profilePatient.contact}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                <p className="truncate mt-0.5">{profilePatient.email}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Address</p>
                <p className="mt-0.5">{profilePatient.address}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Status</p>
                <p className="font-medium mt-0.5 text-teal-600 dark:text-teal-400">
                  {profilePatient.status}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-[#0A1D37] dark:text-white">Linked Documents</h3>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-[#1D5B9B] dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={(e) => handleQuickDocUpload(e, profilePatient)}
                  />
                </label>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {documents.filter((d) => d.patientId === profilePatient.id).length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">No documents linked yet.</p>
                ) : (
                  documents
                    .filter((d) => d.patientId === profilePatient.id)
                    .map((d) => (
                      <div key={d.id} className="flex items-center justify-between py-2 text-xs">
                        <span className="truncate font-medium">{d.title}</span>
                        <span className="text-slate-500 shrink-0 ml-2">{d.category}</span>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-semibold mb-1.5 text-[#0A1D37] dark:text-white">Appointments</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {appointments.filter((a) => a.patientId === profilePatient.id).length} scheduled record(s)
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-1.5 text-[#0A1D37] dark:text-white">Invoices</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {invoices.filter((i) => i.patientId === profilePatient.id).length} billing record(s)
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePatient(deleteTarget.id)}
        title="Delete Patient Record"
        description={`Are you sure you want to permanently remove ${deleteTarget?.fullName} (${deleteTarget?.id}) from the patient directory?`}
        confirmLabel="Delete Patient"
      />
    </div>
  );
};
