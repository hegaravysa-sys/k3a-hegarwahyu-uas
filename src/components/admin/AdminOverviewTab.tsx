import React, { useMemo } from 'react';
import { CalendarClock, CheckCircle2, Users, Wallet } from 'lucide-react';
import type { AdminTab, AttendanceRecord, Employee, LeaveRequest } from '../../types/hrm';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  formatTimeHHmm,
  getTodayDateKey,
} from '../../utils/dateFormat';

interface AdminOverviewTabProps {
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  onNavigate: (tab: AdminTab) => void;
}

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  employees,
  attendance,
  leaves,
  onNavigate,
}) => {
  const todayKey = getTodayDateKey();
  const monthPrefix = todayKey.slice(0, 7);

  const metrics = useMemo(() => {
    const activeEmployees = employees.filter((e) => e.status === 'aktif').length;
    const todayAttendance = attendance.filter((a) => a.dateKey === todayKey);
    const pendingLeaves = leaves.filter((l) => l.status === 'menunggu');
    const monthPayrollEst = attendance
      .filter((a) => a.dateKey.startsWith(monthPrefix))
      .reduce((sum, a) => sum + (a.dailyRateSnapshot || 0), 0);

    return {
      activeEmployees,
      todayAttendance,
      pendingLeaves,
      monthPayrollEst,
    };
  }, [employees, attendance, leaves, todayKey, monthPrefix]);

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Karyawan Aktif</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.activeEmployees}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Total terdaftar: {employees.length} orang
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Hadir Hari Ini</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.todayAttendance.length}
          </div>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Tanggal {formatDateDDMMMYYYY(todayKey)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Cuti Menunggu Approval</span>
            <CalendarClock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.pendingLeaves.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">Memerlukan tinjauan HR</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Akumulasi Payroll Bulan Ini</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrencyIDR(metrics.monthPayrollEst)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Berdasarkan kehadiran harian</p>
        </div>
      </div>

      {/* 2-Column Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Presensi Hari Ini · {formatDateDDMMMYYYY(todayKey)}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kehadiran')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Kelola Kehadiran
            </button>
          </div>

          {metrics.todayAttendance.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada karyawan yang melakukan Clock-In selfie hari ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.todayAttendance.slice(0, 6).map((rec) => (
                <div key={rec.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {rec.clockInSelfie ? (
                      <img
                        src={rec.clockInSelfie}
                        alt={rec.employeeName}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {rec.employeeName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{rec.positionTitle}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatTimeHHmm(rec.clockInAt)} –{' '}
                      {rec.clockOutAt ? formatTimeHHmm(rec.clockOutAt) : 'Aktif'}
                    </div>
                    <div
                      className={`text-[11px] font-semibold ${
                        rec.status === 'terlambat' ? 'text-amber-600' : 'text-emerald-700'
                      }`}
                    >
                      {rec.status === 'terlambat' ? 'Terlambat' : 'Hadir'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900">Antrean Approval Cuti</h2>
            <button
              type="button"
              onClick={() => onNavigate('kehadiran')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Tinjau Semua
            </button>
          </div>

          {metrics.pendingLeaves.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Tidak ada pengajuan cuti yang menunggu persetujuan.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.pendingLeaves.slice(0, 5).map((lv) => (
                <div key={lv.id} className="px-5 py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {lv.employeeName}
                    </span>
                    <span className="text-xs font-mono text-amber-600 font-semibold shrink-0 tabular-nums">
                      {lv.totalDays} hari
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    {formatDateDDMMMYYYY(lv.startDate)} – {formatDateDDMMMYYYY(lv.endDate)}
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">{lv.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
