import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Save, Trash2 } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { AttendanceRecord, Employee, PayrollItem, PayrollRun } from '../../types/hrm';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  getMonthRangeKeys,
} from '../../utils/dateFormat';

interface AdminPayrollTabProps {
  employees: Employee[];
  attendance: AttendanceRecord[];
  payrollRuns: PayrollRun[];
  adminName: string;
}

export const AdminPayrollTab: React.FC<AdminPayrollTabProps> = ({
  employees,
  attendance,
  payrollRuns,
  adminName,
}) => {
  const { actions } = useHrm();
  const defaultRange = getMonthRangeKeys();
  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const computedItems: PayrollItem[] = useMemo(() => {
    const inRange = attendance.filter((a) => a.dateKey >= startDate && a.dateKey <= endDate);

    return employees.map((emp) => {
      const empRecs = inRange.filter((a) => a.employeeUid === emp.uid);
      const presentDays = empRecs.length;
      const lateDays = empRecs.filter((a) => a.status === 'terlambat').length;
      // Pure daily payroll model: Sum of daily rates on attended days
      const totalSalary = empRecs.reduce(
        (sum, r) => sum + (r.dailyRateSnapshot || emp.dailyRate),
        0
      );

      return {
        employeeUid: emp.uid,
        nik: emp.nik,
        employeeName: emp.fullName,
        positionTitle: emp.positionTitle,
        dailyRate: emp.dailyRate,
        presentDays,
        lateDays,
        totalSalary,
      };
    });
  }, [employees, attendance, startDate, endDate]);

  const totals = useMemo(() => {
    const presentDays = computedItems.reduce((sum, i) => sum + i.presentDays, 0);
    const payout = computedItems.reduce((sum, i) => sum + i.totalSalary, 0);
    return { presentDays, payout };
  }, [computedItems]);

  const periodLabel = `${formatDateDDMMMYYYY(startDate)} – ${formatDateDDMMMYYYY(endDate)}`;

  const handleSaveRun = async (status: 'draft' | 'final') => {
    setSaving(true);
    setNotice(null);
    try {
      await actions.savePayrollRun({
        periodLabel,
        startDate,
        endDate,
        items: computedItems,
        status,
        createdBy: adminName,
      });
      setNotice(
        status === 'final'
          ? `Payroll periode ${periodLabel} berhasil difinalisasi dan disimpan.`
          : `Draft payroll periode ${periodLabel} berhasil disimpan.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    const header = ['NIK', 'Nama Karyawan', 'Jabatan', 'Tarif Harian (Rp)', 'Hari Hadir', 'Terlambat', 'Total Gaji (Rp)'];
    const rows = computedItems.map((i) => [
      i.nik,
      `"${i.employeeName.replace(/"/g, '""')}"`,
      `"${i.positionTitle.replace(/"/g, '""')}"`,
      i.dailyRate,
      i.presentDays,
      i.lateDays,
      i.totalSalary,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KaryaPay_Payroll_${formatDateDDMMMYYYY(startDate)}_${formatDateDDMMMYYYY(endDate)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Period Selector & Formula Banner */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-slate-900">
            Perhitungan Payroll Harian
          </h2>
          <p className="text-xs text-slate-500">
            Formula murni berbasis kehadiran: <strong>Total Hari Hadir × Tarif Harian (Rp/hari)</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
              Dari ({formatDateDDMMMYYYY(startDate)})
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
              Sampai ({formatDateDDMMMYYYY(endDate)})
            </label>
            <input
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Live Payroll Calculation Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500">Periode Aktif</div>
            <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">{periodLabel}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={saving || computedItems.length === 0}
              onClick={() => void handleSaveRun('draft')}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Draft</span>
            </button>
            <button
              type="button"
              disabled={saving || computedItems.length === 0}
              onClick={() => void handleSaveRun('final')}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Finalisasi Payroll</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Karyawan</th>
                <th className="py-3 px-4">Jabatan</th>
                <th className="py-3 px-4 text-right">Tarif Harian</th>
                <th className="py-3 px-4 text-right">Hari Hadir</th>
                <th className="py-3 px-4 text-right">Total Gaji</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {computedItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada karyawan terdaftar untuk dihitung.
                  </td>
                </tr>
              ) : (
                computedItems.map((item) => (
                  <tr key={item.employeeUid} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.employeeName}</div>
                      <div className="text-xs font-mono text-slate-500">{item.nik}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{item.positionTitle}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatCurrencyIDR(item.dailyRate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {item.presentDays} hari
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyIDR(item.totalSalary)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-bold text-sm">
                <td colSpan={3} className="py-3.5 px-4 text-slate-900">
                  Grand Total Pembayaran ({computedItems.length} karyawan)
                </td>
                <td className="py-3.5 px-4 text-right font-mono text-slate-900 tabular-nums">
                  {totals.presentDays} hari
                </td>
                <td className="py-3.5 px-4 text-right font-mono text-base text-emerald-700 tabular-nums">
                  {formatCurrencyIDR(totals.payout)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Saved Payroll Runs History */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="font-display text-sm font-bold text-slate-900">Riwayat Periode Payroll Tersimpan</h3>
        </div>
        {payrollRuns.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Belum ada arsip periode payroll tersimpan.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payrollRuns.map((run) => (
              <div key={run.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {formatDateDDMMMYYYY(run.startDate)} – {formatDateDDMMMYYYY(run.endDate)}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {run.totalEmployees} karyawan · {run.totalPresentDays} total hari hadir · Dibuat oleh {run.createdBy}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyIDR(run.totalPayout)}
                    </div>
                    <div
                      className={`text-[11px] font-semibold ${
                        run.status === 'final' ? 'text-emerald-700' : 'text-amber-600'
                      }`}
                    >
                      {run.status === 'final' ? 'Final' : 'Draft'}
                    </div>
                  </div>

                  {run.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => void actions.finalizePayrollRun(run.id)}
                      className="min-h-[34px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Finalkan
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void actions.deletePayrollRun(run.id)}
                    aria-label="Hapus arsip payroll"
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
