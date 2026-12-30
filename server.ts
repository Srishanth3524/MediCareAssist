import dotenv from "dotenv";
import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";
const GEMINI_MODEL = "gemini-3.5-flash-lite";

const MISSING_KEY_MESSAGE =
  "AI Assistant configuration is incomplete. Please configure the Gemini API key.";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string; code?: string };
  const rawMessage = errObj?.message || "Unexpected error contacting Gemini API.";

  if (errObj?.status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        "The configured Gemini API key could not be authenticated. Please verify it in Settings > Secrets.",
    };
  }
  if (errObj?.status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        "AI Assistant rate limit reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 502,
    message: "MediAssist AI encountered a temporary service issue. Please try again.",
  };
}

interface PatientRecord {
  id: string;
  fullName: string;
  age: number;
  gender: string;
  department: string;
  status: string;
  contact: string;
  email: string;
  registrationDate: string;
}

interface DoctorRecord {
  id: string;
  name: string;
  specialization: string;
  department: string;
  availableDays: string[];
  timeSlots: string[];
  contact: string;
  status: string;
}

interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  time: string;
  status: string;
  reason: string;
}

interface InvoiceRecord {
  id: string;
  patientId: string;
  patientName: string;
  department: string;
  totalAmount: number;
  paidAmount: number;
  status: string;
  date: string;
  dueDate: string;
}

interface TaskRecord {
  id: string;
  title: string;
  category: string;
  priority: string;
  completed: boolean;
  dueDate: string;
}

interface HospitalSnapshot {
  hospitalName?: string;
  today?: string;
  patients?: PatientRecord[];
  doctors?: DoctorRecord[];
  appointments?: AppointmentRecord[];
  invoices?: InvoiceRecord[];
  tasks?: TaskRecord[];
  recentActivities?: { action: string; timestamp: string; category: string }[];
}

