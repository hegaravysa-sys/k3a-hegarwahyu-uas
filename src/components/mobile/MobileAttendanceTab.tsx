import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Clock, RefreshCw, ShieldAlert } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { AttendanceRecord, Employee, WorkSchedule } from '../../types/hrm';
import { captureWatermarkedSelfie } from '../../utils/camera';
import {
  formatCurrencyIDR,
  formatDateDDMMMYYYY,
  formatTimeHHmm,
  formatTimeHHmmss,
  getIndonesianDayName,
  getTodayDateKey,
} from '../../utils/dateFormat';

interface MobileAttendanceTabProps {
  employee: Employee;
  attendance: AttendanceRecord[];
  schedule: WorkSchedule | null;
}

export const MobileAttendanceTab: React.FC<MobileAttendanceTabProps> = ({
  employee,
  attendance,
  schedule,
}) => {
  const { actions } = useHrm();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [now, setNow] = useState<Date>(() => new Date());
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const todayKey = getTodayDateKey();
  const todayRecord = attendance.find((a) => a.dateKey === todayKey) ?? null;
  const isClockedIn = !!todayRecord?.clockInAt;
  const isClockedOut = !!todayRecord?.clockOutAt;
  const needsCamera = !isClockedOut;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser atau perangkat ini tidak mendukung akses kamera langsung.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
    } catch {
      setCameraError(
        'Izin kamera belum aktif. Izinkan akses kamera pada browser lalu ketuk tombol aktifkan.'
      );
    }
  };

  useEffect(() => {
    if (needsCamera) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [needsCamera]);

  const handleClockAction = async () => {
    setFeedback(null);
    if (employee.status !== 'aktif') {
      setFeedback({ type: 'error', text: 'Status akun Anda nonaktif. Hubungi HR Backoffice.' });
      return;
    }
    if (!videoRef.current || !cameraReady) {
      setFeedback({ type: 'error', text: 'Kamera selfie belum aktif. Pastikan kamera menyala sebelum presensi.' });
      return;
    }

    setSubmitting(true);
    try {
      setFlashActive(true);
      window.setTimeout(() => setFlashActive(false), 180);

      if (!isClockedIn) {
        const selfieUrl = captureWatermarkedSelfie(videoRef.current, employee.fullName, 'CLOCK-IN');
        await actions.clockInWithSelfie(employee, selfieUrl, schedule);
        setFeedback({
          type: 'success',
          text: `Clock-In tercatat pada ${formatDateDDMMMYYYY(new Date())} pukul ${formatTimeHHmmss(new Date())}.`,
        });
      } else if (todayRecord && !isClockedOut) {
        const selfieUrl = captureWatermarkedSelfie(videoRef.current, employee.fullName, 'CLOCK-OUT');
        await actions.clockOutWithSelfie(todayRecord.id, selfieUrl);
        setFeedback({
          type: 'success',
          text: `Clock-Out tercatat pada ${formatDateDDMMMYYYY(new Date())} pukul ${formatTimeHHmmss(new Date())}.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan presensi selfie.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Clock Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-slate-500">
            {getIndonesianDayName(todayKey)}, {formatDateDDMMMYYYY(todayKey)}
          </p>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
            {formatTimeHHmmss(now)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-medium text-slate-500">Shift Kerja</div>
          <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
            {schedule ? `${schedule.startTime}–${schedule.endTime}` : '08:00–17:00'}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Portrait Camera + Simultaneous Selfie Button */}
      {!isClockedOut ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">
                {!isClockedIn ? 'Selfie Masuk (Clock-In)' : 'Selfie Pulang (Clock-Out)'}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Klik tombol untuk mengambil foto selfie sekaligus presensi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void startCamera()}
              aria-label="Muat ulang kamera"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {cameraReady && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-44 h-56 rounded-full border-2 border-dashed border-emerald-300/75" />
              </div>
            )}

            {flashActive && <div className="absolute inset-0 bg-white/90 transition-opacity" />}

            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center bg-slate-900 text-white">
                {cameraError ? (
                  <>
                    <ShieldAlert className="w-7 h-7 text-amber-400 mb-2" />
                    <p className="text-xs text-slate-200 leading-relaxed mb-3">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Aktifkan Kamera
                    </button>
                  </>
                ) : (
                  <>
                    <Camera className="w-7 h-7 text-emerald-400 mb-2 animate-pulse" />
                    <p className="text-xs text-slate-300">Menyiapkan kamera depan...</p>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!cameraReady || submitting}
            onClick={() => void handleClockAction()}
            className={`w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 ${
              !isClockedIn
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>
              {submitting
                ? 'Menyimpan Foto & Presensi...'
                : !isClockedIn
                ? 'Ambil Selfie & Masuk (Clock-In)'
                : 'Ambil Selfie & Pulang (Clock-Out)'}
            </span>
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-emerald-200 p-5 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Presensi Hari Ini Selesai
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Clock-In &amp; Clock-Out pada {formatDateDDMMMYYYY(todayKey)} selesai. Gaji harian{' '}
            <strong className="font-mono text-emerald-700">
              {formatCurrencyIDR(todayRecord?.dailyRateSnapshot ?? employee.dailyRate)}
            </strong>{' '}
            tercatat.
          </p>
        </div>
      )}

      {/* Today's Verification Summary */}
      <div className="rounded-3xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-bold text-slate-900">Bukti Presensi Hari Ini</h3>
          <Clock className="w-3.5 h-3.5 text-slate-400" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 p-2.5 space-y-1.5 bg-slate-50/50">
            <div className="text-[10px] font-semibold text-slate-500">CLOCK-IN</div>
            {todayRecord?.clockInSelfie ? (
              <img
                src={todayRecord.clockInSelfie}
                alt="Selfie Clock-In"
                className="w-full aspect-square rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-full aspect-square rounded-xl bg-slate-100 flex items-center justify-center text-[11px] text-slate-400">
                Belum ada
              </div>
            )}
            <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
              {todayRecord?.clockInAt ? formatTimeHHmm(todayRecord.clockInAt) : '--:--'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-2.5 space-y-1.5 bg-slate-50/50">
            <div className="text-[10px] font-semibold text-slate-500">CLOCK-OUT</div>
            {todayRecord?.clockOutSelfie ? (
              <img
                src={todayRecord.clockOutSelfie}
                alt="Selfie Clock-Out"
                className="w-full aspect-square rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-full aspect-square rounded-xl bg-slate-100 flex items-center justify-center text-[11px] text-slate-400">
                Belum ada
              </div>
            )}
            <div className="font-mono text-xs font-bold text-slate-900 tabular-nums">
              {todayRecord?.clockOutAt ? formatTimeHHmm(todayRecord.clockOutAt) : '--:--'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
