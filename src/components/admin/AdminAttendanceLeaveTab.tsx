import React, { useMemo, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { AttendanceRecord, LeaveRequest } from '../../types/hrm';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  formatTimeHHmm,
} from '../../utils/dateFormat';

interface AdminAttendanceLeaveTabProps {
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  adminName: string;
}

export const AdminAttendanceLeaveTab: React.FC<AdminAttendanceLeaveTabProps> = ({
  attendance,
  leaves,
  adminName,
}) => {
  const { actions } = useHrm();
  const [subTab, setSubTab] = useState<'attendance' | 'leaves'>('attendance');
  const [dateFilter, setDateFilter] = useState('');
  const [leaveFilter, setLeaveFilter] = useState<'menunggu' | 'semua'>('menunggu');
  const [inspectRecord, setInspectRecord] = useState<AttendanceRecord | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filteredAttendance = useMemo(() => {
    if (!dateFilter) return attendance;
    return attendance.filter((a) => a.dateKey === dateFilter);
  }, [attendance, dateFilter]);

  const filteredLeaves = useMemo(() => {
    if (leaveFilter === 'menunggu') return leaves.filter((l) => l.status === 'menunggu');
    return leaves;
  }, [leaves, leaveFilter]);

  const pendingCount = leaves.filter((l) => l.status === 'menunggu').length;

  const handleReview = async (leaveId: string, decision: 'disetujui' | 'ditolak') => {
    setProcessingId(leaveId);
    try {
      await actions.reviewLeaveRequest(
        leaveId,
        decision,
        reviewNotes[leaveId] || (decision === 'disetujui' ? 'Disetujui oleh HR' : 'Ditolak oleh HR'),
        adminName
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
          <button
            type="button"
            onClick={() => setSubTab('attendance')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'attendance'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Kehadiran &amp; Selfie ({attendance.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('leaves')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'leaves'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Approval Cuti ({pendingCount} menunggu)
          </button>
        </div>

        {subTab === 'attendance' ? (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono text-slate-800"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
            <button
              type="button"
              onClick={() => setLeaveFilter('menunggu')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                leaveFilter === 'menunggu' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              Menunggu ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setLeaveFilter('semua')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                leaveFilter === 'semua' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              Semua ({leaves.length})
            </button>
          </div>
        )}
      </div>

      {subTab === 'attendance' ? (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          {filteredAttendance.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada data presensi selfie pada tanggal yang dipilih.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Selfie Masuk / Pulang</th>
                    <th className="py-3 px-4">Jam Masuk</th>
                    <th className="py-3 px-4">Jam Pulang</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Tarif Tercatat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                        {formatDateDDMMMYYYY(rec.dateKey)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{rec.employeeName}</div>
                        <div className="text-xs text-slate-500">{rec.positionTitle}</div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setInspectRecord(rec)}
                          className="inline-flex items-center gap-2 group"
                        >
                          {rec.clockInSelfie && (
                            <img
                              src={rec.clockInSelfie}
                              alt="Selfie In"
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200"
                            />
                          )}
                          {rec.clockOutSelfie && (
                            <img
                              src={rec.clockOutSelfie}
                              alt="Selfie Out"
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200"
                            />
                          )}
                          <span className="text-xs font-medium text-emerald-700 group-hover:underline inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat</span>
                          </span>
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-900 tabular-nums">
                        {formatTimeHHmm(rec.clockInAt)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-900 tabular-nums">
                        {rec.clockOutAt ? formatTimeHHmm(rec.clockOutAt) : '--:--'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            rec.status === 'terlambat' ? 'text-amber-600' : 'text-emerald-700'
                          }`}
                        >
                          {rec.status === 'terlambat' ? 'Terlambat' : 'Hadir'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyIDR(rec.dailyRateSnapshot)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden divide-y divide-slate-100">
          {filteredLeaves.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada pengajuan cuti pada kategori ini.
            </div>
          ) : (
            filteredLeaves.map((lv) => (
              <div key={lv.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{lv.employeeName}</span>
                    <span className="text-xs text-slate-500">· {lv.positionTitle}</span>
                    <span className="text-xs font-semibold text-emerald-700">
                      ·{' '}
                      {lv.type === 'cuti_tahunan'
                        ? 'Cuti Tahunan'
                        : lv.type === 'sakit'
                        ? 'Sakit'
                        : 'Izin'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-600 tabular-nums">
                    {formatDateDDMMMYYYY(lv.startDate)} – {formatDateDDMMMYYYY(lv.endDate)} ({lv.totalDays}{' '}
                    hari)
                  </div>
                  <p className="text-sm text-slate-700">{lv.reason}</p>
                  {lv.status !== 'menunggu' && (
                    <p className="text-xs text-slate-500">
                      Keputusan:{' '}
                      <strong
                        className={lv.status === 'disetujui' ? 'text-emerald-700' : 'text-red-600'}
                      >
                        {lv.status === 'disetujui' ? 'Disetujui' : 'Ditolak'}
                      </strong>{' '}
                      oleh {lv.reviewedBy} {lv.reviewNote ? `— "${lv.reviewNote}"` : ''}
                    </p>
                  )}
                </div>

                {lv.status === 'menunggu' && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={reviewNotes[lv.id] ?? ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [lv.id]: e.target.value }))
                      }
                      placeholder="Catatan persetujuan (opsional)"
                      className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs text-slate-900 min-w-[200px]"
                    />
                    <button
                      type="button"
                      disabled={processingId === lv.id}
                      onClick={() => void handleReview(lv.id, 'disetujui')}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>Setujui</span>
                    </button>
                    <button
                      type="button"
                      disabled={processingId === lv.id}
                      onClick={() => void handleReview(lv.id, 'ditolak')}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Selfie Inspection Modal */}
      {inspectRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Verifikasi Selfie · {inspectRecord.employeeName}
                </h3>
                <p className="text-xs font-mono text-slate-500 tabular-nums">
                  {formatDateDDMMMYYYY(inspectRecord.dateKey)} · {inspectRecord.positionTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectRecord(null)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Selfie Clock-In ({formatTimeHHmm(inspectRecord.clockInAt)})
                </div>
                {inspectRecord.clockInSelfie ? (
                  <img
                    src={inspectRecord.clockInSelfie}
                    alt="Clock-In Selfie"
                    className="w-full aspect-square rounded-xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    Tidak ada foto
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Selfie Clock-Out ({inspectRecord.clockOutAt ? formatTimeHHmm(inspectRecord.clockOutAt) : '--:--'})
                </div>
                {inspectRecord.clockOutSelfie ? (
                  <img
                    src={inspectRecord.clockOutSelfie}
                    alt="Clock-Out Selfie"
                    className="w-full aspect-square rounded-xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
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
