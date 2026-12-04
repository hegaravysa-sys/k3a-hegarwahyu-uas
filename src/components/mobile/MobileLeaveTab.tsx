import React, { useMemo, useState } from 'react';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { Employee, LeaveRequest, LeaveType } from '../../types/hrm';
import {
  calculateInclusiveDays,
  formatDateDDMMMYYYY,
  getTodayDateKey,
} from '../../utils/dateFormat';

interface MobileLeaveTabProps {
  employee: Employee;
  leaves: LeaveRequest[];
}

const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  cuti_tahunan: 'Cuti Tahunan',
  sakit: 'Izin Sakit',
  izin: 'Izin Pribadi',
};

export const MobileLeaveTab: React.FC<MobileLeaveTabProps> = ({ employee, leaves }) => {
  const { actions } = useHrm();
  const today = getTodayDateKey();
  const [type, setType] = useState<LeaveType>('cuti_tahunan');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const usedAnnual = useMemo(
    () =>
      leaves
        .filter((l) => l.status === 'disetujui' && l.type === 'cuti_tahunan')
        .reduce((sum, l) => sum + l.totalDays, 0),
    [leaves]
  );

  const remainingQuota = Math.max(0, employee.annualLeaveQuota - usedAnnual);
  const previewDays = calculateInclusiveDays(startDate, endDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (endDate < startDate) {
      setMessage({ kind: 'err', text: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' });
      return;
    }
    if (reason.trim().length < 3) {
      setMessage({ kind: 'err', text: 'Mohon isi alasan pengajuan minimal 3 karakter.' });
      return;
    }
    setSubmitting(true);
    try {
      await actions.submitLeaveRequest(employee, { type, startDate, endDate, reason });
      setReason('');
      setMessage({ kind: 'ok', text: 'Pengajuan cuti berhasil dikirim ke Backoffice.' });
    } catch (err) {
      setMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengirim pengajuan cuti.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (leaveId: string) => {
    try {
      await actions.cancelLeaveRequest(leaveId);
    } catch (err) {
      setMessage({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Gagal membatalkan pengajuan.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Kuota Cuti Tahunan Tersisa</p>
          <p className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {remainingQuota} Hari
          </p>
        </div>
        <div className="text-right text-[11px] text-slate-500 tabular-nums">
          <div>Terpakai: {usedAnnual} hr</div>
          <div>Jatah: {employee.annualLeaveQuota} hr</div>
        </div>
      </div>

      {/* Form Pengajuan Cuti */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3.5"
      >
        <div className="flex items-center gap-2">
          <CalendarPlus className="w-4 h-4 text-emerald-600" />
          <h2 className="font-display text-sm font-bold text-slate-900">Ajukan Cuti / Izin</h2>
        </div>

        {message && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-medium border ${
              message.kind === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Jenis</label>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
            {(['cuti_tahunan', 'sakit', 'izin'] as LeaveType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  type === t ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                {t === 'cuti_tahunan' ? 'Tahunan' : t === 'sakit' ? 'Sakit' : 'Izin'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="leave-start" className="block text-[11px] font-semibold text-slate-700 mb-1">
              Mulai
            </label>
            <input
              id="leave-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
              required
            />
            <span className="block text-[10px] text-slate-500 font-mono mt-1">
              {formatDateDDMMMYYYY(startDate)}
            </span>
          </div>
          <div>
            <label htmlFor="leave-end" className="block text-[11px] font-semibold text-slate-700 mb-1">
              Selesai
            </label>
            <input
              id="leave-end"
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
              required
            />
            <span className="block text-[10px] text-slate-500 font-mono mt-1">
              {formatDateDDMMMYYYY(endDate)}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-600">Total Durasi</span>
          <span className="font-mono font-bold text-slate-900 tabular-nums">{previewDays} Hari</span>
        </div>

        <div>
          <label htmlFor="leave-reason" className="block text-[11px] font-semibold text-slate-700 mb-1">
            Alasan / Keterangan
          </label>
          <textarea
            id="leave-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            placeholder="Tuliskan alasan cuti atau izin Anda..."
            className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            required
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Cuti'}
        </button>
      </form>

      {/* Riwayat Cuti */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="font-display text-xs font-bold text-slate-900">Riwayat Pengajuan Cuti</h3>
        </div>

        {leaves.length === 0 ? (
          <div className="p-5 text-center text-xs text-slate-500">
            Belum ada pengajuan cuti atau izin.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {leaves.map((item) => (
              <div key={item.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {LEAVE_TYPE_LABELS[item.type]} ·{' '}
                      <span className="font-mono font-semibold text-slate-600 tabular-nums">
                        {item.totalDays} hr
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                      {formatDateDDMMMYYYY(item.startDate)} – {formatDateDDMMMYYYY(item.endDate)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] font-semibold ${
                        item.status === 'disetujui'
                          ? 'text-emerald-700'
                          : item.status === 'ditolak'
                          ? 'text-red-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {item.status === 'disetujui'
                        ? 'Disetujui'
                        : item.status === 'ditolak'
                        ? 'Ditolak'
                        : 'Menunggu'}
                    </span>

                    {item.status === 'menunggu' && (
                      <button
                        type="button"
                        onClick={() => void handleCancel(item.id)}
                        aria-label="Batalkan pengajuan"
                        className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>

                {item.reviewNote && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700">
                    <span className="font-semibold">HR ({item.reviewedBy}):</span> {item.reviewNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
