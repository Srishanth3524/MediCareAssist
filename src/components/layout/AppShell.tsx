import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Settings,
  Stethoscope,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useHospital } from "../../context/HospitalContext";
import { AVATAR_ASSETS } from "../../data/seedData";
import { NavPage } from "../../types/hospital";
import { HealthcareBackground3D } from "../three/HealthcareBackground3D";

const NAV_ITEMS: { id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "Patients", icon: Users },
  { id: "doctors", label: "Doctors", icon: Stethoscope },
  { id: "appointments", label: "Appointments", icon: CalendarClock },
  { id: "billing", label: "Billing & Payments", icon: CreditCard },
  { id: "documents", label: "Medical Documents", icon: FileText },
  { id: "ai-assistant", label: "AI Assistant", icon: Bot },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Settings", icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    sidebarCollapsed,
    setSidebarCollapsed,
    settings,
    toggleTheme,
    notifications,
    patients,
    doctors,
    appointments,
    invoices,
  } = useHospital();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: { id: string; label: string; meta: string; page: NavPage }[] = [];

    patients
      .filter((p) => p.fullName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) =>
        results.push({ id: p.id, label: p.fullName, meta: `Patient · ${p.id} · ${p.department}`, page: "patients" })
      );

    doctors
      .filter((d) => d.name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((d) =>
        results.push({ id: d.id, label: d.name, meta: `Doctor · ${d.specialization}`, page: "doctors" })
      );

    appointments
      .filter((a) => a.patientName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((a) =>
        results.push({ id: a.id, label: `${a.patientName} — ${a.date}`, meta: `Appointment · ${a.status}`, page: "appointments" })
      );

    invoices
      .filter((i) => i.id.toLowerCase().includes(q) || i.patientName.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((i) =>
        results.push({ id: i.id, label: `${i.id} · ${i.patientName}`, meta: `Invoice · ${i.status}`, page: "billing" })
      );

    return results.slice(0, 7);
  }, [appointments, doctors, globalSearch, invoices, patients]);

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    setSearchFocused(false);
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 px-4">
        <button
          onClick={() => handleNavigate("dashboard")}
          className="flex items-center gap-2.5 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-lg"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A1D37] via-[#1D5B9B] to-[#0D9488] text-white shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
              <rect x="9.5" y="3" width="5" height="18" rx="1.4" />
              <rect x="3" y="9.5" width="18" height="5" rx="1.4" />
            </svg>
          </div>
          {!collapsed && (
            <span className="truncate font-display text-[15px] font-bold tracking-tight text-[#0A1D37] dark:text-white">
              {settings.hospitalName}
            </span>
          )}
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                active
                  ? "bg-gradient-to-r from-[#0A1D37] to-[#1D5B9B] text-white shadow-sm dark:from-[#1D5B9B] dark:to-[#0D9488]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0A1D37] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
              } ${collapsed ? "justify-center px-2" : ""}`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  active
                    ? "text-teal-300 dark:text-white"
                    : "text-slate-500 group-hover:text-[#1D5B9B] dark:text-slate-400 dark:group-hover:text-teal-400"
                }`}
              />
              {!collapsed && (
                <span className="flex-1 truncate text-left whitespace-nowrap">{item.label}</span>
              )}
              {!collapsed && item.id === "notifications" && unreadCount > 0 && (
                <span
                  className={`tabular-nums text-xs font-semibold ${
                    active ? "text-teal-200" : "text-teal-700 dark:text-teal-400"
                  }`}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Profile & collapse footer */}
      <div className="border-t border-slate-200/80 dark:border-slate-800/80 p-3 space-y-2">
        {!collapsed ? (
          <button
            onClick={() => handleNavigate("settings")}
            className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
          >
            <img
              src={AVATAR_ASSETS.admin}
              alt={settings.adminName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#0A1D37] dark:text-white">
                {settings.adminName}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {settings.adminRole}
              </p>
            </div>
          </button>
        ) : (
          <div className="flex justify-center py-1">
            <img
              src={AVATAR_ASSETS.admin}
              alt={settings.adminName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          </div>
        )}

        <button
          onClick={() => setSidebarCollapsed((p) => !p)}
          className="hidden lg:flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200/80 dark:border-slate-800 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-[#0A1D37] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && <span>Collapse sidebar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#F4F7FB] text-[#0A1D37] dark:bg-[#061121] dark:text-slate-100 transition-colors duration-200">
      {/* Subtle 3D healthcare ambient background */}
      <HealthcareBackground3D
        isDark={settings.theme === "dark"}
        reducedMotion={settings.reducedMotion3D}
      />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-[#09182C] border-r border-slate-200/80 dark:border-slate-800/80 transition-[width] duration-200 ${
            sidebarCollapsed ? "w-[74px]" : "w-[258px]"
          }`}
        >
          {renderSidebarContent(sidebarCollapsed)}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-[#061121]/60"
              />
              <motion.aside
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 w-[268px] max-w-[82vw] h-full bg-white dark:bg-[#09182C] shadow-2xl"
              >
                {renderSidebarContent(false)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#09182C]/95 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Global Search */}
              <div className="relative w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search patients, doctors, appointments, invoices..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F4F7FB] dark:bg-[#0D213B] py-2 pl-9 pr-3 text-sm text-[#0A1D37] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D5B9B] focus:outline-none focus:ring-2 focus:ring-[#1D5B9B]/15 dark:focus:border-teal-500 transition-colors"
                />
                {globalSearch && (
                  <button
                    onClick={() => setGlobalSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {searchFocused && searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1D33] shadow-xl overflow-hidden z-40">
                    {searchResults.map((res) => (
                      <button
                        key={`${res.page}-${res.id}`}
                        onMouseDown={() => handleNavigate(res.page)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#0A1D37] dark:text-white">
                            {res.label}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {res.meta}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-[#1D5B9B] dark:text-teal-400">
                          Open
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                onClick={toggleTheme}
                aria-label={settings.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                title={settings.theme === "dark" ? "Light mode" : "Dark mode"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 text-slate-600 hover:bg-slate-100 hover:text-[#0A1D37] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
              >
                {settings.theme === "dark" ? (
                  <Sun className="h-[18px] w-[18px]" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" />
                )}
              </button>

              <button
                onClick={() => handleNavigate("notifications")}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 text-slate-600 hover:bg-slate-100 hover:text-[#0A1D37] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleNavigate("settings")}
                className="hidden sm:flex items-center gap-2.5 rounded-xl pl-1.5 pr-3 py-1 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              >
                <img
                  src={AVATAR_ASSETS.admin}
                  alt={settings.adminName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
                <span className="text-sm font-medium text-[#0A1D37] dark:text-slate-100 whitespace-nowrap">
                  {settings.adminName}
                </span>
              </button>
            </div>
          </header>

          {/* Page Viewport */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1520px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 10, rotateX: settings.reducedMotion3D ? 0 : 1.5 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
};
