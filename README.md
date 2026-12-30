# AI-Powered Hospital Administrative Automation Agent

A full-stack healthcare administration platform built with **React**, **TypeScript**, **Tailwind CSS**, **Three.js / React Three Fiber**, **Framer Motion**, **Recharts**, **Express**, and the **Google Gemini API** (`@google/genai`).

Designed as a modern SaaS administrative workspace and final-year B.Tech Computer Science project, it combines interactive 3D visuals, real-time CRUD management, billing PDF invoicing, multimodal OCR document summarization, analytics exports, and an integrated AI administrative chatbot (**MediAssist AI**).

> **Clinical Scope Notice:** All AI features in this application assist strictly with **administrative operations** (scheduling, directories, billing summaries, OCR extraction, and reporting). They do **not** diagnose patients or recommend medical treatments.

---

## Key Features

### Interactive 3D & Modern UI
- **Composite 3D Medical Cross Emblem** built with Three.js and React Three Fiber (`ExtrudeGeometry` brushed titanium chassis, glass shields, glowing teal inlay, orbital rings, studio `RoomEnvironment` reflections, and pointer parallax).
- **Ambient 3D Healthcare Background** with drifting instanced medical crosses, geometric wireframe nodes, and subtle depth particles adapted to both light and dark modes.
- **3D Tilt Dashboard Cards** powered by Framer Motion springs with animated tabular counters (`tabular-nums`).
- **Dual-Theme Support** (Clean Clinical White & Deep Navy Dark Mode) with a collapsible sidebar and responsive mobile drawer.
- **Software WebGL Safeguard** and reduced-motion toggle in Settings.

### Application Modules (10 Sections)
1. **Dashboard** — Greeting hero with 3D medical cross viewport, 6 animated KPI cards, 4 interactive Recharts visualizations (Weekly Appointments, Monthly Revenue, Registration Trends, Department Statistics), upcoming visits, recent registrations, checkable admin tasks, live activity feed, and refreshable Gemini AI insights.
2. **Patients** — Full CRUD (add, edit, delete with confirmation), auto-generated Patient ID (`PT-2026-XXXX`), multi-filter search, pagination, profile view modal, and linked document uploads.
3. **Doctors** — Full CRUD, department filter, profile cards, and interactive schedule/time-slot availability manager.
4. **Appointments** — Monthly calendar view and list view, booking modal with real-time **double-booking prevention**, reschedule workflow, confirmation/completion/cancellation controls, and status filtering.
5. **Billing & Payments** — Revenue overview chart, itemized invoice generator with automatic tax calculation, payment recording, status tracking (`Paid`, `Pending`, `Partial`, `Overdue`), search/filtering, and **real PDF invoice downloads** (`jsPDF` + `jspdf-autotable`).
6. **Medical Documents** — PDF and image uploads with in-app preview, category organization, full-text search, and **live Gemini multimodal OCR extraction & administrative summarization**.
7. **AI Assistant & Automation Centre** — Full-page **MediAssist AI** chat interface plus 8 automation workflow cards clearly distinguishing live Gemini actions from local demo algorithms:
   - Smart Appointment Scheduling *(Local Algorithm — Demo)*
   - Patient Registration Assistance *(Local Algorithm — Demo)*
   - Duplicate Patient Detection *(Local Algorithm — Demo)*
   - Pending Payment Alerts *(Local Algorithm — Demo)*
   - Administrative Report Generation *(Live — Gemini)*
   - Document Information Extraction *(Live — Gemini)*
   - Appointment Reminder Management *(Local Algorithm — Demo)*
   - Hospital Activity Summarization *(Live — Gemini)*
8. **Reports & Analytics** — Date-range filters (`30D`, `90D`, `6M`, `All`), revenue area charts, appointment distribution donut chart, department performance table, and **PDF / CSV export downloads**.
9. **Notifications** — Live event feed linked to registrations, bookings, cancellations, billing, and AI scans with read/unread toggles, mark-all-read, and type filters.
10. **Settings** — Hospital profile, administrator profile, light/dark theme switch, 3D motion preference, MediAssist AI response/module authorization controls, notification preferences, and demo data reset.

