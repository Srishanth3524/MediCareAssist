import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Appointment, Doctor, HospitalSettings, Invoice, Patient } from "../types/hospital";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function downloadInvoicePDF(invoice: Invoice, settings: HospitalSettings): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(10, 29, 55);
  doc.rect(0, 0, pageWidth, 96, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(settings.hospitalName, 40, 42);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(settings.hospitalAddress, 40, 60);
  doc.text(`${settings.hospitalPhone}  |  ${settings.hospitalEmail}`, 40, 74);

  doc.setTextColor(20, 184, 166);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("INVOICE", pageWidth - 40, 42, { align: "right" });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(invoice.id, pageWidth - 40, 60, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(`Status: ${invoice.status}`, pageWidth - 40, 74, { align: "right" });

  // Billing info
  doc.setTextColor(10, 29, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Billed To", 40, 130);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(invoice.patientName, 40, 148);
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Patient ID: ${invoice.patientId}`, 40, 164);
  doc.text(`Department: ${invoice.department}`, 40, 179);

  doc.setTextColor(10, 29, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Invoice Details", pageWidth - 190, 130);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Issue Date: ${invoice.date}`, pageWidth - 190, 148);
  doc.text(`Due Date: ${invoice.dueDate}`, pageWidth - 190, 164);
  doc.text(`Payment Method: ${invoice.paymentMethod || "Pending"}`, pageWidth - 190, 179);

  // Line items table
  const subtotal = invoice.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const taxAmount = (subtotal * invoice.taxRate) / 100;
  const balance = Math.max(0, invoice.totalAmount - invoice.paidAmount);

  autoTable(doc, {
    startY: 205,
    head: [["Service Description", "Category", "Qty", "Unit Price", "Amount"]],
    body: invoice.items.map((item) => [
      item.description,
      item.category,
      String(item.quantity),
      formatCurrency(item.unitPrice),
      formatCurrency(item.quantity * item.unitPrice),
    ]),
    styles: { fontSize: 9.5, cellPadding: 9 },
    headStyles: { fillColor: [29, 91, 155], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 360;
  const summaryX = pageWidth - 220;

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text("Subtotal:", summaryX, finalY + 28);
  doc.text(formatCurrency(subtotal), pageWidth - 40, finalY + 28, { align: "right" });

  doc.text(`Tax (${invoice.taxRate}%):`, summaryX, finalY + 46);
  doc.text(formatCurrency(taxAmount), pageWidth - 40, finalY + 46, { align: "right" });

  doc.setDrawColor(203, 213, 225);
  doc.line(summaryX, finalY + 56, pageWidth - 40, finalY + 56);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(10, 29, 55);
  doc.text("Total Billed:", summaryX, finalY + 74);
  doc.text(formatCurrency(invoice.totalAmount), pageWidth - 40, finalY + 74, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(13, 148, 136);
  doc.text("Paid Amount:", summaryX, finalY + 92);
  doc.text(formatCurrency(invoice.paidAmount), pageWidth - 40, finalY + 92, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setTextColor(balance > 0 ? 185 : 13, balance > 0 ? 28 : 148, balance > 0 ? 28 : 136);
  doc.text("Balance Due:", summaryX, finalY + 112);
  doc.text(formatCurrency(balance), pageWidth - 40, finalY + 112, { align: "right" });

  // Footer disclaimer
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "This is an administrative billing invoice generated by the Hospital Administrative Automation Platform (demo records).",
    40,
    doc.internal.pageSize.getHeight() - 36
  );

  doc.save(`${invoice.id}_${invoice.patientName.replace(/\s+/g, "_")}.pdf`);
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadHospitalReportPDF(params: {
  settings: HospitalSettings;
  dateRangeLabel: string;
  patients: Patient[];
  doctors: Doctor[];
  appointments: Appointment[];
  invoices: Invoice[];
}): void {
  const { settings, dateRangeLabel, patients, doctors, appointments, invoices } = params;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(10, 29, 55);
  doc.rect(0, 0, pageWidth, 86, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Hospital Administrative Report", 40, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(`${settings.hospitalName}  ·  Period: ${dateRangeLabel}`, 40, 58);

  const collected = invoices.reduce((s, inv) => s + inv.paidAmount, 0);
  const billed = invoices.reduce((s, inv) => s + inv.totalAmount, 0);
  const pending = Math.max(0, billed - collected);

  autoTable(doc, {
    startY: 110,
    head: [["Metric", "Value", "Metric", "Value"]],
    body: [
      ["Total Patients", String(patients.length), "Total Doctors", String(doctors.length)],
      ["Total Appointments", String(appointments.length), "Confirmed Appointments", String(appointments.filter((a) => a.status === "Confirmed").length)],
      ["Total Collected Revenue", formatCurrency(collected), "Pending Payments", formatCurrency(pending)],
    ],
    styles: { fontSize: 9.5, cellPadding: 8 },
    headStyles: { fillColor: [13, 148, 136], textColor: 255 },
  });

  const yAfterKpi = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 220;

  doc.setTextColor(10, 29, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Billing Summary", 40, yAfterKpi + 28);

  autoTable(doc, {
    startY: yAfterKpi + 38,
    head: [["Invoice ID", "Patient", "Department", "Status", "Total", "Paid"]],
    body: invoices.map((inv) => [
      inv.id,
      inv.patientName,
      inv.department,
      inv.status,
      formatCurrency(inv.totalAmount),
      formatCurrency(inv.paidAmount),
    ]),
    styles: { fontSize: 8.5, cellPadding: 6 },
    headStyles: { fillColor: [29, 91, 155], textColor: 255 },
  });

  const yAfterInv = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 380;

  doc.setTextColor(10, 29, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Appointments Overview", 40, yAfterInv + 26);

  autoTable(doc, {
    startY: yAfterInv + 36,
    head: [["ID", "Patient", "Doctor", "Department", "Date", "Time", "Status"]],
    body: appointments.slice(0, 15).map((a) => [
      a.id,
      a.patientName,
      a.doctorName,
      a.department,
      a.date,
      a.time,
      a.status,
    ]),
    styles: { fontSize: 8, cellPadding: 5 },
    headStyles: { fillColor: [10, 29, 55], textColor: 255 },
  });

  doc.save(`Hospital_Admin_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export interface DuplicateGroup {
  key: string;
  reason: string;
  patients: Patient[];
}

export function detectDuplicatePatients(patients: Patient[]): DuplicateGroup[] {
  const groups = new Map<string, DuplicateGroup>();

  for (let i = 0; i < patients.length; i++) {
    for (let j = i + 1; j < patients.length; j++) {
      const a = patients[i];
      const b = patients[j];
      const sameName = a.fullName.trim().toLowerCase() === b.fullName.trim().toLowerCase();
      const samePhone =
        a.contact.replace(/\D/g, "").length >= 7 &&
        a.contact.replace(/\D/g, "") === b.contact.replace(/\D/g, "");
      const sameEmail = a.email.trim().toLowerCase() === b.email.trim().toLowerCase();

      if (sameName || samePhone || sameEmail) {
        const key = [a.fullName.toLowerCase(), a.email.toLowerCase()].join("|");
        const reasonParts: string[] = [];
        if (sameName) reasonParts.push("Matching Name");
        if (samePhone) reasonParts.push("Matching Phone");
        if (sameEmail) reasonParts.push("Matching Email");

        const existing = groups.get(key);
        if (existing) {
          if (!existing.patients.some((p) => p.id === b.id)) existing.patients.push(b);
        } else {
          groups.set(key, {
            key,
            reason: reasonParts.join(", "),
            patients: [a, b],
          });
        }
      }
    }
  }
  return Array.from(groups.values());
}
