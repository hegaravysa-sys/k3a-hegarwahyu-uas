import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { AttendanceRecord, Employee } from '../../types/hrm';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  formatTimeHHmm,
  getIndonesianDayName,
  getTodayDateKey,
} from '../../utils/dateFormat';

interface MobileReportTabProps {
  employee: Employee;
  attendance: AttendanceRecord[];
}

export const MobileReportTab: React.FC<MobileReportTabProps> = ({ employee, attendance }) => {
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayDateKey().slice(0, 7));
  const [previewRecord, setPreviewRecord] = useState<AttendanceRecord | null>(null);

  const filtered = useMemo(
    () => attendance.filter((a) => a.dateKey.startsWith(selectedMonth)),
    [attendance, selectedMonth]
  );

  const summary = useMemo(() => {
    const presentDays = filtered.length;
    const lateDays = filtered.filter((a) => a.status === 'terlambat').length;
    const totalEarnings = filtered.reduce(
      (sum, a) => sum + (a.dailyRateSnapshot || employee.dailyRate),
      0
    );
    return { presentDays, lateDays, totalEarnings };
  }, [filtered, employee.dailyRate]);

  return (
    <div className="space-y-5">
      {/* Month Filter & Totals */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Laporan Kehadiran &amp; Gaji
            </h2>
            <p className="text-[11px] text-slate-500">Hadir × Tarif Harian</p>
          </div>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[36px] rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100">
          <div>
            <div className="text-[10px] text-slate-500">Hari Hadir</div>
            <div className="font-mono text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {summary.presentDays} Hr
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Terlambat</div>
            <div className="font-mono text-sm font-bold text-amber-600 tabular-nums mt-0.5">
              {summary.lateDays} Hr
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-500">Total Gaji</div>
            <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums mt-0.5">
              {formatCurrencyIDR(summary.totalEarnings)}
            </div>
          </div>
        </div>
      </div>

      {/* Attendance List */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Tidak ada data presensi pada periode bulan ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => setPreviewRecord(rec)}
                className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {rec.clockInSelfie ? (
                    <img
                      src={rec.clockInSelfie}
                      alt={`Selfie ${rec.dateKey}`}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {getIndonesianDayName(rec.dateKey)}, {formatDateDDMMMYYYY(rec.dateKey)}
                    </div>
                    <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                      In {formatTimeHHmm(rec.clockInAt)} · Out{' '}
                      {rec.clockOutAt ? formatTimeHHmm(rec.clockOutAt) : '--:--'}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {formatCurrencyIDR(rec.dailyRateSnapshot)}
                  </div>
                  <div
                    className={`text-[11px] font-medium ${
                      rec.status === 'terlambat' ? 'text-amber-600' : 'text-emerald-700'
                    }`}
                  >
                    {rec.status === 'terlambat' ? 'Terlambat' : 'Hadir'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Selfie Proof Detail Modal */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Detail Presensi · {formatDateDDMMMYYYY(previewRecord.dateKey)}
                </h3>
                <p className="text-xs text-slate-500">
                  Upah harian tercatat: {formatCurrencyIDR(previewRecord.dailyRateSnapshot)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  Clock-In ({formatTimeHHmm(previewRecord.clockInAt)})
                </div>
                {previewRecord.clockInSelfie ? (
                  <img
                    src={previewRecord.clockInSelfie}
                    alt="Clock-In Selfie"
                    className="w-full aspect-square rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Tidak ada foto
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-700">
                  Clock-Out ({previewRecord.clockOutAt ? formatTimeHHmm(previewRecord.clockOutAt) : '--:--'})
                </div>
                {previewRecord.clockOutSelfie ? (
                  <img
                    src={previewRecord.clockOutSelfie}
                    alt="Clock-Out Selfie"
                    className="w-full aspect-square rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Belum Clock-Out
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
