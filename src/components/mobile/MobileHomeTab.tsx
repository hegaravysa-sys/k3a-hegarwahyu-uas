import React, { useMemo } from 'react';
import { ArrowRight, CalendarCheck, Camera, Clock, Wallet } from 'lucide-react';
import type { AttendanceRecord, Employee, EmployeeTab, LeaveRequest, WorkSchedule } from '../../types/hrm';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  formatTimeHHmm,
  getIndonesianDayName,
  getTodayDateKey,
} from '../../utils/dateFormat';

interface MobileHomeTabProps {
  employee: Employee;
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  schedule: WorkSchedule | null;
  onNavigate: (tab: EmployeeTab) => void;
}

export const MobileHomeTab: React.FC<MobileHomeTabProps> = ({
  employee,
  attendance,
  leaves,
  schedule,
  onNavigate,
}) => {
  const todayKey = getTodayDateKey();
  const currentMonthPrefix = todayKey.slice(0, 7);

  const todayRecord = useMemo(
    () => attendance.find((a) => a.dateKey === todayKey) ?? null,
    [attendance, todayKey]
  );

  const monthStats = useMemo(() => {
    const monthly = attendance.filter((a) => a.dateKey.startsWith(currentMonthPrefix));
    const totalDays = monthly.length;
    const totalEarned = monthly.reduce((sum, r) => sum + (r.dailyRateSnapshot || employee.dailyRate), 0);
    const lateCount = monthly.filter((r) => r.status === 'terlambat').length;
    return { totalDays, totalEarned, lateCount };
  }, [attendance, currentMonthPrefix, employee.dailyRate]);

  const approvedLeaveDays = useMemo(
    () =>
      leaves
        .filter((l) => l.status === 'disetujui' && l.type === 'cuti_tahunan')
        .reduce((sum, l) => sum + l.totalDays, 0),
    [leaves]
  );

  const remainingQuota = Math.max(0, employee.annualLeaveQuota - approvedLeaveDays);
  const pendingLeavesCount = leaves.filter((l) => l.status === 'menunggu').length;

  const isClockedIn = !!todayRecord?.clockInAt;
  const isClockedOut = !!todayRecord?.clockOutAt;

  return (
    <div className="space-y-4">
      {/* Greeting & Date */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">
            {getIndonesianDayName(todayKey)}, {formatDateDDMMMYYYY(todayKey)}
          </p>
          <h1 className="font-display text-lg font-bold text-slate-900 tracking-tight truncate">
            Halo, {employee.fullName.split(' ')[0]}
          </h1>
        </div>
        <span className="text-[11px] font-medium text-slate-600 text-right shrink-0">
          {employee.positionTitle}
        </span>
      </div>

      {/* Fintech Balance / Payroll Card */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-emerald-700 p-5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2 text-emerald-100 text-[11px] font-medium">
          <span className="flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" />
            <span>Estimasi Gaji Bulan Ini</span>
          </span>
          <span className="font-mono tabular-nums">
            {formatCurrencyIDR(employee.dailyRate)}/hari
          </span>
        </div>

        <div className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums">
          {formatCurrencyIDR(monthStats.totalEarned)}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-emerald-50">
          <span className="tabular-nums font-medium">{monthStats.totalDays} hari hadir</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{monthStats.lateCount} terlambat</span>
          <span aria-hidden="true">·</span>
          <span>Gaji harian</span>
        </div>

        <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] text-emerald-100">Presensi Hari Ini</div>
            <div className="text-xs font-semibold mt-0.5 truncate">
              {!isClockedIn && 'Belum Clock-In'}
              {isClockedIn && !isClockedOut && `Masuk ${formatTimeHHmm(todayRecord.clockInAt)}`}
              {isClockedOut &&
                `Selesai (${formatTimeHHmm(todayRecord.clockInAt)}–${formatTimeHHmm(todayRecord.clockOutAt)})`}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('presensi')}
            className="min-h-[40px] flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>
              {!isClockedIn ? 'Clock-In Selfie' : !isClockedOut ? 'Clock-Out' : 'Detail'}
            </span>
          </button>
        </div>
      </div>

      {/* 2-Column Portrait Metric Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-medium">Jam Kerja</span>
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-sm font-bold text-slate-900 tabular-nums">
            {schedule ? `${schedule.startTime}–${schedule.endTime}` : '08:00–17:00'}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Toleransi {schedule?.lateToleranceMinutes ?? 15} mnt
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-3.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-medium">Sisa Cuti</span>
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-sm font-bold text-slate-900 tabular-nums">
            {remainingQuota} Hari
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums truncate">
            {pendingLeavesCount > 0 ? `${pendingLeavesCount} menunggu` : `Kuota ${employee.annualLeaveQuota} hr`}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('cuti')}
          className="min-h-[48px] rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-left hover:border-emerald-300 transition-colors"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900">Ajukan Cuti</div>
            <div className="text-[10px] text-slate-500 truncate">Cuti / sakit / izin</div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('laporan')}
          className="min-h-[48px] rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-left hover:border-emerald-300 transition-colors"
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900">Laporan Gaji</div>
            <div className="text-[10px] text-slate-500 truncate">Riwayat &amp; selfie</div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
      </div>

      {/* Recent Attendance Ledger */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-xs font-bold text-slate-900">Riwayat Presensi Terakhir</h2>
          <button
            type="button"
            onClick={() => onNavigate('laporan')}
            className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            Semua
          </button>
        </div>

        {attendance.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            Belum ada catatan presensi.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {attendance.slice(0, 4).map((rec) => (
              <div key={rec.id} className="px-4 py-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {rec.clockInSelfie ? (
                    <img
                      src={rec.clockInSelfie}
                      alt={`Selfie ${rec.dateKey}`}
                      className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-slate-100 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 tabular-nums">
                      {formatDateDDMMMYYYY(rec.dateKey)}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                      {formatTimeHHmm(rec.clockInAt)} – {rec.clockOutAt ? formatTimeHHmm(rec.clockOutAt) : '--:--'}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono text-[11px] font-semibold text-slate-900 tabular-nums">
                    {formatCurrencyIDR(rec.dailyRateSnapshot)}
                  </div>
                  <div
                    className={`text-[10px] font-medium ${
                      rec.status === 'terlambat' ? 'text-amber-600' : 'text-emerald-600'
                    }`}
                  >
                    {rec.status === 'terlambat' ? 'Terlambat' : 'Tepat Waktu'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
