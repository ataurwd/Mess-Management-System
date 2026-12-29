import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { Meals } from './components/Meals';
import { Balances } from './components/Balances';
import { Expenses } from './components/Expenses';
import { Categories } from './components/Categories';
import { Members } from './components/Members';
import { HouseRent } from './components/HouseRent';
import { Utilities } from './components/Utilities';
import { Settlement } from './components/Settlement';
import { BazaarSchedule } from './components/BazaarSchedule';
import { CookingSchedule } from './components/CookingSchedule';
import { Settings } from './components/Settings';
import api from './api/client';
import { LogOut, Menu, Plus, ChefHat, Receipt } from 'lucide-react';

export const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<any>(() => {
    try {
      const cached = localStorage.getItem('user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (token) {
      api.get('/v1/user/getProfile')
        .then((res) => {
          if (res.data?.data) {
            setUser(res.data.data);
            localStorage.setItem('user', JSON.stringify(res.data.data));
          }
        })
        .catch(() => {});
    }
  }, [token]);

  const handleLoginSuccess = (userData: any, userToken: string) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  if (!token) {
    return <AuthModal onLoginSuccess={handleLoginSuccess} />;
  }

  const getPageMeta = (pathname: string) => {
    if (pathname.includes('/balances/list')) return { title: 'All Deposits History', section: 'Finance' };
    if (pathname.includes('/balances')) return { title: 'Member Deposits', section: 'Finance' };
    if (pathname.includes('/expenses/list')) return { title: 'All Expenses History', section: 'Finance' };
    if (pathname.includes('/expenses')) return { title: 'Mess Expenses', section: 'Finance' };
    if (pathname.includes('/house-rent')) return { title: 'House Rent Division', section: 'Bills' };
    if (pathname.includes('/utilities')) return { title: 'Utility Bills', section: 'Bills' };
    if (pathname.includes('/settlement')) return { title: 'Financial Settlement Ledger', section: 'Overview' };
    if (pathname.includes('/bazaar-schedule')) return { title: 'Bazaar Duty Schedule', section: 'Kitchen' };
    if (pathname.includes('/cooking-schedule')) return { title: 'Cooking Schedule Calendar', section: 'Kitchen' };
    if (pathname.includes('/meals/summary')) return { title: 'Total Meal Summary', section: 'Kitchen' };
    if (pathname.includes('/meals/list')) return { title: 'All Meal Logs', section: 'Kitchen' };
    if (pathname.includes('/meals')) return { title: 'Daily Meal Log', section: 'Kitchen' };
    if (pathname.includes('/categories')) return { title: 'Category Management', section: 'Setup' };
    if (pathname.includes('/members')) return { title: 'Mess Members Directory', section: 'Setup' };
    if (pathname.includes('/settings')) return { title: 'Account Settings', section: 'Setup' };
    return { title: 'Overview Dashboard', section: 'Workspace' };
  };

  const pageMeta = getPageMeta(location.pathname);
  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex min-h-dvh bg-[#060a13] text-slate-100 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Sidebar + Mobile Bottom Navigation */}
      <Sidebar
        user={user}
        onLogout={handleLogout}
        collapsed={isSidebarCollapsed}
        setCollapsed={setIsSidebarCollapsed}
        mobileOpen={isMobileSidebarOpen}
        setMobileOpen={setIsMobileSidebarOpen}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 bg-[#080d1a]/85 border-b border-slate-800/70 backdrop-blur-xl px-4 lg:px-8 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="hidden lg:flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                <span>MessManager</span>
                <span>/</span>
                <span className="text-emerald-400">{pageMeta.section}</span>
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                {pageMeta.title}
              </h2>
            </div>

            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              Live
            </span>
          </div>

          {/* Right Quick Actions & Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Desktop Quick-Action Pills */}
            <div className="hidden xl:flex items-center gap-2 mr-1">
              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/meals')}
                    className="px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Meals</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/expenses')}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Add Expense</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => navigate('/cooking-schedule')}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>Cooking</span>
              </button>
            </div>

            {user && (
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-800 px-2.5 sm:px-3 py-1.5 rounded-xl hover:border-emerald-500/40 hover:bg-slate-800/80 transition-all group"
                title="Account Settings"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                  {user.username ? user.username[0].toUpperCase() : 'U'}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-white leading-tight">{user.username}</p>
                  <p className="text-[10px] text-slate-400 leading-tight group-hover:text-emerald-400 transition-colors">
                    {user.role === 'admin' ? 'Admin' : 'Member'}
                  </p>
                </div>
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition-all"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Dynamic Route Content */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto min-w-0">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/meals/*" element={<Meals />} />
            <Route path="/balances/*" element={<Balances />} />
            <Route path="/expenses/*" element={<Expenses />} />
            <Route path="/house-rent" element={<HouseRent />} />
            <Route path="/utilities" element={<Utilities />} />
            <Route path="/settlement" element={<Settlement />} />
            <Route path="/bazaar-schedule" element={<BazaarSchedule />} />
            <Route path="/cooking-schedule" element={<CookingSchedule />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/members" element={<Members />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default App;
