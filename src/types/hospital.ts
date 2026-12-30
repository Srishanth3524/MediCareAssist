export type NavPage =
  | "dashboard"
  | "patients"
  | "doctors"
  | "appointments"
  | "billing"
  | "documents"
  | "ai-assistant"
  | "reports"
  | "notifications"
  | "settings";

export type AppointmentStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";
export type PaymentStatus = "Paid" | "Pending" | "Partial" | "Overdue";
export type DepartmentName =
  | "Cardiology"
  | "Neurology"
  | "Orthopedics"
  | "Pediatrics"
  | "General Medicine"
  | "Dermatology"
  | "Radiology"
  | "Emergency";

export interface Patient {
  id: string;
  fullName: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  contact: string;
  email: string;
  address: string;
  department: DepartmentName;
  status: "Active" | "Discharged" | "Follow-Up";
  registrationDate: string;
  bloodGroup?: string;
  notes?: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  department: DepartmentName;
  contact: string;
  email: string;
  availableDays: string[];
  timeSlots: string[];
  status: "Available" | "On Leave" | "In Surgery";
  avatarUrl?: string;
  experienceYears: number;
  consultationFee: number;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: DepartmentName;
  date: string; // YYYY-MM-DD
  time: string; // e.g., "09:30 AM"
  status: AppointmentStatus;
  reason: string;
  notes?: string;
}

export interface InvoiceLineItem {
  description: string;
  category: "Consultation" | "Room" | "Diagnostics" | "Pharmacy" | "Procedure";
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  patientId: string;
  patientName: string;
  department: DepartmentName;
  date: string;
  dueDate: string;
  items: InvoiceLineItem[];
  taxRate: number; // percentage e.g. 5
  totalAmount: number;
  paidAmount: number;
  paymentMethod?: "Card" | "Bank Transfer" | "Insurance" | "Cash" | "Pending";
  status: PaymentStatus;
}

export interface MedicalDocument {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category:
    | "Insurance Form"
    | "Discharge Summary"
    | "Lab Order Receipt"
    | "Referral Letter"
    | "Billing Record"
    | "Consent Form";
  patientId?: string;
  patientName?: string;
  uploadedAt: string;
  previewDataUrl?: string;
  extractedText?: string;
  aiSummary?: string;
  keyEntities?: string[];
  suggestedActions?: string[];
  isSample?: boolean;
}

export interface HospitalNotification {
  id: string;
  title: string;
  message: string;
  type: "Patient" | "Appointment" | "Billing" | "Alert" | "AI Automation";
  timestamp: string;
  read: boolean;
}

export interface ActivityLog {
  id: string;
  action: string;
  category: "Patient" | "Doctor" | "Appointment" | "Billing" | "Document" | "AI";
  timestamp: string;
  actor: string;
}

export interface AdminTask {
  id: string;
  title: string;
  category: string;
  priority: "High" | "Medium" | "Low";
  dueDate: string;
  completed: boolean;
}

export interface AIInsight {
  title: string;
  summary: string;
  priority: string;
  category: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  usedTools?: string[];
  isError?: boolean;
}

export interface HospitalSettings {
  hospitalName: string;
  hospitalAddress: string;
  hospitalPhone: string;
  hospitalEmail: string;
  registrationCode: string;
  adminName: string;
  adminRole: string;
  adminEmail: string;
  theme: "light" | "dark";
  reducedMotion3D: boolean;
  aiResponseTone: "concise" | "detailed";
  aiReasoningDepth: "minimal" | "low" | "medium";
  aiAutoSummaries: boolean;
  aiAuthorizedModules: {
    patients: boolean;
    doctors: boolean;
    appointments: boolean;
    billing: boolean;
    tasks: boolean;
  };
  notificationsPrefs: {
    newPatients: boolean;
    appointments: boolean;
    cancellations: boolean;
    pendingPayments: boolean;
    aiUpdates: boolean;
  };
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
}
