import React from "react";
import { HospitalProvider, useHospital } from "./context/HospitalContext";
import { AppShell } from "./components/layout/AppShell";
import { FloatingMediAssistWidget } from "./components/chat/MediAssistChatbot";
import { ToastContainer } from "./components/ui/MotionPrimitives";
import { DashboardPage } from "./pages/DashboardPage";
import { PatientsPage } from "./pages/PatientsPage";
import { DoctorsPage } from "./pages/DoctorsPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { BillingPage } from "./pages/BillingPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { AIAssistantPage } from "./pages/AIAssistantPage";
import { ReportsPage } from "./pages/ReportsPage";
import { NotificationsPage, SettingsPage } from "./pages/NotificationsAndSettingsPages";

const PageRouter: React.FC = () => {
  const { activePage } = useHospital();

  switch (activePage) {
    case "dashboard":
      return <DashboardPage />;
    case "patients":
      return <PatientsPage />;
    case "doctors":
      return <DoctorsPage />;
    case "appointments":
      return <AppointmentsPage />;
    case "billing":
      return <BillingPage />;
    case "documents":
      return <DocumentsPage />;
    case "ai-assistant":
      return <AIAssistantPage />;
    case "reports":
      return <ReportsPage />;
    case "notifications":
      return <NotificationsPage />;
    case "settings":
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <HospitalProvider>
      <AppShell>
        <PageRouter />
      </AppShell>
      <FloatingMediAssistWidget />
      <ToastContainer />
    </HospitalProvider>
  );
}
