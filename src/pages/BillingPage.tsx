import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CreditCard, Download, Plus, Search, Trash2, Wallet } from "lucide-react";
import { useHospital } from "../context/HospitalContext";
import { DEPARTMENTS, getTodayISO } from "../data/seedData";
import { DepartmentName, Invoice, InvoiceLineItem } from "../types/hospital";
import { downloadInvoicePDF, formatCurrency } from "../utils/exports";
import { AnimatedCounter, ConfirmDialog, Modal, TiltCard } from "../components/ui/MotionPrimitives";

export const BillingPage: React.FC = () => {
  const { invoices, patients, settings, addInvoice, recordPayment, deleteInvoice, addToast } =
    useHospital();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<NonNullable<Invoice["paymentMethod"]>>("Card");

  // Create invoice state
  const [invPatientId, setInvPatientId] = useState(patients[0]?.id || "");
  const [invDept, setInvDept] = useState<DepartmentName>("Cardiology");
  const [invDueDate, setInvDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [invTaxRate, setInvTaxRate] = useState("5");
  const [invItems, setInvItems] = useState<InvoiceLineItem[]>([
    { description: "Specialist Consultation Fee", category: "Consultation", quantity: 1, unitPrice: 220 },
  ]);

  const totals = useMemo(() => {
    const billed = invoices.reduce((s, inv) => s + inv.totalAmount, 0);
    const collected = invoices.reduce((s, inv) => s + inv.paidAmount, 0);
    const pending = Math.max(0, billed - collected);
    const overdue = invoices
      .filter((i) => i.status === "Overdue")
      .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
    return { billed, collected, pending, overdue };
  }, [invoices]);

  const revenueByDept = useMemo(() => {
    const map = new Map<string, { dept: string; collected: number; pending: number }>();
    invoices.forEach((inv) => {
      const curr = map.get(inv.department) || { dept: inv.department, collected: 0, pending: 0 };
      curr.collected += inv.paidAmount;
      curr.pending += Math.max(0, inv.totalAmount - inv.paidAmount);
      map.set(inv.department, curr);
    });
    return Array.from(map.values());
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchQ =
        !q ||
        inv.id.toLowerCase().includes(q) ||
        inv.patientName.toLowerCase().includes(q) ||
        inv.department.toLowerCase().includes(q);
      const matchStatus = statusFilter === "All" || inv.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [invoices, search, statusFilter]);

  const draftSubtotal = invItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const draftTotal = draftSubtotal * (1 + (Number(invTaxRate) || 0) / 100);

  const handleAddItem = () => {
    setInvItems((prev) => [
      ...prev,
      { description: "", category: "Diagnostics", quantity: 1, unitPrice: 100 },
    ]);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = patients.find((p) => p.id === invPatientId);
    const validItems = invItems.filter((i) => i.description.trim() && i.quantity > 0);
    if (!patient || validItems.length === 0) {
      addToast({ type: "warning", title: "Incomplete invoice", description: "Select a patient and add at least one line item." });
      return;
    }
    const tax = Number(invTaxRate) || 0;
    const subtotal = validItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const totalAmount = Number((subtotal * (1 + tax / 100)).toFixed(2));
    addInvoice({
      patientId: patient.id,
      patientName: patient.fullName,
      department: invDept,
      date: getTodayISO(),
      dueDate: invDueDate,
      items: validItems,
      taxRate: tax,
      totalAmount,
      paidAmount: 0,
      paymentMethod: "Pending",
      status: "Pending",
    });
    setCreateOpen(false);
    setInvItems([
      { description: "Specialist Consultation Fee", category: "Consultation", quantity: 1, unitPrice: 220 },
    ]);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount);
    const balance = Math.max(0, payTarget.totalAmount - payTarget.paidAmount);
    if (Number.isNaN(amt) || amt <= 0) return;
    recordPayment(payTarget.id, Math.min(amt, balance), payMethod);
    setPayTarget(null);
  };

  const isDark = settings.theme === "dark";

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1D37] dark:text-white">
            Billing & Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Generate itemized hospital invoices, record payments, track balances, and export PDF receipts.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] dark:from-[#1D5B9B] dark:to-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Generate Invoice
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Total Billed", val: totals.billed, color: "text-[#0A1D37] dark:text-white" },
          { label: "Total Collected", val: totals.collected, color: "text-teal-600 dark:text-teal-400" },
          { label: "Pending Balance", val: totals.pending, color: "text-amber-600 dark:text-amber-400" },
          { label: "Overdue Amount", val: totals.overdue, color: "text-rose-600 dark:text-rose-400" },
        ].map((card) => (
          <TiltCard key={card.label} intensity={4} className="p-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold ${card.color}`}>
              <AnimatedCounter value={card.val} prefix="$" decimals={2} />
            </p>
          </TiltCard>
        ))}
      </div>

      {/* Chart + Filter row */}
      <div className="surface-card rounded-2xl p-5">
        <h2 className="font-display text-base font-semibold text-[#0A1D37] dark:text-white mb-1">
          Department Collection Overview
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Live collected vs pending receivables grouped by department
        </p>
        <div className="h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueByDept} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.06)"} vertical={false} />
              <XAxis dataKey="dept" stroke={isDark ? "#94a3b8" : "#64748b"} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke={isDark ? "#94a3b8" : "#64748b"} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? "#0C1D33" : "#FFFFFF",
                  borderColor: isDark ? "#334155" : "#E2E8F0",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
                formatter={(val) => formatCurrency(Number(val) || 0)}
              />
              <Bar dataKey="collected" name="Collected" fill="#0D9488" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#1D5B9B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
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
            placeholder="Search invoice ID, patient, or department..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm focus:border-[#1D5B9B] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Paid", "Pending", "Partial", "Overdue"].map((st) => (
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

      {/* Invoices Table */}
      <div className="surface-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#09182C] text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4">Invoice ID</th>
                <th className="py-3.5 px-4">Patient</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Issued / Due</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4 text-right">Paid</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filtered.map((inv) => {
                const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-[#1D5B9B] dark:text-teal-400">
                      {inv.id}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#0A1D37] dark:text-white">{inv.patientName}</p>
                      <p className="text-xs text-slate-500 font-mono">{inv.patientId}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{inv.department}</td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {inv.date} · {inv.dueDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-teal-600 dark:text-teal-400 tabular-nums">
                      {formatCurrency(inv.paidAmount)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          inv.status === "Paid"
                            ? "text-teal-600 dark:text-teal-400"
                            : inv.status === "Overdue"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                        }
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {balance > 0.01 && (
                          <button
                            onClick={() => {
                              setPayTarget(inv);
                              setPayAmount(balance.toFixed(2));
                              setPayMethod("Card");
                            }}
                            title="Record payment"
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1.5 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-100"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay
                          </button>
                        )}
                        <button
                          onClick={() => {
                            downloadInvoicePDF(inv, settings);
                            addToast({ type: "success", title: "PDF downloaded", description: `${inv.id}.pdf` });
                          }}
                          title="Download Invoice PDF"
                          aria-label={`Download PDF for ${inv.id}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1D5B9B] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(inv)}
                          title="Delete invoice"
                          aria-label={`Delete ${inv.id}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate Hospital Invoice"
        subtitle="Add itemized hospital charges; subtotal and tax compute automatically."
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Patient
              </label>
              <select
                value={invPatientId}
                onChange={(e) => setInvPatientId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                value={invDept}
                onChange={(e) => setInvDept(e.target.value as DepartmentName)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={invDueDate}
                onChange={(e) => setInvDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Line Items</p>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-semibold text-[#1D5B9B] dark:text-teal-400 hover:underline"
              >
                + Add charge
              </button>
            </div>
            {invItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    setInvItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                    )
                  }
                  placeholder="Service description"
                  className="col-span-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-2.5 py-1.5 text-xs"
                />
                <select
                  value={item.category}
                  onChange={(e) =>
                    setInvItems((prev) =>
                      prev.map((it, i) =>
                        i === idx
                          ? { ...it, category: e.target.value as InvoiceLineItem["category"] }
                          : it
                      )
                    )
                  }
                  className="col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-2 py-1.5 text-xs"
                >
                  <option value="Consultation">Consultation</option>
                  <option value="Room">Room</option>
                  <option value="Diagnostics">Diagnostics</option>
                  <option value="Pharmacy">Pharmacy</option>
                  <option value="Procedure">Procedure</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) =>
                    setInvItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 1 } : it))
                    )
                  }
                  className="col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-2 py-1.5 text-xs tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) =>
                    setInvItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it))
                    )
                  }
                  className="col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-2 py-1.5 text-xs tabular-nums"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 dark:border-slate-800 pt-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Tax Rate (%)</span>
              <input
                type="number"
                min={0}
                max={30}
                value={invTaxRate}
                onChange={(e) => setInvTaxRate(e.target.value)}
                className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-2 py-1 text-xs tabular-nums"
              />
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Calculated Total</p>
              <p className="font-mono text-xl font-bold text-[#0A1D37] dark:text-white tabular-nums">
                {formatCurrency(draftTotal)}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1D5B9B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#164a80]"
            >
              Create Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Record Payment — ${payTarget?.id || ""}`}
        subtitle={
          payTarget
            ? `Balance remaining: ${formatCurrency(Math.max(0, payTarget.totalAmount - payTarget.paidAmount))}`
            : ""
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Payment Amount (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min={0.01}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Payment Method
            </label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as NonNullable<Invoice["paymentMethod"]>)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D213B] px-3 py-2 text-sm"
            >
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Insurance">Insurance</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Wallet className="h-4 w-4" />
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteInvoice(deleteTarget.id)}
        title="Delete Invoice"
        description={`Delete invoice ${deleteTarget?.id} for ${deleteTarget?.patientName}?`}
        confirmLabel="Delete Invoice"
      />
    </div>
  );
};
