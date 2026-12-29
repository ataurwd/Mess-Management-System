import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Wallet,
  Receipt,
  Tags,
  Users,
  Home,
  Zap,
  Scale,
  ShoppingBag,
  ChefHat,
  LogOut,
  Building2,
  ChevronRight,
  ChevronLeft,
  Settings,
  LayoutGrid,
  X,
} from 'lucide-react';

interface SidebarProps {
  user: any;
  onLogout: () => void;
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
}

const MENU_GROUPS = [
  {
    title: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/settlement', label: 'Financial Ledger', icon: Scale },
    ],
  },
  {
    title: 'Daily & Kitchen',
    items: [
      { path: '/meals', label: 'Daily Meals', icon: UtensilsCrossed },
      { path: '/cooking-schedule', label: 'Cooking Schedule', icon: ChefHat },
      { path: '/bazaar-schedule', label: 'Bazaar Schedule', icon: ShoppingBag },
    ],
  },
  {
    title: 'Finance & Mess',
    items: [
      { path: '/balances', label: 'Mill Deposit', icon: Wallet },
      { path: '/expenses', label: 'Mill Expenses', icon: Receipt },
      { path: '/house-rent', label: 'House Rent', icon: Home },
      { path: '/utilities', label: 'Utility Bills', icon: Zap },
      { path: '/categories', label: 'Categories', icon: Tags },
      { path: '/members', label: 'Mess Members', icon: Users },
      { path: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_TABS = [
  { path: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { path: '/meals', label: 'Meals', icon: UtensilsCrossed },
  { path: '/cooking-schedule', label: 'Cooking', icon: ChefHat },
  { path: '/settlement', label: 'Ledger', icon: Scale },
];

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  onLogout,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const location = useLocation();
  const isMoreActive = !MOBILE_TABS.some((t) => location.pathname.startsWith(t.path));

  return (
    <>
      {/* Backdrop for Mobile Drawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50"
          aria-hidden="true"
        />
      )}

      {/* Desktop Left Rail & Mobile Slide-Over Drawer */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed lg:sticky top-0 left-0 h-dvh bg-[#080d1a]/95 border-r border-slate-800/80 flex flex-col backdrop-blur-2xl z-50 transition-all duration-300 ease-in-out shrink-0 ${
          collapsed ? 'lg:w-[4.75rem]' : 'lg:w-64'
        } ${
          mobileOpen ? 'translate-x-0 w-72 shadow-2xl shadow-black' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-slate-800/70 flex items-center justify-between shrink-0">
          <div className={`flex items-center gap-3 overflow-hidden ${collapsed ? 'lg:justify-center lg:w-full' : ''}`}>
            <div className="p-2.5 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-lg shadow-emerald-600/25 text-slate-950 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="truncate">
                <span className="font-extrabold text-base text-white tracking-tight block leading-tight">
                  MessManager
                </span>
                <span className="text-[10px] text-emerald-400 font-bold tracking-widest uppercase block">
                  Smart Workspace
                </span>
              </div>
            )}
          </div>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className={`hidden lg:flex p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors border border-slate-700/70 ${
              collapsed ? 'absolute -right-3 top-5 shadow-md z-10' : ''
            }`}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Categorized Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto overflow-x-hidden">
          {MENU_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {(!collapsed || mobileOpen) && (
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed && !mobileOpen ? item.label : undefined}
                    className={({ isActive }) =>
                      `w-full flex items-center ${
                        collapsed && !mobileOpen ? 'justify-center px-0' : 'justify-between px-3.5'
                      } py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-300 border border-emerald-500/35 shadow-sm shadow-emerald-950/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/55 border border-transparent'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-4 h-4 transition-colors shrink-0 ${
                              isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-emerald-400'
                            }`}
                          />
                          {(!collapsed || mobileOpen) && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>
                        {(!collapsed || mobileOpen) && isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom User Summary & Sign Out (Mobile Drawer + Expanded Desktop) */}
        <div className="p-3 border-t border-slate-800/70 shrink-0">
          {(!collapsed || mobileOpen) && user ? (
            <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {user.username ? user.username[0].toUpperCase() : 'U'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{user.username || 'Member'}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    {user.role === 'admin' ? 'Mess Admin' : 'Member'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/25 transition-colors"
                title="Sign Out"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center p-2.5 rounded-xl text-rose-400 hover:bg-rose-500/15 transition-colors"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 safe-bottom-bar bg-[#080d1a]/95 backdrop-blur-2xl border-t border-slate-800/80 shadow-[0_-10px_30px_rgba(0,0,0,0.6)]"
      >
        <div className="grid grid-cols-5 items-center gap-1 pt-1.5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
                    isActive
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-bold transition-colors ${
              mobileOpen || isMoreActive
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            aria-label="Open all menu items"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
};
