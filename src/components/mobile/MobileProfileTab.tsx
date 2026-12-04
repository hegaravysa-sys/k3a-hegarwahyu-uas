import React, { useMemo } from 'react';
import { ArrowLeftRight, BadgeCheck, LogOut, Wallet } from 'lucide-react';
import type { AttendanceRecord, Employee } from '../../types/hrm';
import { formatCurrencyIDR, formatDateDDMMMYYYY, getTodayDateKey } from '../../utils/dateFormat';
import { PWAInstallButton } from '../PWAInstallButton';

interface MobileProfileTabProps {
  employee: Employee;
  attendance: AttendanceRecord[];
  onSwitchToAdminPortal: () => void;
  onSignOut: () => void;
}

export const MobileProfileTab: React.FC<MobileProfileTabProps> = ({
  employee,
  attendance,
  onSwitchToAdminPortal,
  onSignOut,
}) => {
  const monthPrefix = getTodayDateKey().slice(0, 7);

  const monthPay = useMemo(() => {
    const records = attendance.filter((a) => a.dateKey.startsWith(monthPrefix));
    const days = records.length;
    const total = records.reduce((sum, r) => sum + (r.dailyRateSnapshot || employee.dailyRate), 0);
    return { days, total };
  }, [attendance, monthPrefix, employee.dailyRate]);

  return (
    <div className="space-y-4">
      {/* Identity Card */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
          {employee.fullName
            .split(' ')
            .slice(0, 2)
            .map((p) => p[0])
            .join('')
            .toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="font-display text-base font-bold text-slate-900 truncate">
              {employee.fullName}
            </h1>
            <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xs text-slate-600 truncate">
            {employee.positionTitle} · {employee.department}
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-0.5">NIK: {employee.nik}</p>
        </div>
      </div>

      {/* Biodata */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h2 className="font-display text-xs font-bold text-slate-900">Biodata Karyawan</h2>
        </div>
        <dl className="divide-y divide-slate-100 text-xs">
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-slate-500">Email ESS</dt>
            <dd className="font-medium text-slate-900 truncate">{employee.email}</dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-slate-500">No. Telepon</dt>
            <dd className="font-mono text-slate-900">{employee.phone || '-'}</dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-slate-500">Jabatan</dt>
            <dd className="font-medium text-slate-900 text-right">
              {employee.positionTitle} ({employee.department})
            </dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-slate-500">Tanggal Bergabung</dt>
            <dd className="font-mono text-slate-900 tabular-nums">
              {formatDateDDMMMYYYY(employee.joinDate)}
            </dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-slate-500">Status</dt>
            <dd className="font-semibold text-emerald-700">
              {employee.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Gaji Harian */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-600" />
          <h2 className="font-display text-xs font-bold text-slate-900">Informasi Gaji Harian</h2>
        </div>
        <div className="p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Tarif Gaji Harian</span>
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {formatCurrencyIDR(employee.dailyRate)} / hari
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Kehadiran Bulan Ini</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {monthPay.days} hari hadir
            </span>
          </div>
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
            <span className="font-semibold text-slate-700">Akumulasi Gaji Berjalan</span>
            <span className="font-mono text-base font-bold text-emerald-700 tabular-nums">
              {formatCurrencyIDR(monthPay.total)}
            </span>
          </div>
        </div>
      </section>

      {/* Actions */}
      <div className="rounded-3xl bg-white border border-slate-200 p-3.5 space-y-2">
        <PWAInstallButton variant="full" />

        <button
          type="button"
          onClick={onSwitchToAdminPortal}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>Beralih ke Backoffice (Lanskap)</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar Akun ESS</span>
        </button>
      </div>
    </div>
  );
};
