import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import { checkIsAdmin } from '../utils/auth';
import {
  Wallet,
  Receipt,
  UtensilsCrossed,
  Calculator,
  ArrowUpRight,
  RefreshCw,
  TrendingUp,
  Activity,
  CheckCircle,
  Users,
  Sparkles,
  RotateCcw,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  X,
  ChefHat,
  Scale,
  Plus,
  ArrowRight,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isAdmin = checkIsAdmin();

  const [activityTab, setActivityTab] = useState<'deposits' | 'expenses'>('deposits');
  const [showResetModal, setShowResetModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');

  // Single aggregated dashboard request
  const { data: dashboardData, isLoading, isRefetching } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/v1/mess/dashboard');
      const d = res.data?.data || {};
      return {
        messTotalBalance: Number(d.messTotalBalance) || 0,
        messTotalExpense: Number(d.messTotalExpense) || 0,
        totalMeals: Number(d.totalMeals) || 0,
        mealRate: Number(d.mealRate) || 0,
        currentAvailableBalance: Number(d.currentAvailableBalance) || 0,
        usersCount: Number(d.usersCount) || 0,
        recentDeposits: Array.isArray(d.recentDeposits) ? d.recentDeposits : [],
        recentExpenses: Array.isArray(d.recentExpenses) ? d.recentExpenses : [],
        notices: Array.isArray(d.notices) ? d.notices : [],
      };
    },
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  const summary = dashboardData || {
    messTotalBalance: 0,
    messTotalExpense: 0,
    currentAvailableBalance: 0,
    totalMeals: 0,
    mealRate: 0,
    usersCount: 0,
    recentDeposits: [],
    recentExpenses: [],
    notices: [],
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const resetMutation = useMutation({
    mutationFn: async (password: string) => {
      const res = await api.post('/v1/mess/reset', { password });
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to reset mess data');
      }
      return res.data;
    },
    onSuccess: (res) => {
      const counts = res?.data || {};
      const totalDeleted = Object.values(counts).reduce(
        (sum: number, val: any) => sum + (Number(val) || 0),
        0
      );
      setShowResetModal(false);
      setAdminPassword('');
      setResetError('');
      setResetSuccessMsg(
        `All monthly data reset successfully (${totalDeleted} records cleared). Ready for the new month!`
      );
      queryClient.invalidateQueries();
    },
    onError: (err: any) => {
      setResetError(
        err?.response?.data?.message || err?.message || 'Incorrect password or failed to reset data'
      );
    },
  });

  const handleOpenResetModal = () => {
    setAdminPassword('');
    setShowPassword(false);
    setResetError('');
    setShowResetModal(true);
  };

  const handleConfirmReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword.trim()) {
      setResetError('Please enter your admin password to confirm.');
      return;
    }
    setResetError('');
    resetMutation.mutate(adminPassword);
  };

  const pinnedNotice = summary.notices[0];
  const utilizationPct =
    summary.messTotalBalance > 0
      ? Math.min((summary.messTotalExpense / summary.messTotalBalance) * 100, 100)
      : 0;
  const rawUtilization =
    summary.messTotalBalance > 0
      ? ((summary.messTotalExpense / summary.messTotalBalance) * 100).toFixed(1)
      : '0.0';
  const avgExpensePerMember =
    summary.usersCount > 0 ? Math.round(summary.messTotalExpense / summary.usersCount) : 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Executive Command Header Card */}
      <section className="glass-card relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div
          className="absolute -top-24 -right-20 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 left-1/3 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                Live Mess Pulse
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/70">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                30s Auto-Sync
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Mess Financial Overview
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
              Real-time member deposits, bazaar expenses, meal rate calculation, and monthly settlement tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || isRefetching}
              className="px-4 py-2.5 bg-slate-800/90 hover:bg-slate-700/90 text-white font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 text-emerald-400 ${isRefetching ? 'animate-spin' : ''}`} />
              <span>Sync Now</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenResetModal}
                className="px-4 py-2.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-xs rounded-xl border border-rose-500/30 transition-all flex items-center gap-2"
                title="Delete all monthly records to start a fresh month (Admin password required)"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Month</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Action Strip (Great for Mobile & Desktop) */}
        <div className="relative z-10 mt-5 pt-4 border-t border-slate-800/70 flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => navigate('/meals')}
                className="px-3.5 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/25 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Bulk Add Meals</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/balances')}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/25 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Add Deposit</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/expenses')}
                className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Add Expense</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => navigate('/cooking-schedule')}
            className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/80 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <ChefHat className="w-3.5 h-3.5 text-amber-400" />
            <span>Cooking Calendar</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/settlement')}
            className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700/80 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Scale className="w-3.5 h-3.5 text-teal-400" />
            <span>Settlement Ledger</span>
          </button>
        </div>
      </section>

      {/* Reset Success Banner */}
      {resetSuccessMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-emerald-300 text-xs font-semibold">
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{resetSuccessMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setResetSuccessMsg('')}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg"
            aria-label="Dismiss reset message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pinned Notice Banner */}
      {pinnedNotice && (
        <div className="glass-card p-4 rounded-2xl border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-amber-500/15 border border-amber-500/30 text-amber-400 rounded-xl shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase text-amber-300 tracking-wider">
                  {pinnedNotice.title}
                </span>
                <span className="text-[10px] text-slate-400">
                  {new Date(pinnedNotice.date).toLocaleDateString()}
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-0.5 truncate">{pinnedNotice.content}</p>
            </div>
          </div>
          <span className="hidden sm:inline-flex text-[10px] text-amber-300 font-bold px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 rounded-lg shrink-0">
            Pinned
          </span>
        </div>
      )}

      {/* 4 Premium Bento KPI Cards (2x2 on Mobile, 4-col on Desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {/* 1. Total Deposits */}
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-6">
          <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-emerald-500/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Deposits
            </span>
            <div className="p-2 sm:p-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-xl shrink-0">
              <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
              ৳{isLoading ? '...' : summary.messTotalBalance.toLocaleString()}
            </div>
            <p className="text-[11px] font-semibold text-emerald-400 mt-1.5 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Collected funds</span>
            </p>
          </div>
        </div>

        {/* 2. Total Expenses */}
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-6">
          <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-rose-500/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Expenses
            </span>
            <div className="p-2 sm:p-2.5 bg-rose-500/10 border border-rose-500/25 text-rose-400 rounded-xl shrink-0">
              <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
              ৳{isLoading ? '...' : summary.messTotalExpense.toLocaleString()}
            </div>
            <p className="text-[11px] font-semibold text-rose-400 mt-1.5 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bazaar &amp; bills</span>
            </p>
          </div>
        </div>

        {/* 3. Total Meals */}
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-6">
          <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-blue-500/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Meals
            </span>
            <div className="p-2 sm:p-2.5 bg-blue-500/10 border border-blue-500/25 text-blue-400 rounded-xl shrink-0">
              <UtensilsCrossed className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
              {isLoading ? '...' : summary.totalMeals}{' '}
              <span className="text-xs font-bold text-slate-400">Meals</span>
            </div>
            <p className="text-[11px] font-semibold text-blue-400 mt-1.5 truncate">
              Logged this month
            </p>
          </div>
        </div>

        {/* 4. Live Meal Rate (Featured Spotlight Card) */}
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 border-emerald-500/35 bg-gradient-to-br from-emerald-950/60 via-slate-900/95 to-slate-950">
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-emerald-400/15 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-300">
              Live Meal Rate
            </span>
            <div className="p-2 sm:p-2.5 bg-emerald-400/15 border border-emerald-400/35 text-emerald-300 rounded-xl shrink-0">
              <Calculator className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-3 sm:mt-4">
            <div className="text-xl sm:text-3xl font-black text-emerald-400 tracking-tight tabular-nums">
              ৳{isLoading ? '...' : summary.mealRate.toFixed(2)}
            </div>
            <p className="text-[11px] font-semibold text-slate-300 mt-1.5 truncate">
              Per single meal
            </p>
          </div>
        </div>
      </section>

      {/* Main 12-Col Bento Grid: Financial Breakdown + Tabbed Activity Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Left 7 Cols: Financial Health & Formula */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-xl shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-white text-base sm:text-lg">
                  Financial Health &amp; Meal Formula
                </h2>
                <p className="text-xs text-slate-400">
                  Deposit pool utilization and live per-meal cost breakdown
                </p>
              </div>
            </div>
          </div>

          {/* Formula Pill */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/25 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
              <span className="uppercase tracking-wider">Dynamic Meal Rate</span>
              <span className="px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/30 rounded-md text-[10px]">
                Auto Calculated
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs text-slate-300">
              <span className="tabular-nums">
                ৳{summary.messTotalExpense.toLocaleString()} ÷ {summary.totalMeals} Meals
              </span>
              <span className="font-extrabold text-sm text-emerald-300 bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30 self-start sm:self-auto tabular-nums">
                = ৳{summary.mealRate.toFixed(2)} / meal
              </span>
            </div>
          </div>

          {/* Utilization Bar */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-300">Budget Utilization</span>
              <span className="text-emerald-400 tabular-nums">{rawUtilization}% spent</span>
            </div>
            <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
          </div>

          {/* 3 Compact Metric Sub-Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800/80">
            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/80">
              <span className="text-[11px] font-semibold text-slate-400 block">Available Cash</span>
              <p
                className={`text-xl font-black mt-1 tabular-nums ${
                  summary.currentAvailableBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ৳{summary.currentAvailableBalance.toLocaleString()}
              </p>
              <span className="text-[10px] text-slate-500">Deposits − Expenses</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/80">
              <span className="text-[11px] font-semibold text-slate-400 block">Mess Members</span>
              <p className="text-xl font-black text-teal-400 mt-1 tabular-nums flex items-center gap-1.5">
                <Users className="w-4 h-4 text-teal-400 shrink-0" />
                {summary.usersCount}
              </p>
              <span className="text-[10px] text-slate-500">Active accounts</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800/80">
              <span className="text-[11px] font-semibold text-slate-400 block">Avg Spend / Member</span>
              <p className="text-xl font-black text-blue-400 mt-1 tabular-nums">
                ৳{avgExpensePerMember.toLocaleString()}
              </p>
              <span className="text-[10px] text-slate-500">This month</span>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Switchable Recent Activity Feed */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-white text-base sm:text-lg">Recent Activity</h2>
              <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setActivityTab('deposits')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    activityTab === 'deposits'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Deposits
                </button>
                <button
                  type="button"
                  onClick={() => setActivityTab('expenses')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    activityTab === 'expenses'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Expenses
                </button>
              </div>
            </div>

            {activityTab === 'deposits' ? (
              summary.recentDeposits.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No deposit records found yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {summary.recentDeposits.map((d: any) => (
                    <div
                      key={d._id}
                      className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {(d.username || 'M')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{d.username || 'Member'}</p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {d.category || 'General Deposit'}
                          </p>
                        </div>
                      </div>
                      <span className="font-extrabold text-sm text-emerald-400 tabular-nums shrink-0">
                        +৳{Number(d.amount).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : summary.recentExpenses.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No expense records found yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {summary.recentExpenses.map((ex: any) => (
                  <div
                    key={ex._id}
                    className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800/80 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/25 text-rose-300 font-bold text-xs flex items-center justify-center shrink-0">
                        <Receipt className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {ex.summary || ex.itemDetails || 'Bazaar'}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          By {ex.username || 'Member'}
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-sm text-rose-400 tabular-nums shrink-0">
                      -৳{Number(ex.amount).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate(activityTab === 'deposits' ? '/balances/list' : '/expenses/list')}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center gap-2 transition-colors"
          >
            <span>View All {activityTab === 'deposits' ? 'Deposits' : 'Expenses'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Admin Password Confirmation Modal for Month Reset */}
      {showResetModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-rose-500/30 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-white">Reset All Monthly Data</h3>
                  <p className="text-xs text-slate-400">Start fresh for the new month</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                disabled={resetMutation.isPending}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/20 text-xs text-slate-300 space-y-1.5">
              <p className="font-bold text-rose-300">This will permanently delete:</p>
              <p className="text-slate-300 leading-relaxed">
                All Deposits, Expenses, Daily Meals, House Rent Payments, Utility Bills &amp; Payments, Bazaar Schedules, Cooking Schedules, and Notices.
              </p>
              <p className="text-[11px] text-emerald-400 font-semibold pt-1">
                Mess Members, Categories, and House Rent Settings will be kept intact.
              </p>
            </div>

            {resetError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-300">
                {resetError}
              </div>
            )}

            <form onSubmit={handleConfirmReset} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-rose-400" />
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoFocus
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter your admin password"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  disabled={resetMutation.isPending}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetMutation.isPending || !adminPassword.trim()}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-900/40 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className={`w-4 h-4 ${resetMutation.isPending ? 'animate-spin' : ''}`} />
                  {resetMutation.isPending ? 'Resetting...' : 'Confirm & Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
