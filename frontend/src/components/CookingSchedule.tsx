import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/client';
import { CookingScheduleEntry, User } from '../types';
import { getCurrentUser } from '../utils/auth';
import { DatePicker } from './DatePicker';
import {
  CalendarDays,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Filter,
  Lock,
  Save,
  Sun,
  Sunrise,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad2 = (n: number) => String(n).padStart(2, '0');

const toDateKey = (year: number, monthIndex: number, day: number) =>
  `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;

const getTodayKey = () => {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

const formatHumanDate = (dateKey: string) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const CookingSchedule: React.FC = () => {
  const queryClient = useQueryClient();
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.role === 'admin';
  const currentUserId = currentUser?.id || currentUser?._id || '';

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getTodayKey(), []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [filterUserId, setFilterUserId] = useState<string>('all');

  // Admin editor state for selected date
  const [morningIds, setMorningIds] = useState<string[]>([]);
  const [afternoonIds, setAfternoonIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const monthKey = `${viewYear}-${pad2(viewMonth + 1)}`;
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // 1. Fetch Mess Members
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/v1/user/getUsers');
      return Array.isArray(res.data?.data) ? res.data.data : [];
    },
  });

  // 2. Fetch Cooking Schedules for displayed month
  const { data: schedules = [], isLoading } = useQuery<CookingScheduleEntry[]>({
    queryKey: ['cookingSchedules', monthKey],
    queryFn: async () => {
      const res = await api.get(`/v1/cooking-schedule?month=${monthKey}`);
      return Array.isArray(res.data?.data) ? res.data.data : [];
    },
  });

  // Index schedules by YYYY-MM-DD
  const scheduleByDate = useMemo(() => {
    const map = new Map<string, CookingScheduleEntry>();
    schedules.forEach((entry) => {
      map.set(entry.date, entry);
    });
    return map;
  }, [schedules]);

  const selectedEntry = scheduleByDate.get(selectedDate);

  // Sync admin form fields whenever selectedDate or schedules change
  useEffect(() => {
    if (selectedEntry) {
      setMorningIds(selectedEntry.morningCooks.map((c) => c._id));
      setAfternoonIds(selectedEntry.afternoonCooks.map((c) => c._id));
      setNote(selectedEntry.note || '');
    } else {
      setMorningIds([]);
      setAfternoonIds([]);
      setNote('');
    }
    setFeedback(null);
  }, [selectedDate, selectedEntry]);

  // 3. Mutations (Admin only)
  const saveMutation = useMutation({
    mutationFn: async (payload: {
      date: string;
      morningCooks: string[];
      afternoonCooks: string[];
      note: string;
    }) => {
      const res = await api.post('/v1/cooking-schedule', payload);
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to save schedule');
      }
      return res.data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', text: `Saved cooking schedule for ${selectedDate}` });
      queryClient.invalidateQueries({ queryKey: ['cookingSchedules', monthKey] });
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Unable to save schedule',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (scheduleId: string) => {
      const res = await api.delete(`/v1/cooking-schedule/${scheduleId}`);
      if (res.data?.success === false) {
        throw new Error(res.data?.message || 'Failed to delete schedule');
      }
      return res.data;
    },
    onSuccess: () => {
      setMorningIds([]);
      setAfternoonIds([]);
      setNote('');
      setFeedback({ type: 'success', text: `Cleared schedule for ${selectedDate}` });
      queryClient.invalidateQueries({ queryKey: ['cookingSchedules', monthKey] });
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Unable to delete schedule',
      });
    },
  });

  const toggleMember = (shift: 'morning' | 'afternoon', userId: string) => {
    if (!isAdmin) return;
    if (shift === 'morning') {
      setMorningIds((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
      );
    } else {
      setAfternoonIds((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    saveMutation.mutate({
      date: selectedDate,
      morningCooks: morningIds,
      afternoonCooks: afternoonIds,
      note,
    });
  };

  const handlePrevMonth = () => {
    const prev = new Date(viewYear, viewMonth - 1, 1);
    setViewYear(prev.getFullYear());
    setViewMonth(prev.getMonth());
    setSelectedDate(toDateKey(prev.getFullYear(), prev.getMonth(), 1));
  };

  const handleNextMonth = () => {
    const next = new Date(viewYear, viewMonth + 1, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setSelectedDate(toDateKey(next.getFullYear(), next.getMonth(), 1));
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(toDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  // Calendar grid geometry
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - firstDayOfWeek + 1;
      if (dayNum < 1 || dayNum > daysInMonth) {
        cells.push({ day: null, dateKey: null });
      } else {
        cells.push({ day: dayNum, dateKey: toDateKey(viewYear, viewMonth, dayNum) });
      }
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Per-user monthly stats
  const userStats = useMemo(() => {
    const stats = new Map<string, { user: User; morning: number; afternoon: number }>();
    users.forEach((u) => {
      stats.set(u._id, { user: u, morning: 0, afternoon: 0 });
    });

    schedules.forEach((entry) => {
      entry.morningCooks.forEach((c) => {
        const existing = stats.get(c._id);
        if (existing) {
          existing.morning += 1;
        } else {
          stats.set(c._id, {
            user: { _id: c._id, username: c.username, email: '', role: 'user', messId: '' },
            morning: 1,
            afternoon: 0,
          });
        }
      });
      entry.afternoonCooks.forEach((c) => {
        const existing = stats.get(c._id);
        if (existing) {
          existing.afternoon += 1;
        } else {
          stats.set(c._id, {
            user: { _id: c._id, username: c.username, email: '', role: 'user', messId: '' },
            morning: 0,
            afternoon: 1,
          });
        }
      });
    });

    return Array.from(stats.values()).sort(
      (a, b) => b.morning + b.afternoon - (a.morning + a.afternoon)
    );
  }, [users, schedules]);

  const monthSummary = useMemo(() => {
    let morningSlots = 0;
    let afternoonSlots = 0;
    let myTurns = 0;
    let scheduledDays = 0;

    schedules.forEach((entry) => {
      const hasAny = entry.morningCooks.length > 0 || entry.afternoonCooks.length > 0;
      if (hasAny) scheduledDays += 1;
      morningSlots += entry.morningCooks.length;
      afternoonSlots += entry.afternoonCooks.length;
      if (currentUserId) {
        if (entry.morningCooks.some((c) => c._id === currentUserId)) myTurns += 1;
        if (entry.afternoonCooks.some((c) => c._id === currentUserId)) myTurns += 1;
      }
    });

    return { scheduledDays, morningSlots, afternoonSlots, myTurns };
  }, [schedules, currentUserId]);

  const entryMatchesFilter = (entry?: CookingScheduleEntry) => {
    if (filterUserId === 'all') return true;
    if (!entry) return false;
    return (
      entry.morningCooks.some((c) => c._id === filterUserId) ||
      entry.afternoonCooks.some((c) => c._id === filterUserId)
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <ChefHat className="w-7 h-7 text-emerald-400" />
            Cooking Schedule Calendar
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Daily Morning (Sokale) &amp; Afternoon (Dupure) cooking duty calendar. Everyone can view; only admins can assign cooks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Member Filter */}
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterUserId}
              onChange={(e) => setFilterUserId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none"
              aria-label="Filter calendar by member"
            >
              <option value="all" className="bg-slate-900">All Members</option>
              {currentUserId && (
                <option value={currentUserId} className="bg-slate-900">My Cooking Turns</option>
              )}
              {users.map((u) => (
                <option key={u._id} value={u._id} className="bg-slate-900">
                  {u.username}
                </option>
              ))}
            </select>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-white min-w-[130px] text-center">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleGoToday}
            className="px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20 text-xs font-bold transition-colors"
          >
            Today
          </button>
        </div>
      </div>

      {/* Month Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 font-semibold">
            <span>Scheduled Days</span>
            <CalendarDays className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tabular-nums">{monthSummary.scheduledDays}</p>
        </div>
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 font-semibold">
            <span>Morning (Sokale)</span>
            <Sunrise className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-amber-300 mt-2 tabular-nums">{monthSummary.morningSlots}</p>
        </div>
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 font-semibold">
            <span>Afternoon (Dupure)</span>
            <Sun className="w-4 h-4 text-sky-400 shrink-0" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-sky-300 mt-2 tabular-nums">{monthSummary.afternoonSlots}</p>
        </div>
        <div className="kpi-card rounded-2xl sm:rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 font-semibold">
            <span>My Turns</span>
            <ChefHat className="w-4 h-4 text-teal-400 shrink-0" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-teal-300 mt-2 tabular-nums">{monthSummary.myTurns}</p>
        </div>
      </div>

      {/* Main Layout: Calendar + Selected Date Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-2 glass-card rounded-2xl border border-slate-800 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                Morning (Sokale)
              </span>
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                Afternoon (Dupure)
              </span>
            </div>
            {filterUserId !== 'all' && (
              <button
                type="button"
                onClick={() => setFilterUserId('all')}
                className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Clear member filter
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="py-24 text-center text-sm text-slate-400">Loading cooking calendar...</div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                {/* Weekday Header */}
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {WEEKDAYS.map((dayName) => (
                    <div
                      key={dayName}
                      className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 py-1.5"
                    >
                      {dayName}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-2">
                  {calendarCells.map((cell, idx) => {
                    if (!cell.day || !cell.dateKey) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="min-h-[110px] rounded-xl bg-slate-950/30 border border-slate-900/60"
                        />
                      );
                    }

                    const entry = scheduleByDate.get(cell.dateKey);
                    const isToday = cell.dateKey === todayKey;
                    const isSelected = cell.dateKey === selectedDate;
                    const matchesFilter = entryMatchesFilter(entry);

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => setSelectedDate(cell.dateKey!)}
                        className={`min-h-[110px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all ${
                          isSelected
                            ? 'bg-emerald-950/30 border-emerald-500 ring-1 ring-emerald-500/40 shadow-lg shadow-emerald-950/40'
                            : isToday
                              ? 'bg-slate-900/90 border-teal-500/50 hover:border-teal-400'
                              : 'bg-slate-900/50 border-slate-800/90 hover:border-slate-700 hover:bg-slate-900/80'
                        } ${!matchesFilter ? 'opacity-35' : 'opacity-100'}`}
                      >
                        {/* Day Number Row */}
                        <div className="flex items-center justify-between w-full mb-1.5">
                          <span
                            className={`text-xs font-bold w-6 h-6 rounded-lg flex items-center justify-center ${
                              isToday
                                ? 'bg-emerald-500 text-slate-950'
                                : isSelected
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'text-slate-300'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {entry?.note && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-teal-400"
                              title={entry.note}
                            />
                          )}
                        </div>

                        {/* Morning & Afternoon Shifts */}
                        <div className="space-y-1.5 w-full">
                          {entry && entry.morningCooks.length > 0 && (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-400/90">
                                <Sunrise className="w-2.5 h-2.5 shrink-0" />
                                <span>Sokale</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {entry.morningCooks.map((cook) => {
                                  const highlighted =
                                    filterUserId === cook._id ||
                                    (filterUserId === 'all' && cook._id === currentUserId);
                                  return (
                                    <span
                                      key={`m-${cook._id}`}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate max-w-full ${
                                        highlighted
                                          ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                                          : 'bg-amber-500/10 text-amber-300/90 border border-amber-500/20'
                                      }`}
                                    >
                                      {cook.username}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {entry && entry.afternoonCooks.length > 0 && (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-400/90">
                                <Sun className="w-2.5 h-2.5 shrink-0" />
                                <span>Dupure</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {entry.afternoonCooks.map((cook) => {
                                  const highlighted =
                                    filterUserId === cook._id ||
                                    (filterUserId === 'all' && cook._id === currentUserId);
                                  return (
                                    <span
                                      key={`a-${cook._id}`}
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate max-w-full ${
                                        highlighted
                                          ? 'bg-sky-500/30 text-sky-200 border border-sky-400/50'
                                          : 'bg-sky-500/10 text-sky-300/90 border border-sky-500/20'
                                      }`}
                                    >
                                      {cook.username}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {(!entry ||
                            (entry.morningCooks.length === 0 &&
                              entry.afternoonCooks.length === 0)) && (
                            <p className="text-[10px] text-slate-600 italic">No cooks</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Day Details / Admin Editor */}
        <div className="xl:col-span-1 glass-card rounded-2xl border border-slate-800 p-5 self-start space-y-5">
          <div className="border-b border-slate-800 pb-4 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Selected Date
              </p>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {formatHumanDate(selectedDate)}
              </h3>
            </div>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-semibold border border-slate-700">
                <Lock className="w-3 h-3 text-slate-400" />
                View Only
              </span>
            )}
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {isAdmin ? (
            <form onSubmit={handleSave} className="space-y-5">
              {/* Date Input (Admin can also jump directly) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Date
                </label>
                <DatePicker
                  value={selectedDate}
                  onChange={(val) => {
                    if (!val) return;
                    const [y, m] = val.split('-').map(Number);
                    if (y && m) {
                      setViewYear(y);
                      setViewMonth(m - 1);
                    }
                    setSelectedDate(val);
                  }}
                  accent="emerald"
                  ariaLabel="Cooking Schedule Date"
                />
              </div>

              {/* Morning (Sokale) Multi-User Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Sunrise className="w-4 h-4 text-amber-400" />
                    Morning (Sokale) Cooks ({morningIds.length})
                  </label>
                  {morningIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMorningIds([])}
                      className="text-[11px] text-slate-400 hover:text-rose-400"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {users.map((u) => {
                    const selected = morningIds.includes(u._id);
                    return (
                      <button
                        key={`pick-m-${u._id}`}
                        type="button"
                        onClick={() => toggleMember('morning', u._id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          selected
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-sm'
                            : 'bg-slate-900 text-slate-400 border-slate-700/80 hover:text-white hover:border-slate-600'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                        {u.username}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Afternoon (Dupure) Multi-User Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-sky-400" />
                    Afternoon (Dupure) Cooks ({afternoonIds.length})
                  </label>
                  {afternoonIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setAfternoonIds([])}
                      className="text-[11px] text-slate-400 hover:text-rose-400"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {users.map((u) => {
                    const selected = afternoonIds.includes(u._id);
                    return (
                      <button
                        key={`pick-a-${u._id}`}
                        type="button"
                        onClick={() => toggleMember('afternoon', u._id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          selected
                            ? 'bg-sky-500/20 text-sky-200 border-sky-400/60 shadow-sm'
                            : 'bg-slate-900 text-slate-400 border-slate-700/80 hover:text-white hover:border-slate-600'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 text-sky-400" />}
                        {u.username}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Menu / Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Khichuri in morning, Chicken curry at noon"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="flex-1 py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saveMutation.isPending ? 'Saving...' : 'Save Cooking Schedule'}
                </button>

                {selectedEntry && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(selectedEntry._id)}
                    disabled={deleteMutation.isPending}
                    className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/30 hover:bg-rose-500/20 transition-colors"
                    title="Clear this day's schedule"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          ) : (
            /* Read-Only View for Non-Admin Members */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-2">
                  <Sunrise className="w-4 h-4 text-amber-400" />
                  Morning (Sokale)
                </div>
                {selectedEntry && selectedEntry.morningCooks.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEntry.morningCooks.map((c) => (
                      <span
                        key={c._id}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-200 border border-amber-500/30 text-xs font-semibold"
                      >
                        {c.username}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No cooks assigned for morning.</p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-sky-500/5 border border-sky-500/20">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-300 mb-2">
                  <Sun className="w-4 h-4 text-sky-400" />
                  Afternoon (Dupure)
                </div>
                {selectedEntry && selectedEntry.afternoonCooks.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEntry.afternoonCooks.map((c) => (
                      <span
                        key={c._id}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-200 border border-sky-500/30 text-xs font-semibold"
                      >
                        {c.username}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No cooks assigned for afternoon.</p>
                )}
              </div>

              {selectedEntry?.note && (
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Note
                  </p>
                  <p className="text-xs text-slate-200">{selectedEntry.note}</p>
                </div>
              )}

              <p className="text-[11px] text-slate-500 pt-1">
                Only mess admins can add or update cooking duties.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Member-wise Cooking Duty Summary (User Onjujai) */}
      <div className="glass-card rounded-2xl border border-slate-800 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              Member-wise Cooking Summary ({monthLabel})
            </h3>
            <p className="text-xs text-slate-400">
              Click any member card to highlight their Sokale &amp; Dupure cooking days on the calendar.
            </p>
          </div>
        </div>

        {userStats.length === 0 ? (
          <p className="text-sm text-slate-500">No mess members found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {userStats.map(({ user, morning, afternoon }) => {
              const isFiltered = filterUserId === user._id;
              return (
                <button
                  key={user._id}
                  type="button"
                  onClick={() => setFilterUserId(isFiltered ? 'all' : user._id)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    isFiltered
                      ? 'bg-emerald-500/15 border-emerald-500/60 ring-1 ring-emerald-500/30'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white truncate">
                      {user.username}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                      {morning + afternoon} total
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                      <Sunrise className="w-3.5 h-3.5 text-amber-400" />
                      {morning} Sokale
                    </span>
                    <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
                      <Sun className="w-3.5 h-3.5 text-sky-400" />
                      {afternoon} Dupure
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