### MediAssist AI (Floating Chatbot)
- Accessible from the bottom-right corner on every page with expandable window size, clear history button, typing indicator, message timestamps, and suggested prompts.
- Powered server-side by the Google Gemini Interactions API (`gemini-3.5-flash-lite`) for fast (~1s) natural-language responses grounded directly in your live authorized hospital records.
- Respects module access toggles configured in **Settings**.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide React |
| **3D Graphics** | Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`) |
| **Charts & Exports** | Recharts, `jspdf`, `jspdf-autotable` |
| **Backend** | Node.js, Express, `tsx`, `dotenv` |
| **AI Integration** | Google Gemini API via `@google/genai` (server-side Interactions API) |
| **Persistence** | Browser `localStorage` (demo dataset persists across refreshes) |

---

## Project Structure

```text
├── server.ts                          # Express server, Vite dev middleware & Gemini API routes
├── index.html                         # App title, metadata & Google Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── package.json                       # Scripts & dependencies
├── .env.example                       # Environment variable template
└── src/
    ├── main.tsx                       # React entry point
    ├── index.css                      # Tailwind v4 theme tokens & dual-theme dark variant
    ├── App.tsx                        # Root routing, AppShell, floating chatbot & toasts
    ├── types/hospital.ts              # Shared TypeScript interfaces
    ├── data/seedData.ts               # Initial sample records & historical chart series
    ├── utils/exports.ts               # Currency/date formatters, PDF/CSV exports & duplicate scanner
    ├── context/HospitalContext.tsx    # Centralized CRUD state, localStorage sync & AI snapshot builder
    ├── components/
    │   ├── layout/AppShell.tsx        # Collapsible sidebar, top search bar & theme toggle
    │   ├── three/
    │   │   ├── MedicalCrossHero3D.tsx # Composite rotating 3D medical cross scene
    │   │   └── HealthcareBackground3D.tsx # Ambient 3D floating symbols & particles
    │   ├── ui/MotionPrimitives.tsx    # TiltCard, AnimatedCounter, Modal, ConfirmDialog & ToastContainer
    │   └── chat/MediAssistChatbot.tsx # Floating & embedded MediAssist AI chat UI
    └── pages/
        ├── DashboardPage.tsx
        ├── PatientsPage.tsx
        ├── DoctorsPage.tsx
        ├── AppointmentsPage.tsx
        ├── BillingPage.tsx
        ├── DocumentsPage.tsx
        ├── AIAssistantPage.tsx
        ├── ReportsPage.tsx
        └── NotificationsAndSettingsPages.tsx
```

---

## Backend API Endpoints

All Gemini calls run strictly on the server so API credentials are never exposed in client bundles.

| Method & Path | Purpose |
| --- | --- |
| `GET /api/ai/status` | Checks whether `GEMINI_API_KEY` is configured on the server (never returns the key). |
| `POST /api/ai/chat` | Powers **MediAssist AI** with conversation history and the live authorized hospital snapshot. |
| `POST /api/ai/analyze-document` | Runs multimodal OCR text extraction and non-clinical administrative summarization on PDFs, images, or text. |
| `POST /api/ai/insights` | Generates dashboard insights, executive monthly reports, or activity summaries via Gemini. |

If `GEMINI_API_KEY` is missing or unset, AI endpoints respond with HTTP `503` and:
> `"AI Assistant configuration is incomplete. Please configure the Gemini API key."`

---

## Getting Started

### 1. Prerequisites
- **Node.js** 18+ (22+ recommended)
- **npm**
- A **Google Gemini API key**

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting platform's **Settings > Secrets** panel):

```bash
cp .env.example .env
```

Set your Gemini API key inside `.env`:
```env
GEMINI_API_KEY="your_actual_gemini_api_key"
APP_URL="http://localhost:3000"
```

> **Security:** Never commit `.env` files, hardcode API keys in frontend code, or prefix private keys with `VITE_`.

### 4. Run in Development
```bash
npm run dev
```
The full-stack server (Express API + Vite middleware) listens on `http://localhost:3000`.

### 5. Build & Run in Production
```bash
npm run build
npm start
```

### 6. Type Check
```bash
npm run lint
```

---

## Demo vs. Live Functionality

| Feature | Mode |
| --- | --- |
| Patient, Doctor, Appointment, Billing, Task, Notification CRUD | Local browser state (`localStorage`) — demo dataset |
| Double-booking guard, Duplicate Patient scan, Payment Alerts, Slot Suggestions | Live client-side algorithms over current records |
| PDF Invoices, PDF Reports & CSV Exports | Live client-side document generation (`jsPDF`) |
| Historical trend charts (Weekly / Monthly / Intake baselines) | Sample baseline series clearly noted in chart subtitles |
| MediAssist AI Chat, OCR Document Summaries, Insights & AI Reports | **Live** via server-side Google Gemini API |
| Appointment Reminder Dispatch (SMS/Email) | Demo preview queue (no external messages sent) |

---

## License

This project is provided for educational and demonstration purposes.
