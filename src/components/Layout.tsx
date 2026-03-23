import React, { useState } from "react";
import {
  Menu,
  X,
  Activity,
  MessageSquare,
  History,
  BarChart3,
  LogOut,
  HeartPulse,
  Users,
  Stethoscope,
  ChevronLeft,
  ChevronRight,
  Shield,
  MapPin,
  Info,
} from "lucide-react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useStore } from "../store/useStore";
import { cn } from "./ui/button";
import { logOut } from "../firebase";

export default function Layout() {
  const { doctor, logout } = useStore();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  if (!doctor) {
    return <Outlet />;
  }

  const handleLogout = async () => {
    await logOut();
    logout();
    navigate("/");
  };

  const navItems = doctor?.role === 'patient' 
    ? [
        { name: "My Portal", path: "/patient-portal", icon: Activity },
        { name: "Find Specialist", path: "/specialists", icon: MapPin },
        { name: "About", path: "/about", icon: Info },
      ]
    : [
        { name: "Dashboard", path: "/dashboard", icon: Activity },
        { name: "Patients", path: "/patients", icon: Users },
        { name: "Clinical Analysis", path: "/symptom-checker", icon: HeartPulse },
        { name: "AI Assistant", path: "/chatbot", icon: MessageSquare },
        { name: "Find Specialist", path: "/specialists", icon: MapPin },
        { name: "Records", path: "/history", icon: History },
        { name: "Analytics", path: "/analytics", icon: BarChart3 },
        { name: "About", path: "/about", icon: Info },
      ];

  if (doctor?.role === 'admin') {
    navItems.push({ name: "Admin Panel", path: "/admin", icon: Shield });
  }

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-teal-800 text-white flex flex-col shadow-2xl transform transition-all duration-300 ease-in-out md:relative md:translate-x-0",
          isSidebarCollapsed ? "w-20" : "w-72",
          isMobileMenuOpen ? "translate-x-0 w-72" : "-translate-x-full md:translate-x-0",
        )}
      >
        <div className={cn("p-6 flex items-center", isSidebarCollapsed ? "justify-center" : "justify-between")}>
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg text-teal-800 shrink-0">
              <Stethoscope size={24} strokeWidth={2.5} />
            </div>
            {!isSidebarCollapsed && (
              <h1 className="text-xl font-bold tracking-tight whitespace-nowrap">MediSense Pro</h1>
            )}
          </div>
          <button
            className="md:hidden text-teal-200 hover:text-white"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 py-3 rounded-xl transition-all duration-200",
                  isSidebarCollapsed ? "justify-center px-0" : "px-4",
                  isActive
                    ? "bg-teal-700 text-white font-medium shadow-sm border border-teal-600"
                    : "text-teal-100 hover:bg-teal-700/50 hover:text-white",
                )
              }
              title={isSidebarCollapsed ? item.name : undefined}
            >
              <item.icon size={20} className="shrink-0" />
              {!isSidebarCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-teal-700/50 flex flex-col gap-2">
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={cn(
              "hidden md:flex items-center gap-3 py-3 rounded-xl text-teal-100 hover:bg-teal-700/50 hover:text-white transition-colors",
              isSidebarCollapsed ? "justify-center px-0" : "px-4"
            )}
            title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
            {!isSidebarCollapsed && <span>Collapse</span>}
          </button>
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 py-3 rounded-xl text-teal-100 hover:bg-teal-700/50 hover:text-white transition-colors",
              isSidebarCollapsed ? "justify-center px-0" : "px-4 w-full"
            )}
            title={isSidebarCollapsed ? "Logout" : undefined}
          >
            <LogOut size={20} className="shrink-0" />
            {!isSidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8 shrink-0 shadow-sm z-10">
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="text-slate-500 hover:text-teal-700 transition-colors p-1"
            >
              <Menu size={24} />
            </button>
            <span className="font-bold text-teal-800 flex items-center gap-2">
              <Stethoscope size={20} /> MediSense
            </span>
          </div>

          <div className="hidden md:block text-sm font-medium text-slate-500">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>

          <div className="flex items-center gap-4 ml-auto">
            <div 
              className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => navigate("/profile")}
              title="Edit Profile"
            >
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-900">
                  {doctor.role === 'patient' ? doctor.name : `Dr. ${doctor.name}`}
                </span>
                <span className="text-xs text-slate-500">
                  {doctor.role === 'patient' ? "Patient" : (doctor.specialty || "General Practice")}
                </span>
              </div>
              <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-teal-800 border-2 border-slate-200 shadow-sm">
                <span className="font-bold text-sm">
                  {doctor.name.charAt(0)}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 md:p-8 bg-slate-50/50">
          <div className="max-w-6xl mx-auto pb-12">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
