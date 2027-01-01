import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, ChevronDown, X } from 'lucide-react';

interface DatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  size?: 'sm' | 'md';
  accent?: 'emerald' | 'blue' | 'rose' | 'teal' | 'amber';
  align?: 'left' | 'right';
  className?: string;
  ariaLabel?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const pad2 = (n: number) => String(n).padStart(2, '0');

const toDateKey = (year: number, monthIndex: number, day: number) =>
  `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;

const getTodayKey = () => {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toDateKey(d.getFullYear(), d.getMonth(), d.getDate());
};

const formatDisplayDate = (value: string) => {
  if (!value) return '';
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return value;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const ACCENT_MAP = {
  emerald: {
    icon: 'text-emerald-400',
    borderOpen: 'border-emerald-500/70 ring-2 ring-emerald-500/20',
    selectedDay: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 font-extrabold shadow-md shadow-emerald-500/30',
    todayRing: 'border-emerald-500/60 text-emerald-300',
    quickBtn: 'text-emerald-400 hover:bg-emerald-500/15 border-emerald-500/25',
  },
  blue: {
    icon: 'text-blue-400',
    borderOpen: 'border-blue-500/70 ring-2 ring-blue-500/20',
    selectedDay: 'bg-gradient-to-br from-blue-500 to-indigo-500 text-white font-extrabold shadow-md shadow-blue-500/30',
    todayRing: 'border-blue-500/60 text-blue-300',
    quickBtn: 'text-blue-400 hover:bg-blue-500/15 border-blue-500/25',
  },
  rose: {
    icon: 'text-rose-400',
    borderOpen: 'border-rose-500/70 ring-2 ring-rose-500/20',
    selectedDay: 'bg-gradient-to-br from-rose-500 to-pink-500 text-white font-extrabold shadow-md shadow-rose-500/30',
    todayRing: 'border-rose-500/60 text-rose-300',
    quickBtn: 'text-rose-400 hover:bg-rose-500/15 border-rose-500/25',
  },
  teal: {
    icon: 'text-teal-400',
    borderOpen: 'border-teal-500/70 ring-2 ring-teal-500/20',
    selectedDay: 'bg-gradient-to-br from-teal-500 to-emerald-500 text-slate-950 font-extrabold shadow-md shadow-teal-500/30',
    todayRing: 'border-teal-500/60 text-teal-300',
    quickBtn: 'text-teal-400 hover:bg-teal-500/15 border-teal-500/25',
  },
  amber: {
    icon: 'text-amber-400',
    borderOpen: 'border-amber-500/70 ring-2 ring-amber-500/20',
    selectedDay: 'bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 font-extrabold shadow-md shadow-amber-500/30',
    todayRing: 'border-amber-500/60 text-amber-300',
    quickBtn: 'text-amber-400 hover:bg-amber-500/15 border-amber-500/25',
  },
};

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date...',
  allowClear = false,
  size = 'md',
  accent = 'blue',
  align = 'left',
  className = '',
  ariaLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const todayKey = useMemo(() => getTodayKey(), []);
  const theme = ACCENT_MAP[accent];

  const initialParts = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);

  useEffect(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const total = Math.ceil((firstDay + daysInMonth) / 7) * 7;
    const cells: Array<{ day: number | null; key: string | null }> = [];
    for (let i = 0; i < total; i++) {
      const d = i - firstDay + 1;
      if (d < 1 || d > daysInMonth) {
        cells.push({ day: null, key: null });
      } else {
        cells.push({ day: d, key: toDateKey(viewYear, viewMonth, d) });
      }
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectDate = (dateKey: string) => {
    onChange(dateKey);
    setOpen(false);
  };

  const triggerPadding = size === 'sm' ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-label={ariaLabel || 'Select date'}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        className={`w-full flex items-center justify-between gap-2 bg-slate-900/90 hover:bg-slate-800/90 border rounded-xl cursor-pointer transition-all select-none ${triggerPadding} ${
          open ? theme.borderOpen : 'border-slate-700/90 hover:border-slate-600'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Calendar className={`w-4 h-4 shrink-0 ${theme.icon}`} />
          <span className={`truncate font-semibold ${value ? 'text-white' : 'text-slate-400'}`}>
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {allowClear && value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setOpen(false);
              }}
              className="p-0.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-700/70 transition-colors"
              aria-label="Clear date"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              open ? 'rotate-180 text-white' : ''
            }`}
          />
        </div>
      </div>

      {open && (
        <div
          className={`absolute z-50 mt-2 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl shadow-black/70 p-3.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Month / Year Header */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-extrabold tracking-wide text-white">
              {monthTitle}
            </span>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 mb-1.5">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Day Buttons */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.day || !cell.key) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }

              const isSelected = cell.key === value;
              const isToday = cell.key === todayKey;

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => selectDate(cell.key!)}
                  className={`h-8 w-full rounded-lg text-xs transition-all flex items-center justify-center ${
                    isSelected
                      ? theme.selectedDay
                      : isToday
                        ? `border font-bold bg-slate-800/60 hover:bg-slate-800 ${theme.todayRing}`
                        : 'text-slate-300 font-medium hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Quick Jump Footer */}
          <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectDate(getYesterdayKey())}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 transition-colors"
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => selectDate(todayKey)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${theme.quickBtn}`}
              >
                Today
              </button>
            </div>

            {allowClear && value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-400 hover:bg-rose-500/15 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
