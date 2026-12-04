import React, { useEffect, useState } from 'react';
import { Clock, Save } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { WorkSchedule } from '../../types/hrm';

interface AdminScheduleTabProps {
  schedule: WorkSchedule | null;
}

const ALL_DAYS = [
  { id: 'Sen', label: 'Senin' },
  { id: 'Sel', label: 'Selasa' },
  { id: 'Rab', label: 'Rabu' },
  { id: 'Kam', label: 'Kamis' },
  { id: 'Jum', label: 'Jumat' },
  { id: 'Sab', label: 'Sabtu' },
  { id: 'Min', label: 'Minggu' },
];

export const AdminScheduleTab: React.FC<AdminScheduleTabProps> = ({ schedule }) => {
  const { actions } = useHrm();
  const [workDays, setWorkDays] = useState<string[]>(['Sen', 'Sel', 'Rab', 'Kam', 'Jum']);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [tolerance, setTolerance] = useState('15');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (schedule) {
      setWorkDays(schedule.workDays);
      setStartTime(schedule.startTime);
      setEndTime(schedule.endTime);
      setTolerance(String(schedule.lateToleranceMinutes));
    }
  }, [schedule]);

  const toggleDay = (dayId: string) => {
    setWorkDays((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length === 1) return prev; // Keep at least 1 active day
        return prev.filter((d) => d !== dayId);
      }
      return [...prev, dayId];
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await actions.saveWorkSchedule({
        workDays,
        startTime,
        endTime,
        lateToleranceMinutes: Number(tolerance) || 0,
      });
      setSavedMsg('Pengaturan hari dan jam kerja berhasil disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl rounded-2xl bg-white border border-slate-200 p-6 space-y-6"
    >
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Konfigurasi Hari &amp; Jam Kerja
          </h2>
          <p className="text-xs text-slate-500">
            Menjadi acuan penentuan status tepat waktu atau terlambat saat karyawan Clock-In.
          </p>
        </div>
      </div>

      {savedMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {savedMsg}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2">
          Hari Kerja Aktif ({workDays.length} hari/minggu)
        </label>
        <div className="flex flex-wrap gap-2">
          {ALL_DAYS.map((day) => {
            const active = workDays.includes(day.id);
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => toggleDay(day.id)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="sched-start" className="block text-xs font-semibold text-slate-700 mb-1">
            Jam Masuk
          </label>
          <input
            id="sched-start"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
            required
          />
        </div>
        <div>
          <label htmlFor="sched-end" className="block text-xs font-semibold text-slate-700 mb-1">
            Jam Pulang
          </label>
          <input
            id="sched-end"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
            required
          />
        </div>
        <div>
          <label htmlFor="sched-tol" className="block text-xs font-semibold text-slate-700 mb-1">
            Toleransi Terlambat (Menit)
          </label>
          <input
            id="sched-tol"
            type="number"
            min={0}
            max={240}
            value={tolerance}
            onChange={(e) => setTolerance(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
            required
          />
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Jadwal Kerja'}</span>
        </button>
      </div>
    </form>
  );
};
