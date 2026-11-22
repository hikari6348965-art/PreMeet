import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard, CalendarClock, Users, Plug, Settings as SettingsIcon,
  ShieldCheck, LogOut, FileText, Menu, X, CreditCard,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "../Logo";
import "../../../styles/DashboardLayout.css";

const nav = [
  { to: "/app", icon: LayoutDashboard, label: "Dashboard", end: true, testid: "nav-dashboard" },
  { to: "/app/meetings", icon: CalendarClock, label: "Meetings", testid: "nav-meetings" },
  { to: "/app/clients", icon: Users, label: "Client Memory", testid: "nav-clients" },
  { to: "/app/integrations", icon: Plug, label: "Integrations", testid: "nav-integrations" },
  { to: "/app/billing", icon: CreditCard, label: "Billing", testid: "nav-billing" },
  { to: "/app/settings", icon: SettingsIcon, label: "Settings", testid: "nav-settings" },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => { await logout(); navigate("/login"); };

  const navContent = (
    <>
      <div className="sidebar-brand">
        <Logo tone="ink" className="h-7" />
      </div>
      <nav className="sidebar-nav">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            data-testid={item.testid}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? "active" : ""}`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
        {user?.role === "admin" && (
          <NavLink
            to="/app/admin"
            data-testid="nav-admin"
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `sidebar-nav-item ${isActive ? "active" : ""}`
            }
          >
            <ShieldCheck className="h-[18px] w-[18px]" />
            Admin
          </NavLink>
        )}
      </nav>
      <div className="sidebar-account">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <div className="sidebar-user-copy">
            <p data-testid="sidebar-user-name">{user?.name}</p>
            <p>{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          data-testid="logout-button"
          className="sidebar-signout"
        >
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="sidebar hidden lg:flex">
        {navContent}
      </aside>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <aside className="sidebar relative lg:hidden">{navContent}</aside>
        </div>
      )}

      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between px-4 h-14 border-b border-border bg-card/80 backdrop-blur">
          <div className="flex items-center gap-2">
            <Logo tone="ink" className="h-6" testid="mobile-header-logo" />
          </div>
          <button onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle" className="p-2">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto" style={{ padding: "25px" }}>
          <div key={location.pathname} className="bc-fade"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
