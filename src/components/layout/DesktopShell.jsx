import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  FileText,
  ShoppingCart,
  Package,
  Layers,
  Users,
  CreditCard,
  BookOpen,
  BarChart3,
  Sprout,
  Settings,
  CheckCircle2,
  Bell,
  LogOut,
  Calendar,
  Languages,
  Minus,
  Square,
  X,
  Leaf,
  Menu,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { translations } from '../../i18n/translations';
import { todayDisplayDate } from '../../utils/formatters';

function isElectronApp() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.electronAPI) || navigator.userAgent.toLowerCase().includes('electron');
}

export default function DesktopShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, language, toggleLanguage, toasts, removeToast, addToast } = useAppStore();
  const t = translations[language] || translations.en;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const showWindowBar = isElectronApp();

  // Global keyboard shortcuts (F2 = New Bill, F3 = Purchase, F4 = Payments)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        navigate('/new-bill');
      } else if (e.key === 'F3') {
        e.preventDefault();
        navigate('/purchase');
      } else if (e.key === 'F4') {
        e.preventDefault();
        navigate('/payments');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const navItems = [
    { to: '/dashboard', label: t.nav.dashboard, icon: Home },
    { to: '/new-bill', label: t.nav.newBill, icon: FileText, matchPrefix: ['/new-bill', '/bill-preview'] },
    { to: '/purchase', label: t.nav.purchase, icon: ShoppingCart },
    { to: '/items', label: t.nav.items, icon: Package, matchPrefix: ['/items', '/batches'] },
    { to: '/stock', label: t.nav.stock, icon: Layers },
    { to: '/parties', label: t.nav.parties, icon: Users },
    { to: '/payments', label: t.nav.payments, icon: CreditCard },
    { to: '/ledger', label: t.nav.ledger, icon: BookOpen },
    { to: '/reports', label: t.nav.reports, icon: BarChart3 },
    { to: '/sathi', label: t.nav.sathi, icon: Sprout },
    { to: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F8F4] text-[#1A2E22] overflow-x-hidden">
      {/* Electron-only Window Title Bar (hidden in browser & on mobile) */}
      {showWindowBar && (
        <div className="no-print hidden lg:flex h-8 bg-[#165B33] text-white items-center justify-between px-3 select-none shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium tracking-wide">
            <span className="w-4 h-4 rounded bg-white/15 flex items-center justify-center">
              <Leaf className="w-3 h-3 text-emerald-200" />
            </span>
            <span>Krushi Seva Kendra - Nisarg Agro</span>
            <span className="text-emerald-200/80">• {t.common.nonGst}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-medium mr-2 cursor-pointer transition-colors"
              title="Switch Language (English / मराठी)"
            >
              <Languages className="w-3 h-3" />
              <span>{language === 'en' ? 'मराठी' : 'English'}</span>
            </button>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-white/15 rounded cursor-default">
              <Minus className="w-3.5 h-3.5" />
            </span>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-white/15 rounded cursor-default">
              <Square className="w-3 h-3" />
            </span>
            <span className="w-7 h-6 flex items-center justify-center hover:bg-red-500/80 rounded cursor-default">
              <X className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Top Bar (shown below lg) */}
      <header className="no-print lg:hidden h-14 bg-white border-b border-[#DDE8E0] px-3 flex items-center justify-between sticky top-0 z-30 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="w-11 h-11 -ml-1 rounded-xl flex items-center justify-center text-[#1B5E32] hover:bg-emerald-50 cursor-pointer shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="w-9 h-9 rounded-lg bg-[#1B5E32] text-white flex flex-col items-center justify-center relative shrink-0">
            <Leaf className="w-2.5 h-2.5 text-lime-300 absolute top-0.5" />
            <span className="font-extrabold text-xs tracking-tight mt-1">NA</span>
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-sm text-[#143D23] leading-tight truncate">
              {t.appName}
            </div>
            <div className="text-[10px] font-semibold text-[#2E6F44] leading-tight truncate">
              {t.appSub}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="h-10 px-2.5 rounded-lg bg-emerald-50 text-[#1B5E32] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'मराठी' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={() => addToast('3 alerts active: Check Stock & Udhari', 'warning')}
            className="relative w-11 h-11 rounded-xl flex items-center justify-center text-slate-700 hover:bg-emerald-50 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
              3
            </span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex min-h-0 overflow-x-hidden relative">
        {/* Mobile Backdrop */}
        {mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            className="no-print fixed inset-0 z-40 bg-black/50 lg:hidden"
          />
        )}

        {/* Left Sidebar (fixed on lg+, slide-in drawer below lg) */}
        <aside
          className={`no-print w-[240px] lg:w-[228px] bg-white border-r border-[#DDE8E0] flex flex-col justify-between shrink-0 fixed inset-y-0 left-0 z-50 transition-transform duration-200 lg:static lg:translate-x-0 overflow-y-auto ${
            mobileNavOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          <div>
            {/* Brand Header */}
            <div className="px-4 py-3.5 border-b border-[#EDF3EE] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#1B5E32] text-white flex flex-col items-center justify-center shadow-xs relative shrink-0">
                  <Leaf className="w-3 h-3 text-lime-300 absolute top-1" />
                  <span className="font-extrabold text-base tracking-tight mt-1.5">NA</span>
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[15px] text-[#143D23] leading-tight truncate">
                    {t.appName}
                  </div>
                  <div className="text-[11px] font-semibold text-[#2E6F44] leading-tight truncate">
                    {t.appSub}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    {t.location}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation */}
            <nav className="p-2.5 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isPrefixMatch = item.matchPrefix?.some((p) =>
                  location.pathname.startsWith(p)
                );
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) => {
                      const active = isActive || isPrefixMatch;
                      return `flex items-center gap-2.5 px-3 py-2.5 lg:py-2 rounded-lg text-[13px] font-medium transition-all ${
                        active
                          ? 'bg-[#1B5E32] text-white shadow-xs'
                          : 'text-[#2C3E32] hover:bg-[#EEF6F0] hover:text-[#1B5E32]'
                      }`;
                    }}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="p-3 border-t border-[#EDF3EE] space-y-2.5">
            {!showWindowBar && (
              <button
                type="button"
                onClick={toggleLanguage}
                className="hidden lg:flex w-full items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-[#DDE8E0] text-[#1B5E32] text-[11px] font-bold cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{language === 'en' ? 'Switch to मराठी' : 'Switch to English'}</span>
              </button>
            )}

            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#E9F6EC] text-[#1B5E32] text-[11px] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
              <span className="truncate">{t.common.backedUp}</span>
            </div>

            <div className="flex items-center justify-between px-1 py-1">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#1B5E32] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user?.initials || 'RR'}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {user?.name || 'Ritesh Rajput'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {user?.role || 'Owner'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title={t.common.logout}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[10px] text-center text-slate-500 pt-0.5">
              {t.poweredBy}
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0">
          <div className="max-w-[1440px] mx-auto p-3 sm:p-4 lg:p-5">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="no-print fixed bottom-4 right-4 left-4 sm:left-auto z-50 space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            onClick={() => removeToast(toast.id)}
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 cursor-pointer transition-all ${
              toast.type === 'error'
                ? 'bg-red-600 text-white border-red-700'
                : toast.type === 'warning'
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-[#1B5E32] text-white border-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Reusable Top Right Utility Bar (Live Date, Bell, Logout) used on Dashboard & New Bill
 */
export function TopUtilityBar({ alertCount = 3, onBellClick }) {
  const navigate = useNavigate();
  const { logout, language } = useAppStore();
  const t = translations[language] || translations.en;

  return (
    <div className="flex flex-wrap items-center gap-2 shrink-0">
      <div className="flex items-center gap-2 bg-white border border-[#D7E4DB] rounded-lg px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs min-h-[40px]">
        <Calendar className="w-3.5 h-3.5 text-[#1B5E32]" />
        <span>{todayDisplayDate()}</span>
      </div>
      <button
        type="button"
        onClick={onBellClick}
        className="hidden lg:inline-flex relative p-2 bg-white border border-[#D7E4DB] rounded-lg hover:bg-emerald-50 cursor-pointer transition-colors"
        title="Notifications"
      >
        <Bell className="w-4 h-4 text-slate-700" />
        {alertCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {alertCount}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          logout();
          navigate('/login');
        }}
        className="flex items-center gap-1.5 bg-white border border-[#D7E4DB] hover:border-emerald-600 hover:bg-emerald-50 text-[#1B5E32] rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer transition-colors min-h-[40px]"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>{t.common.logout}</span>
      </button>
    </div>
  );
}