function executeHospitalTool(
  toolName: string,
  args: Record<string, unknown>,
  snapshot: HospitalSnapshot
) {
  const patients = Array.isArray(snapshot.patients) ? snapshot.patients : [];
  const doctors = Array.isArray(snapshot.doctors) ? snapshot.doctors : [];
  const appointments = Array.isArray(snapshot.appointments) ? snapshot.appointments : [];
  const invoices = Array.isArray(snapshot.invoices) ? snapshot.invoices : [];
  const tasks = Array.isArray(snapshot.tasks) ? snapshot.tasks : [];
  const activities = Array.isArray(snapshot.recentActivities)
    ? snapshot.recentActivities
    : [];
  const today = snapshot.today || new Date().toISOString().slice(0, 10);

  switch (toolName) {
    case "get_hospital_overview": {
      const todayAppts = appointments.filter((a) => a.date === today);
      const pendingAppts = appointments.filter((a) => a.status === "Pending");
      const totalRevenue = invoices.reduce((sum, inv) => sum + (Number(inv.paidAmount) || 0), 0);
      const pendingPayments = invoices.reduce(
        (sum, inv) => sum + Math.max(0, (Number(inv.totalAmount) || 0) - (Number(inv.paidAmount) || 0)),
        0
      );
      return {
        hospitalName: snapshot.hospitalName || "Aurelia Medical Center",
        today,
        totalPatients: patients.length,
        totalDoctors: doctors.length,
        todayAppointmentsCount: todayAppts.length,
        pendingAppointmentsCount: pendingAppts.length,
        completedAppointmentsCount: appointments.filter((a) => a.status === "Completed").length,
        totalRevenueCollected: totalRevenue,
        pendingPaymentsAmount: pendingPayments,
        openAdministrativeTasks: tasks.filter((t) => !t.completed).length,
      };
    }

    case "find_patients": {
      const q = String(args.query || "").trim().toLowerCase();
      const dept = String(args.department || "").trim().toLowerCase();
      const matches = patients.filter((p) => {
        const matchesQuery =
          !q ||
          p.id.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q);
        const matchesDept = !dept || p.department.toLowerCase().includes(dept);
        return matchesQuery && matchesDept;
      });
      return {
        totalMatches: matches.length,
        patients: matches.slice(0, 15).map((p) => ({
          id: p.id,
          fullName: p.fullName,
          age: p.age,
          gender: p.gender,
          department: p.department,
          status: p.status,
          registrationDate: p.registrationDate,
        })),
      };
    }

    case "list_doctors": {
      const dept = String(args.department || "").trim().toLowerCase();
      const day = String(args.day || "").trim().toLowerCase();
      const matches = doctors.filter((d) => {
        const matchDept = !dept || d.department.toLowerCase().includes(dept);
        const matchDay =
          !day || d.availableDays.some((item) => item.toLowerCase().startsWith(day.slice(0, 3)));
        return matchDept && matchDay;
      });
      return {
        totalMatches: matches.length,
        doctors: matches.map((d) => ({
          id: d.id,
          name: d.name,
          specialization: d.specialization,
          department: d.department,
          availableDays: d.availableDays,
          timeSlots: d.timeSlots,
          status: d.status,
        })),
      };
    }

    case "list_appointments": {
      const status = String(args.status || "").trim().toLowerCase();
      const date = String(args.date || "").trim();
      const todayOnly = Boolean(args.todayOnly);
      const matches = appointments.filter((a) => {
        const matchStatus = !status || a.status.toLowerCase() === status;
        const matchDate = todayOnly
          ? a.date === today
          : !date || a.date === date;
        return matchStatus && matchDate;
      });
      return {
        totalMatches: matches.length,
        dateFilter: todayOnly ? today : date || "all",
        appointments: matches.slice(0, 20),
      };
    }

    case "get_billing_summary": {
      const unpaidOnly = Boolean(args.unpaidOnly);
      const filtered = unpaidOnly
        ? invoices.filter((inv) => inv.status !== "Paid")
        : invoices;
      const totalBilled = invoices.reduce((s, inv) => s + (Number(inv.totalAmount) || 0), 0);
      const totalCollected = invoices.reduce((s, inv) => s + (Number(inv.paidAmount) || 0), 0);
      return {
        totalBilled,
        totalCollected,
        totalPending: Math.max(0, totalBilled - totalCollected),
        matchingInvoicesCount: filtered.length,
        invoices: filtered.slice(0, 15).map((inv) => ({
          id: inv.id,
          patientName: inv.patientName,
          department: inv.department,
          totalAmount: inv.totalAmount,
          paidAmount: inv.paidAmount,
          balanceDue: Math.max(0, inv.totalAmount - inv.paidAmount),
          status: inv.status,
          dueDate: inv.dueDate,
        })),
      };
    }

    case "get_tasks_and_activities": {
      return {
        pendingTasks: tasks.filter((t) => !t.completed),
        completedTasksCount: tasks.filter((t) => t.completed).length,
        recentActivities: activities.slice(0, 12),
      };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

const HOSPITAL_TOOLS = [
  {
    type: "function" as const,
    name: "get_hospital_overview",
    description:
      "Retrieve high-level hospital counts including registered patients, doctors, today's appointments, pending appointments, total revenue collected, pending payments, and open administrative tasks.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    type: "function" as const,
    name: "find_patients",
    description:
      "Search registered patients by Patient ID, full name, or department (returns administrative fields only).",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Optional patient ID (e.g. PT-2026-1001), name, or partial keyword.",
        },
        department: {
          type: "string",
          description: "Optional department name filter.",
        },
      },
    },
  },
  {
    type: "function" as const,
    name: "list_doctors",
    description:
      "List hospital doctors and their availability filtered optionally by department or day of the week.",
    parameters: {
      type: "object",
      properties: {
        department: {
          type: "string",
          description: "Optional department name (e.g. Cardiology, Neurology).",
        },
        day: {
          type: "string",
          description: "Optional day of week (e.g. Mon, Tue, Wed).",
        },
      },
    },
  },
  {
    type: "function" as const,
    name: "list_appointments",
    description:
      "List hospital appointments filtered by status (Pending, Confirmed, Completed, Cancelled), specific YYYY-MM-DD date, or todayOnly.",
    parameters: {
      type: "object",
      properties: {
        status: {
          type: "string",
          description: "Optional status: Pending, Confirmed, Completed, or Cancelled.",
        },
        date: {
          type: "string",
          description: "Optional specific date in YYYY-MM-DD format.",
        },
        todayOnly: {
          type: "boolean",
          description: "If true, returns only appointments scheduled for today.",
        },
      },
    },
  },
  {
    type: "function" as const,
    name: "get_billing_summary",
    description:
      "Retrieve hospital billing metrics and invoice records. Set unpaidOnly=true to view pending or overdue bills.",
    parameters: {
      type: "object",
      properties: {
        unpaidOnly: {
          type: "boolean",
          description: "If true, returns only unpaid, partially paid, or overdue invoices.",
        },
      },
    },
  },
  {
    type: "function" as const,
    name: "get_tasks_and_activities",
    description:
      "Retrieve pending administrative tasks and recent hospital activity logs.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
];

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "12mb" }));

  // Check Gemini configuration status (never returns any secret value)
  app.get("/api/ai/status", (_req: Request, res: Response) => {
    const configured = Boolean(getGeminiClient());
    res.json({
      configured,
      model: configured ? GEMINI_MODEL : null,
      message: configured
        ? "MediAssist AI is connected and ready."
        : MISSING_KEY_MESSAGE,
    });
  });

  // MediAssist AI Chatbot endpoint with authorized hospital function calling
  app.post("/api/ai/chat", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: MISSING_KEY_MESSAGE,
        code: "MISSING_API_KEY",
      });
      return;
    }

    const { messages, hospitalSnapshot, settings } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "A non-empty messages array is required." });
      return;
    }

    const safeSnapshot: HospitalSnapshot =
      hospitalSnapshot && typeof hospitalSnapshot === "object" ? hospitalSnapshot : {};

    const tone =
      settings?.responseTone === "detailed"
        ? "Provide thorough, structured administrative explanations with clear tables or bullet summaries."
        : "Keep responses concise, executive-ready, scannable, and well-structured using short bullet points.";

    const thinkingLevel =
      settings?.reasoningDepth === "low" || settings?.reasoningDepth === "medium"
        ? settings.reasoningDepth
        : "minimal";

    // Build compact live authorized hospital context directly so Gemini replies in ~1-2s
    const overview = executeHospitalTool("get_hospital_overview", {}, safeSnapshot);
    const patients = Array.isArray(safeSnapshot.patients) ? safeSnapshot.patients : [];
    const doctors = Array.isArray(safeSnapshot.doctors) ? safeSnapshot.doctors : [];
    const appointments = Array.isArray(safeSnapshot.appointments) ? safeSnapshot.appointments : [];
    const invoices = Array.isArray(safeSnapshot.invoices) ? safeSnapshot.invoices : [];
    const tasks = Array.isArray(safeSnapshot.tasks) ? safeSnapshot.tasks : [];
    const activities = Array.isArray(safeSnapshot.recentActivities)
      ? safeSnapshot.recentActivities
      : [];

    const authorizedModules: string[] = [];
    if (patients.length) authorizedModules.push("patients");
    if (doctors.length) authorizedModules.push("doctors");
    if (appointments.length) authorizedModules.push("appointments");
    if (invoices.length) authorizedModules.push("billing");
    if (tasks.length) authorizedModules.push("tasks");

    const liveContext = {
      overview,
      patients: patients.slice(0, 60).map((p) => ({
        id: p.id,
        name: p.fullName,
        age: p.age,
        gender: p.gender,
        department: p.department,
        status: p.status,
        registered: p.registrationDate,
      })),
      doctors: doctors.slice(0, 40).map((d) => ({
        id: d.id,
        name: d.name,
        specialization: d.specialization,
        department: d.department,
        days: d.availableDays,
        slots: d.timeSlots,
        status: d.status,
      })),
      appointments: appointments.slice(0, 60).map((a) => ({
        id: a.id,
        patient: a.patientName,
        patientId: a.patientId,
        doctor: a.doctorName,
        department: a.department,
        date: a.date,
        time: a.time,
        status: a.status,
        reason: a.reason,
      })),
      invoices: invoices.slice(0, 60).map((inv) => ({
        id: inv.id,
        patient: inv.patientName,
        department: inv.department,
        total: inv.totalAmount,
        paid: inv.paidAmount,
        balanceDue: Math.max(0, (Number(inv.totalAmount) || 0) - (Number(inv.paidAmount) || 0)),
        status: inv.status,
        dueDate: inv.dueDate,
      })),
      pendingTasks: tasks.filter((t) => !t.completed),
      recentActivities: activities.slice(0, 12),
    };

    const systemInstruction = `You are MediAssist AI, an intelligent hospital administrative automation assistant for ${
      safeSnapshot.hospitalName || "Aurelia Medical Center"
    }.
Today's date is ${safeSnapshot.today || new Date().toISOString().slice(0, 10)}.

Core rules:
- Use ONLY the LIVE AUTHORIZED HOSPITAL DATA below to answer questions about patient counts, doctors, availability, appointments, billing, unpaid invoices, tasks, and activities. Never invent records.
- If a data module array is empty because the administrator disabled access in Settings, explain that access to that module is currently turned off.
- STRICT PRIVACY & CLINICAL BOUNDARY: You ONLY assist with administrative operations. NEVER diagnose patients, interpret lab results clinically, or recommend medical treatments. Politely remind the user if asked for medical advice.
- Format currency values clearly in USD (e.g. $4,250.00).
- ${tone}
- Avoid raw markdown tables unless requested; use clean bullet lines.

LIVE AUTHORIZED HOSPITAL DATA:
${JSON.stringify(liveContext)}`;

    // Build stateless conversation history from the last 10 messages
    const trimmedMessages = messages.slice(-10);
    const inputConversation = trimmedMessages.map((msg: { role?: string; text?: string }) => {
      const role = msg.role === "assistant" ? "model_output" : "user_input";
      const safeText = String(msg.text || "").slice(0, 4000);
      return {
        type: role as "user_input" | "model_output",
        content: [{ type: "text" as const, text: safeText }],
      };
    });

    try {
      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: inputConversation as never,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      const finalReply =
        interaction.output_text?.trim() ||
        "I checked the hospital records, but I could not generate a summary for that request.";

      res.json({
        reply: finalReply,
        usedTools: authorizedModules,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("[MediAssist Chat Error]", error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Multimodal OCR text extraction & administrative document summary
  app.post("/api/ai/analyze-document", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: MISSING_KEY_MESSAGE,
        code: "MISSING_API_KEY",
      });
      return;
    }

    const { fileName, mimeType, base64Data, sampleText } = req.body ?? {};
    const safeName = String(fileName || "document").slice(0, 160);
    const allowedMimes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/pdf",
      "text/plain",
    ];

    try {
      const inputBlocks: unknown[] = [];

      if (base64Data && typeof base64Data === "string" && allowedMimes.includes(mimeType)) {
        const cleanBase64 = base64Data.includes(",")
          ? base64Data.split(",")[1]
          : base64Data;

        if (cleanBase64.length > 9_000_000) {
          res.status(413).json({ error: "Uploaded file is too large for OCR analysis (max ~6 MB)." });
          return;
        }

        if (mimeType === "application/pdf") {
          inputBlocks.push({
            type: "document",
            mime_type: "application/pdf",
            data: cleanBase64,
          });
        } else if (mimeType.startsWith("image/")) {
          inputBlocks.push({
            type: "image",
            mime_type: mimeType,
            data: cleanBase64,
          });
        } else {
          inputBlocks.push({
            type: "text",
            text: Buffer.from(cleanBase64, "base64").toString("utf8").slice(0, 12000),
          });
        }
      } else if (sampleText && typeof sampleText === "string") {
        inputBlocks.push({
          type: "text",
          text: sampleText.slice(0, 12000),
        });
      } else {
        res.status(400).json({
          error: "Please provide a valid PDF, image (PNG/JPEG/WebP), or text document to analyze.",
        });
        return;
      }

      inputBlocks.push({
        type: "text",
        text: `Perform administrative OCR text extraction and summarization for the hospital document titled "${safeName}".
Return valid JSON matching the requested schema.
STRICT RULE: Only perform administrative extraction (document type, dates, departments, billing figures, administrative action items). Do NOT diagnose medical conditions or recommend treatments.`,
      });

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: inputBlocks as never,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              extractedText: {
                type: "string",
                description: "Verbatim or cleaned OCR text extracted from the document.",
              },
              administrativeSummary: {
                type: "string",
                description: "Concise administrative summary (non-clinical).",
              },
              documentCategory: {
                type: "string",
                description: "Category such as Insurance Form, Discharge Paperwork, Lab Order Receipt, Referral Letter, or Invoice.",
              },
              keyEntities: {
                type: "array",
                items: { type: "string" },
                description: "Dates, reference numbers, department names, amounts, or patient/doctor identifiers.",
              },
              suggestedActions: {
                type: "array",
                items: { type: "string" },
                description: "Recommended administrative follow-up actions (never clinical treatment advice).",
              },
            },
            required: [
              "extractedText",
              "administrativeSummary",
              "documentCategory",
              "keyEntities",
              "suggestedActions",
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(raw);
      res.json({
        ...parsed,
        disclaimer:
          "Administrative summary only. This AI does not diagnose patients or recommend medical treatment.",
      });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Live AI Executive Insights for Dashboard & Automation Centre
  app.post("/api/ai/insights", async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: MISSING_KEY_MESSAGE,
        code: "MISSING_API_KEY",
      });
      return;
    }

    const { hospitalSnapshot, mode } = req.body ?? {};
    const safeSnapshot: HospitalSnapshot =
      hospitalSnapshot && typeof hospitalSnapshot === "object" ? hospitalSnapshot : {};

    const overview = executeHospitalTool("get_hospital_overview", {}, safeSnapshot);
    const billing = executeHospitalTool("get_billing_summary", { unpaidOnly: true }, safeSnapshot);
    const tasksData = executeHospitalTool("get_tasks_and_activities", {}, safeSnapshot);

    const prompt =
      mode === "monthly_report"
        ? `Generate a concise executive monthly administrative report for ${
            safeSnapshot.hospitalName || "Aurelia Medical Center"
          } based on this live snapshot:\n${JSON.stringify({
            overview,
            billing,
            pendingTasks: tasksData.pendingTasks,
            recentActivities: tasksData.recentActivities,
          })}\nInclude sections: Executive Summary, Scheduling Efficiency, Billing & Revenue Collection, Priority Administrative Actions.`
        : mode === "activity_summary"
          ? `Summarize the recent hospital administrative activities and pending workload concisely for the administrator:\n${JSON.stringify(
              { overview, tasksData }
            )}`
          : `Analyze this hospital administrative snapshot and return 4 concise, actionable administrative insights:\n${JSON.stringify(
              { overview, pendingInvoices: billing.matchingInvoicesCount, pendingAmount: billing.totalPending, openTasks: tasksData.pendingTasks }
            )}`;

    try {
      if (mode === "monthly_report" || mode === "activity_summary") {
        const interaction = await ai.interactions.create({
          model: GEMINI_MODEL,
          input: prompt,
          system_instruction:
            "You are a hospital operations analytics assistant. Use crisp, professional administrative language. Never provide medical diagnoses.",
          generation_config: { thinking_level: "low" },
          store: false,
        });
        res.json({
          text: interaction.output_text?.trim() || "No report generated.",
          generatedAt: new Date().toISOString(),
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        system_instruction:
          "You are a hospital administrative analytics assistant. Produce concrete, numbers-grounded insights without clinical diagnosis.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                summary: { type: "string" },
                priority: { type: "string" },
                category: { type: "string" },
              },
              required: ["title", "summary", "priority", "category"],
            },
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || "[]");
      res.json({ insights: parsed, generatedAt: new Date().toISOString() });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Mount Vite middleware in dev or serve built assets in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
