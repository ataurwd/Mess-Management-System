import React, { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import { User } from '../types';
import { getCurrentUser } from '../utils/auth';
import { DatePicker } from './DatePicker';
import { 
  UtensilsCrossed, 
  Plus, 
  Calendar, 
  User as UserIcon, 
  CheckCircle2, 
  ListFilter, 
  Trash2, 
  Search, 
  RefreshCw,
  PieChart,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  UserCheck,
  Filter,
  XCircle
} from 'lucide-react';

interface MealLogItem {
  _id: string;
  userId: string;
  username?: string;
  numberOfMeal: number;
  date: string;
}

type SortField = 'date' | 'name' | 'meals';
type SortOrder = 'asc' | 'desc';

export const Meals: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.role === 'admin';

  const isSummaryView = location.pathname.includes('/summary');
  const isListView = location.pathname.includes('/list') || (!isAdmin && !isSummaryView);

  // Input States for Bulk Log Meal Form
  const [mealCounts, setMealCounts] = useState<Record<string, string>>({});
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Filter States
  const [filterUserId, setFilterUserId] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Sorting state
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // 1. TanStack Query: Fetch Users
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/v1/user/getUsers');
      return res.data?.data || [];
    },
  });

  React.useEffect(() => {
    if (users.length > 0) {
      setMealCounts((prev) => {
        const next = { ...prev };
        let changed = false;
        users.forEach((u) => {
          if (next[u._id] === undefined) {
            next[u._id] = '0';
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [users]);

  // 2. TanStack Query: Fetch Meals
  const { data: mealsList = [], isLoading: fetchingList } = useQuery<MealLogItem[]>({
    queryKey: ['meals'],
    queryFn: async () => {
      const res = await api.get('/v1/meal/getMeals');
      const list = res.data?.data;
      return Array.isArray(list) ? list : [];
    },
  });

  // 3. TanStack Query: Fetch Current Meal Rate for Summary calculations
  const { data: mealRate = 0 } = useQuery<number>({
    queryKey: ['mealRate'],
    queryFn: async () => {
      const res = await api.get('/v1/meal/mealRateInMonth');
      const val = res.data?.data?.mealRate || res.data?.data;
      return typeof val === 'number' ? val : (parseFloat(val) || 0);
    },
  });

  // 4. TanStack Mutation: Bulk Add Meals for Selected Date
  const addBulkMealsMutation = useMutation({
    mutationFn: async (payload: { date: string; meals: Array<{ userId: string; numberOfMeal: number }> }) => {
      const res = await api.post('/v1/meal/addBulkMeals', payload);
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to add meals');
      }
      return res.data;
    },
    onSuccess: (res) => {
      setMessage(res?.message || 'All member meals logged successfully!');
      setError('');
      const resetMap: Record<string, string> = {};
      users.forEach((u) => {
        resetMap[u._id] = '0';
      });
      setMealCounts(resetMap);

      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['mealRate'] });
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || err.message || 'Error submitting meals');
    },
  });

  // 5. TanStack Mutation: Delete Meal
  const deleteMealMutation = useMutation({
    mutationFn: async (mealId: string) => {
      const res = await api.delete(`/v1/meal/deleteMeal/${mealId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['mealRate'] });
    },
  });

  const setMemberMeal = (userId: string, val: string) => {
    setMealCounts((prev) => ({ ...prev, [userId]: val }));
  };

  const adjustMemberMeal = (userId: string, delta: number) => {
    setMealCounts((prev) => {
      const cur = parseInt(prev[userId] || '0', 10) || 0;
      const next = Math.max(0, Math.min(20, cur + delta));
      return { ...prev, [userId]: String(next) };
    });
  };

  const applyPresetToAll = (count: number) => {
    const updated: Record<string, string> = {};
    users.forEach((u) => {
      updated[u._id] = String(count);
    });
    setMealCounts(updated);
  };

  const handleBulkAddMeals = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setMessage('');
    setError('');

    const entries = users
      .map((u) => ({
        userId: u._id,
        numberOfMeal: parseFloat(mealCounts[u._id] || '0') || 0,
      }))
      .filter((item) => item.numberOfMeal > 0);

    if (entries.length === 0) {
      setError('Please enter at least 1 meal for at least one member.');
      return;
    }

    addBulkMealsMutation.mutate({
      date: new Date(`${date}T12:00:00`).toISOString(),
      meals: entries,
    });
  };

  const handleDeleteMeal = (id: string) => {
    if (!isAdmin) return;
    if (!window.confirm('Are you sure you want to delete this meal entry?')) return;
    deleteMealMutation.mutate(id);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const clearFilters = () => {
    setFilterUserId('');
    setFilterDate('');
    setSearchTerm('');
  };

  const isFilterActive = filterUserId !== '' || filterDate !== '' || searchTerm !== '';

  // Filtered and Sorted Meals List for History View
  const sortedAndFilteredMeals = useMemo(() => {
    const filtered = mealsList.filter((item) => {
      if (filterUserId && item.userId !== filterUserId) {
        return false;
      }
      if (filterDate) {
        const itemDateStr = item.date ? new Date(item.date).toISOString().split('T')[0] : '';
        if (itemDateStr !== filterDate) {
          return false;
        }
      }
      if (searchTerm && !(item.username || '').toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'name') {
        comparison = (a.username || '').localeCompare(b.username || '');
      } else if (sortField === 'meals') {
        comparison = a.numberOfMeal - b.numberOfMeal;
      } else {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [mealsList, filterUserId, filterDate, searchTerm, sortField, sortOrder]);

  // Aggregated Total Meals per Member Summary
  const userMealSummary = useMemo(() => {
    const map = new Map<string, { userId: string; username: string; totalMeals: number; entryCount: number }>();

    const targetUsers = filterUserId ? users.filter(u => u._id === filterUserId) : users;
    targetUsers.forEach((u) => {
      map.set(u._id, {
        userId: u._id,
        username: u.username || u.email,
        totalMeals: 0,
        entryCount: 0,
      });
    });

    mealsList.forEach((m) => {
      if (filterUserId && m.userId !== filterUserId) return;
      if (filterDate) {
        const itemDateStr = m.date ? new Date(m.date).toISOString().split('T')[0] : '';
        if (itemDateStr !== filterDate) return;
      }

      const existing = map.get(m.userId) || {
        userId: m.userId,
        username: m.username || 'Member',
        totalMeals: 0,
        entryCount: 0,
      };
      existing.totalMeals += Number(m.numberOfMeal) || 0;
      existing.entryCount += 1;
      map.set(m.userId, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.totalMeals - a.totalMeals);
  }, [users, mealsList, filterUserId, filterDate]);

  const grandTotalMeals = useMemo(() => {
    return userMealSummary.reduce((sum, item) => sum + item.totalMeals, 0);
  }, [userMealSummary]);

  const existingMealsForDate = useMemo(() => {
    const byUser = new Map<string, number>();
    const items: MealLogItem[] = [];
    mealsList.forEach((m) => {
      const mDate = m.date ? new Date(m.date).toISOString().split('T')[0] : '';
      if (mDate === date) {
        items.push(m);
        byUser.set(m.userId, (byUser.get(m.userId) || 0) + (Number(m.numberOfMeal) || 0));
      }
    });
    return { byUser, items };
  }, [mealsList, date]);

  const bulkSummary = useMemo(() => {
    let totalMeals = 0;
    let activeMembers = 0;
    users.forEach((u) => {
      const val = parseFloat(mealCounts[u._id] || '0') || 0;
      if (val > 0) {
        totalMeals += val;
        activeMembers += 1;
      }
    });
    return { totalMeals, activeMembers };
  }, [users, mealCounts]);

  const recentMeals = mealsList.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Top Header + Sub Route Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Daily Meal Log & Member Summary</h1>
          <p className="text-sm text-slate-400 mt-1">
            {isAdmin ? 'Filter by Date or Member, sort history, and manage meal entries.' : 'View daily meal logs and total meal count summaries per member.'}
          </p>
        </div>

        {/* Sub-route Navigation Pills */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-800 self-start lg:self-auto">
          {isAdmin && (
            <button
              onClick={() => navigate('/meals')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                !isListView && !isSummaryView
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Log Meal Entry</span>
            </button>
          )}

          <button
            onClick={() => navigate('/meals/list')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              isListView
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <ListFilter className="w-4 h-4" />
            <span>All Meal Logs ({mealsList.length})</span>
          </button>

          <button
            onClick={() => navigate('/meals/summary')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              isSummaryView
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span>Total Meal Summary</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: BULK LOG MEAL ENTRY (Admin Only) */}
      {!isListView && !isSummaryView && isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Bulk Meal Entry Card */}
          <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-800 self-start">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600/10 border border-blue-500/20 rounded-xl text-blue-400">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-white text-lg">Bulk Daily Meal Entry</h2>
                  <p className="text-xs text-slate-400">Select a date, set meal counts for all members, and save in one click.</p>
                </div>
              </div>

              <div className="sm:w-52">
                <DatePicker
                  value={date}
                  onChange={setDate}
                  accent="blue"
                  align="right"
                  ariaLabel="Meal Date"
                />
              </div>
            </div>

            {message && (
              <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleBulkAddMeals} className="space-y-5">
              {/* Quick Presets Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5">
                <span className="text-xs font-semibold text-slate-400">Quick Set All Members:</span>
                <div className="flex flex-wrap items-center gap-2">
                  {[0, 1, 2, 3].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyPresetToAll(preset)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-blue-600/20 hover:text-blue-300 border border-slate-700 hover:border-blue-500/40 text-xs font-bold text-slate-300 transition-colors"
                    >
                      All {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* All Members Rows */}
              {users.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">No mess members found.</p>
              ) : (
                <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                  {users.map((u) => {
                    const displayName = u.username
                      ? u.username.charAt(0).toUpperCase() + u.username.slice(1)
                      : u.email;
                    const countVal = mealCounts[u._id] ?? '0';
                    const numVal = parseFloat(countVal) || 0;
                    const alreadyLogged = existingMealsForDate.byUser.get(u._id) || 0;

                    return (
                      <div
                        key={u._id}
                        className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          numVal > 0 ? 'bg-blue-950/15' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600/30 to-indigo-500/30 border border-blue-500/30 text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {displayName[0]?.toUpperCase() || 'M'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{displayName}</p>
                            {alreadyLogged > 0 ? (
                              <p className="text-[11px] text-amber-400 font-medium">
                                Already logged on {date}: {alreadyLogged} meals
                              </p>
                            ) : (
                              <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => adjustMemberMeal(u._id, -1)}
                            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center transition-colors"
                            aria-label={`Decrease meal for ${displayName}`}
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="20"
                            value={countVal}
                            onChange={(e) => setMemberMeal(u._id, e.target.value)}
                            aria-label={`Meals for ${displayName}`}
                            className={`w-20 text-center bg-slate-800/90 border rounded-lg px-2 py-1.5 text-sm font-bold focus:outline-none focus:border-blue-500 ${
                              numVal > 0
                                ? 'border-blue-500/60 text-emerald-400'
                                : 'border-slate-700 text-slate-400'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => adjustMemberMeal(u._id, 1)}
                            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-sm flex items-center justify-center transition-colors"
                            aria-label={`Increase meal for ${displayName}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Footer Summary & One-Click Submit */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="text-xs text-slate-400">
                  Selected Date: <span className="text-white font-bold">{date}</span> •{' '}
                  <span className="text-emerald-400 font-bold">{bulkSummary.totalMeals} meals</span> across{' '}
                  <span className="text-blue-400 font-bold">{bulkSummary.activeMembers} members</span>
                </div>

                <button
                  type="submit"
                  disabled={addBulkMealsMutation.isPending || users.length === 0 || bulkSummary.totalMeals <= 0}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-sm shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {addBulkMealsMutation.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Saving All Meals...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Add Meals for All ({bulkSummary.totalMeals})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-5">
              <div>
                <h3 className="font-bold text-white text-lg mb-1">Real-Time Meal Tracking</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Entries saved here update monthly total meals and meal rate immediately. Members with 0 meals are skipped.
                </p>
              </div>

              {/* Meals Already Logged on Selected Date */}
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-white text-sm mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-400" /> On {date}
                  </span>
                  <span className="text-[11px] font-bold text-blue-400">
                    {existingMealsForDate.items.reduce((s, i) => s + (Number(i.numberOfMeal) || 0), 0)} meals
                  </span>
                </h4>
                {existingMealsForDate.items.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-2">No meals logged for {date} yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {existingMealsForDate.items.map((meal) => (
                      <div key={meal._id} className="flex justify-between items-center text-xs">
                        <span className="text-white font-medium truncate">{meal.username || 'Member'}</span>
                        <span className="text-blue-300 font-bold bg-blue-500/10 px-2 py-0.5 rounded shrink-0">
                          {meal.numberOfMeal} meals
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Meals */}
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                <h4 className="font-bold text-white text-sm mb-3 flex items-center gap-2 border-b border-slate-800 pb-2">
                  <UtensilsCrossed className="w-4 h-4 text-emerald-400" /> Recent Meals
                </h4>
                <div className="space-y-3">
                  {recentMeals.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-2">No meals found.</p>
                  ) : (
                    recentMeals.map((meal) => (
                      <div key={meal._id} className="flex justify-between items-center text-xs">
                        <div>
                          <p className="text-white font-medium">{meal.username || 'Member'}</p>
                          <p className="text-slate-500 text-[10px]">{new Date(meal.date).toLocaleDateString()}</p>
                        </div>
                        <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-1 rounded">
                          {meal.numberOfMeal} meals
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: ALL MEAL LOGS WITH DATE & USER DROPDOWN FILTERS */}
      {isListView && (
        <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-xl">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg">All Meal Logs History</h3>
                <p className="text-xs text-slate-400">Filter by specific member dropdown, specific date, or sort by date/meals</p>
              </div>
            </div>

            {isFilterActive && (
              <button
                onClick={clearFilters}
                className="self-start lg:self-auto px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {/* FILTER CONTROLS BAR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <UserIcon className="w-3.5 h-3.5 text-blue-400" />
                Filter Member
              </label>
              <select
                value={filterUserId}
                onChange={(e) => setFilterUserId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Members ({users.length})</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.username}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                Filter Date
              </label>
              <DatePicker
                value={filterDate}
                onChange={setFilterDate}
                placeholder="All dates"
                allowClear
                size="sm"
                accent="blue"
                ariaLabel="Filter Meal Logs by Date"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <Search className="w-3.5 h-3.5 text-blue-400" />
                Search
              </label>
              <input
                type="text"
                placeholder="Search member..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-blue-400" />
                Sort By
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as SortField)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="date">Date</option>
                  <option value="name">Member Name</option>
                  <option value="meals">Meals Count</option>
                </select>
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="p-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-xl text-slate-300 transition-all shrink-0"
                  title={`Order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
                >
                  {sortOrder === 'asc' ? <ArrowUp className="w-4 h-4 text-blue-400" /> : <ArrowDown className="w-4 h-4 text-blue-400" />}
                </button>
              </div>
            </div>
          </div>

          {fetchingList ? (
            <div className="text-center py-12 text-slate-400 text-sm flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
              <span>Fetching live meal logs...</span>
            </div>
          ) : sortedAndFilteredMeals.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm space-y-2">
              <p>No meal logs found matching your selected filters.</p>
              {isFilterActive && (
                <button onClick={clearFilters} className="text-xs text-blue-400 hover:underline">
                  Reset filters to view all entries
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-2.5">
                {sortedAndFilteredMeals.map((item) => (
                  <div key={item._id} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/90 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{item.username || 'Member'}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/30 font-extrabold text-xs text-blue-300 tabular-nums">
                        {item.numberOfMeal} Meals
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteMeal(item._id)}
                          disabled={deleteMealMutation.isPending}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
                          aria-label="Delete meal entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div tabIndex={0} role="region" aria-label="All Meal Logs" className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => toggleSort('name')}>
                        Member Name {sortField === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </th>
                      <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => toggleSort('meals')}>
                        Meals Count {sortField === 'meals' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </th>
                      <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => toggleSort('date')}>
                        Date {sortField === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </th>
                      {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {sortedAndFilteredMeals.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-white">
                          {item.username || 'Member'}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-blue-400 tabular-nums">
                          {item.numberOfMeal} Meals
                        </td>
                        <td className="py-3.5 px-4 text-slate-400">
                          {item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}
                        </td>
                        {isAdmin && (
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleDeleteMeal(item._id)}
                              disabled={deleteMealMutation.isPending}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                              title="Delete meal entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* VIEW 3: MEMBER MEAL SUMMARY TAB */}
      {isSummaryView && (
        <div className="space-y-6">
          <div className="glass-card p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase text-slate-400">Filter Summary:</span>
              <select
                value={filterUserId}
                onChange={(e) => setFilterUserId(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Members ({users.length})</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.username}
                  </option>
                ))}
              </select>

              <DatePicker
                value={filterDate}
                onChange={setFilterDate}
                placeholder="All dates"
                allowClear
                size="sm"
                accent="blue"
                className="w-44"
                ariaLabel="Filter Meal Summary by Date"
              />
            </div>

            {isFilterActive && (
              <button
                onClick={clearFilters}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold underline self-start sm:self-auto"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <div className="kpi-card p-5 sm:p-6 rounded-2xl sm:rounded-3xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Grand Total Mess Meals</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tabular-nums">{grandTotalMeals} Meals</p>
              <p className="text-xs text-blue-400 font-medium mt-1">Accumulated across selected criteria</p>
            </div>

            <div className="kpi-card p-5 sm:p-6 rounded-2xl sm:rounded-3xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Current Cost Per Meal</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-400 mt-2 tabular-nums">৳{mealRate.toFixed(2)}</p>
              <p className="text-xs text-slate-400 font-medium mt-1">Based on monthly bazaar expenses</p>
            </div>

            <div className="kpi-card p-5 sm:p-6 rounded-2xl sm:rounded-3xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Filtered Members</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-2 tabular-nums">{userMealSummary.length} Members</p>
              <p className="text-xs text-emerald-400 font-medium mt-1">Showing active meals summary</p>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-bold text-white text-lg">Member-wise Total Meals Breakdown</h3>
                <p className="text-xs text-slate-400">Total accumulated meals per user and estimated meal expenses</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Member Name</th>
                    <th className="py-3 px-4">Total Meals</th>
                    <th className="py-3 px-4">% of Total Meals</th>
                    <th className="py-3 px-4">Est. Meal Expense</th>
                    <th className="py-3 px-4 text-right">Logs Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {userMealSummary.map((item) => {
                    const percentage = grandTotalMeals > 0 ? ((item.totalMeals / grandTotalMeals) * 100).toFixed(1) : '0';
                    const estimatedExpense = (item.totalMeals * mealRate).toFixed(2);
                    return (
                      <tr key={item.userId} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-white flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                            {item.username[0]?.toUpperCase()}
                          </div>
                          <span>{item.username}</span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-blue-400 text-sm">
                          {item.totalMeals} Meals
                        </td>
                        <td className="py-3.5 px-4 text-slate-300">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{ width: `${Math.min(parseFloat(percentage), 100)}%` }}
                              ></div>
                            </div>
                            <span>{percentage}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-amber-400">
                          ৳{Number(estimatedExpense).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-400">
                          {item.entryCount} entries
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
