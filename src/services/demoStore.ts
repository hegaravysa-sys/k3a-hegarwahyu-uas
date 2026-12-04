import type {
  AttendanceRecord,
  Employee,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  PayrollItem,
  PayrollRun,
  Position,
  WorkSchedule,
} from '../types/hrm';
import {
  calculateInclusiveDays,
  formatDateDDMMMYYYY,
  getTodayDateKey,
  isLateClockIn,
} from '../utils/dateFormat';

export interface DemoDatabaseState {
  positions: Position[];
  employees: Employee[];
  workSchedule: WorkSchedule;
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  payrollRuns: PayrollRun[];
}

const STORAGE_KEY = 'karyapay_demo_db_v1';
const CHANNEL_NAME = 'karyapay_demo_sync_v1';

function shiftDateKey(baseDateKey: string, deltaDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function makeAvatarSelfieSvg(initials: string, bgHex: string, action: string, dateKey: string, timeStr: string): string {
  const label = `${formatDateDDMMMYYYY(dateKey)} ${timeStr}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360">
    <rect width="360" height="360" fill="${bgHex}"/>
    <circle cx="180" cy="132" r="52" fill="#FFFFFF" fill-opacity="0.22"/>
    <path d="M92 296c0-48.6 39.4-88 88-88s88 39.4 88 88" fill="#FFFFFF" fill-opacity="0.22"/>
    <text x="180" y="148" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="700" font-size="40">${initials}</text>
    <rect x="0" y="294" width="360" height="66" fill="#0F172A" fill-opacity="0.82"/>
    <text x="18" y="320" fill="#34D399" font-family="sans-serif" font-weight="700" font-size="12">KARYAPAY ${action}</text>
    <text x="18" y="342" fill="#FFFFFF" font-family="sans-serif" font-weight="600" font-size="13">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createInitialDemoState(): DemoDatabaseState {
  const today = getTodayDateKey();
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const d4 = shiftDateKey(today, -4);

  const positions: Position[] = [
    {
      id: 'pos_ops',
      title: 'Staff Operasional',
      department: 'Operasional',
      defaultDailyRate: 220000,
      description: 'Pengelolaan operasional harian dan distribusi lapangan',
    },
    {
      id: 'pos_fin',
      title: 'Analis Keuangan',
      department: 'Keuangan',
      defaultDailyRate: 300000,
      description: 'Rekonsiliasi transaksi, laporan arus kas, dan payroll',
    },
    {
      id: 'pos_eng',
      title: 'Product Engineer',
      department: 'Teknologi',
      defaultDailyRate: 400000,
      description: 'Pengembangan sistem aplikasi internal dan PWA',
    },
    {
      id: 'pos_cs',
      title: 'Customer Success',
      department: 'Layanan Mitra',
      defaultDailyRate: 200000,
      description: 'Pendampingan mitra dan penanganan tiket layanan',
    },
  ];

  const employees: Employee[] = [
    {
      uid: 'demo_emp_budi',
      nik: 'KP-2026-001',
      fullName: 'Budi Santoso',
      email: 'budi.santoso@karyapay.demo',
      phone: '0812-3456-7801',
      positionId: 'pos_ops',
      positionTitle: 'Staff Operasional',
      department: 'Operasional',
      dailyRate: 220000,
      joinDate: '2025-03-10',
      status: 'aktif',
      essEnabled: true,
      essProvisionedAt: '2025-03-10T08:00:00.000Z',
      annualLeaveQuota: 12,
    },
    {
      uid: 'demo_emp_siti',
      nik: 'KP-2026-002',
      fullName: 'Siti Rahmawati',
      email: 'siti.rahma@karyapay.demo',
      phone: '0813-9821-4402',
      positionId: 'pos_fin',
      positionTitle: 'Analis Keuangan',
      department: 'Keuangan',
      dailyRate: 300000,
      joinDate: '2024-11-04',
      status: 'aktif',
      essEnabled: true,
      essProvisionedAt: '2024-11-04T08:00:00.000Z',
      annualLeaveQuota: 12,
    },
    {
      uid: 'demo_emp_andi',
      nik: 'KP-2026-003',
      fullName: 'Andi Pratama',
      email: 'andi.pratama@karyapay.demo',
      phone: '0815-7740-1103',
      positionId: 'pos_eng',
      positionTitle: 'Product Engineer',
      department: 'Teknologi',
      dailyRate: 400000,
      joinDate: '2025-01-15',
      status: 'aktif',
      essEnabled: true,
      essProvisionedAt: '2025-01-15T08:00:00.000Z',
      annualLeaveQuota: 14,
    },
    {
      uid: 'demo_emp_dewi',
      nik: 'KP-2026-004',
      fullName: 'Dewi Lestari',
      email: 'dewi.lestari@karyapay.demo',
      phone: '0817-6620-8804',
      positionId: 'pos_cs',
      positionTitle: 'Customer Success',
      department: 'Layanan Mitra',
      dailyRate: 200000,
      joinDate: '2025-07-01',
      status: 'aktif',
      essEnabled: true,
      essProvisionedAt: '2025-07-01T08:00:00.000Z',
      annualLeaveQuota: 12,
    },
  ];

  const rawAttendance: AttendanceRecord[] = [
    // Today records for Siti, Andi, Dewi (Budi hasn't clocked in yet so user can demo Selfie Clock-In!)
    {
      id: `demo_emp_siti_${today}`,
      employeeUid: 'demo_emp_siti',
      employeeName: 'Siti Rahmawati',
      positionTitle: 'Analis Keuangan',
      dateKey: today,
      clockInAt: `${today}T07:54:00`,
      clockInSelfie: makeAvatarSelfieSvg('SR', '#059669', 'CLOCK-IN', today, '07:54'),
      clockOutAt: '',
      clockOutSelfie: '',
      status: 'hadir',
      dailyRateSnapshot: 300000,
    },
    {
      id: `demo_emp_andi_${today}`,
      employeeUid: 'demo_emp_andi',
      employeeName: 'Andi Pratama',
      positionTitle: 'Product Engineer',
      dateKey: today,
      clockInAt: `${today}T08:22:00`,
      clockInSelfie: makeAvatarSelfieSvg('AP', '#0D9488', 'CLOCK-IN', today, '08:22'),
      clockOutAt: '',
      clockOutSelfie: '',
      status: 'terlambat',
      dailyRateSnapshot: 400000,
    },
    {
      id: `demo_emp_dewi_${today}`,
      employeeUid: 'demo_emp_dewi',
      employeeName: 'Dewi Lestari',
      positionTitle: 'Customer Success',
      dateKey: today,
      clockInAt: `${today}T07:59:00`,
      clockInSelfie: makeAvatarSelfieSvg('DL', '#047857', 'CLOCK-IN', today, '07:59'),
      clockOutAt: '',
      clockOutSelfie: '',
      status: 'hadir',
      dailyRateSnapshot: 200000,
    },
    // Previous days for Budi Santoso & colleagues
    ...[d1, d2, d3, d4].flatMap((dk, idx) => {
      const records: AttendanceRecord[] = [
        {
          id: `demo_emp_budi_${dk}`,
          employeeUid: 'demo_emp_budi',
          employeeName: 'Budi Santoso',
          positionTitle: 'Staff Operasional',
          dateKey: dk,
          clockInAt: `${dk}T${idx === 1 ? '08:21:00' : '07:55:00'}`,
          clockInSelfie: makeAvatarSelfieSvg('BS', '#059669', 'CLOCK-IN', dk, idx === 1 ? '08:21' : '07:55'),
          clockOutAt: `${dk}T17:06:00`,
          clockOutSelfie: makeAvatarSelfieSvg('BS', '#1E293B', 'CLOCK-OUT', dk, '17:06'),
          status: idx === 1 ? 'terlambat' : 'hadir',
          dailyRateSnapshot: 220000,
        },
        {
          id: `demo_emp_siti_${dk}`,
          employeeUid: 'demo_emp_siti',
          employeeName: 'Siti Rahmawati',
          positionTitle: 'Analis Keuangan',
          dateKey: dk,
          clockInAt: `${dk}T07:50:00`,
          clockInSelfie: makeAvatarSelfieSvg('SR', '#059669', 'CLOCK-IN', dk, '07:50'),
          clockOutAt: `${dk}T17:02:00`,
          clockOutSelfie: makeAvatarSelfieSvg('SR', '#1E293B', 'CLOCK-OUT', dk, '17:02'),
          status: 'hadir',
          dailyRateSnapshot: 300000,
        },
        {
          id: `demo_emp_andi_${dk}`,
          employeeUid: 'demo_emp_andi',
          employeeName: 'Andi Pratama',
          positionTitle: 'Product Engineer',
          dateKey: dk,
          clockInAt: `${dk}T08:04:00`,
          clockInSelfie: makeAvatarSelfieSvg('AP', '#0D9488', 'CLOCK-IN', dk, '08:04'),
          clockOutAt: `${dk}T17:15:00`,
          clockOutSelfie: makeAvatarSelfieSvg('AP', '#1E293B', 'CLOCK-OUT', dk, '17:15'),
          status: 'hadir',
          dailyRateSnapshot: 400000,
        },
      ];
      if (idx % 2 === 0) {
        records.push({
          id: `demo_emp_dewi_${dk}`,
          employeeUid: 'demo_emp_dewi',
          employeeName: 'Dewi Lestari',
          positionTitle: 'Customer Success',
          dateKey: dk,
          clockInAt: `${dk}T07:58:00`,
          clockInSelfie: makeAvatarSelfieSvg('DL', '#047857', 'CLOCK-IN', dk, '07:58'),
          clockOutAt: `${dk}T17:01:00`,
          clockOutSelfie: makeAvatarSelfieSvg('DL', '#1E293B', 'CLOCK-OUT', dk, '17:01'),
          status: 'hadir',
          dailyRateSnapshot: 200000,
        });
      }
      return records;
    }),
  ];
  const attendance = rawAttendance.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const leaves: LeaveRequest[] = [
    {
      id: 'demo_leave_1',
      employeeUid: 'demo_emp_budi',
      employeeName: 'Budi Santoso',
      positionTitle: 'Staff Operasional',
      type: 'cuti_tahunan',
      startDate: shiftDateKey(today, 3),
      endDate: shiftDateKey(today, 4),
      totalDays: 2,
      reason: 'Keperluan acara keluarga di luar kota.',
      status: 'menunggu',
      reviewNote: '',
      reviewedBy: '',
    },
    {
      id: 'demo_leave_2',
      employeeUid: 'demo_emp_dewi',
      employeeName: 'Dewi Lestari',
      positionTitle: 'Customer Success',
      type: 'sakit',
      startDate: d1,
      endDate: d1,
      totalDays: 1,
      reason: 'Demam ringan dan istirahat sesuai saran dokter.',
      status: 'disetujui',
      reviewNote: 'Semoga lekas pulih, surat dokter sudah diterima.',
      reviewedBy: 'HR Demo Admin',
    },
    {
      id: 'demo_leave_3',
      employeeUid: 'demo_emp_andi',
      employeeName: 'Andi Pratama',
      positionTitle: 'Product Engineer',
      type: 'izin',
      startDate: shiftDateKey(today, 7),
      endDate: shiftDateKey(today, 7),
      totalDays: 1,
      reason: 'Mengurus perpanjangan dokumen kependudukan.',
      status: 'menunggu',
      reviewNote: '',
      reviewedBy: '',
    },
  ];

  const workSchedule: WorkSchedule = {
    id: 'default',
    workDays: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
    startTime: '08:00',
    endTime: '17:00',
    lateToleranceMinutes: 15,
  };

  return {
    positions,
    employees,
    workSchedule,
    attendance,
    leaves,
    payrollRuns: [],
  };
}

let memoryState: DemoDatabaseState | null = null;
const listeners = new Set<(state: DemoDatabaseState) => void>();
let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => {
      memoryState = readFromStorage();
      notifyListeners();
    };
  }
  return channel;
}

function readFromStorage(): DemoDatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoDatabaseState;
    }
  } catch {
    // ignore corrupted storage
  }
  const initial = createInitialDemoState();
  writeToStorage(initial, false);
  return initial;
}

function writeToStorage(next: DemoDatabaseState, broadcast = true) {
  memoryState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  if (broadcast) {
    getChannel()?.postMessage({ updatedAt: Date.now() });
  }
}

function notifyListeners() {
  const current = getDemoState();
  listeners.forEach((cb) => cb(current));
}

export function getDemoState(): DemoDatabaseState {
  if (!memoryState) {
    getChannel();
    memoryState = readFromStorage();
  }
  return memoryState;
}

export function subscribeDemoState(cb: (state: DemoDatabaseState) => void): () => void {
  listeners.add(cb);
  cb(getDemoState());
  return () => {
    listeners.delete(cb);
  };
}

function updateDemoState(updater: (prev: DemoDatabaseState) => DemoDatabaseState) {
  const next = updater(getDemoState());
  writeToStorage(next, true);
  notifyListeners();
}

export function resetDemoDatabase(): void {
  const fresh = createInitialDemoState();
  writeToStorage(fresh, true);
  notifyListeners();
}

// --- Demo Mutations ---

function uidSuffix(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function demoCreatePosition(input: {
  title: string;
  department: string;
  defaultDailyRate: number;
  description: string;
}): string {
  const id = `pos_${uidSuffix()}`;
  updateDemoState((prev) => ({
    ...prev,
    positions: [
      ...prev.positions,
      {
        id,
        title: input.title.trim(),
        department: input.department.trim(),
        defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
        description: input.description.trim(),
      },
    ].sort((a, b) => a.title.localeCompare(b.title)),
  }));
  return id;
}

export function demoUpdatePosition(
  id: string,
  input: { title: string; department: string; defaultDailyRate: number; description: string }
): void {
  updateDemoState((prev) => ({
    ...prev,
    positions: prev.positions.map((p) =>
      p.id === id
        ? {
            ...p,
            title: input.title.trim(),
            department: input.department.trim(),
            defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
            description: input.description.trim(),
          }
        : p
    ),
  }));
}

export function demoDeletePosition(id: string): void {
  updateDemoState((prev) => ({
    ...prev,
    positions: prev.positions.filter((p) => p.id !== id),
  }));
}

export function demoCreateEmployee(input: {
  nik: string;
  fullName: string;
  email: string;
  phone: string;
  positionId: string;
  positionTitle: string;
  department: string;
  dailyRate: number;
  joinDate: string;
  status: 'aktif' | 'nonaktif';
  annualLeaveQuota: number;
  essPassword?: string;
}): string {
  const uid = `demo_emp_${uidSuffix()}`;
  updateDemoState((prev) => ({
    ...prev,
    employees: [
      ...prev.employees,
      {
        uid,
        nik: input.nik.trim(),
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        positionId: input.positionId,
        positionTitle: input.positionTitle,
        department: input.department,
        dailyRate: Math.max(0, Math.round(input.dailyRate)),
        joinDate: input.joinDate,
        status: input.status,
        essEnabled: true,
        essProvisionedAt: new Date().toISOString(),
        annualLeaveQuota: Math.max(0, Math.round(input.annualLeaveQuota)),
      },
    ].sort((a, b) => a.fullName.localeCompare(b.fullName)),
  }));
  return uid;
}

export function demoUpdateEmployee(
  uid: string,
  input: {
    nik: string;
    fullName: string;
    email: string;
    phone: string;
    positionId: string;
    positionTitle: string;
    department: string;
    dailyRate: number;
    joinDate: string;
    status: 'aktif' | 'nonaktif';
    annualLeaveQuota: number;
  }
): void {
  updateDemoState((prev) => ({
    ...prev,
    employees: prev.employees.map((e) =>
      e.uid === uid
        ? {
            ...e,
            nik: input.nik.trim(),
            fullName: input.fullName.trim(),
            email: input.email.trim().toLowerCase(),
            phone: input.phone.trim(),
            positionId: input.positionId,
            positionTitle: input.positionTitle,
            department: input.department,
            dailyRate: Math.max(0, Math.round(input.dailyRate)),
            joinDate: input.joinDate,
            status: input.status,
            annualLeaveQuota: Math.max(0, Math.round(input.annualLeaveQuota)),
          }
        : e
    ),
  }));
}

export function demoDeleteEmployee(uid: string): void {
  updateDemoState((prev) => ({
    ...prev,
    employees: prev.employees.filter((e) => e.uid !== uid),
  }));
}

export function demoSaveWorkSchedule(input: {
  workDays: string[];
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
}): void {
  updateDemoState((prev) => ({
    ...prev,
    workSchedule: {
      id: 'default',
      workDays: input.workDays,
      startTime: input.startTime,
      endTime: input.endTime,
      lateToleranceMinutes: input.lateToleranceMinutes,
    },
  }));
}

export function demoClockIn(
  employee: Employee,
  selfieDataUrl: string,
  schedule: WorkSchedule | null
): void {
  const dateKey = getTodayDateKey();
  const id = `${employee.uid}_${dateKey}`;
  const nowIso = new Date().toISOString();
  const late = schedule
    ? isLateClockIn(nowIso, schedule.startTime, schedule.lateToleranceMinutes)
    : false;

  updateDemoState((prev) => {
    const filtered = prev.attendance.filter((a) => a.id !== id);
    const nextRec: AttendanceRecord = {
      id,
      employeeUid: employee.uid,
      employeeName: employee.fullName,
      positionTitle: employee.positionTitle,
      dateKey,
      clockInAt: nowIso,
      clockInSelfie: selfieDataUrl,
      clockOutAt: '',
      clockOutSelfie: '',
      status: late ? 'terlambat' : 'hadir',
      dailyRateSnapshot: employee.dailyRate,
    };
    return {
      ...prev,
      attendance: [nextRec, ...filtered].sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    };
  });
}

export function demoClockOut(recordId: string, selfieDataUrl: string): void {
  const nowIso = new Date().toISOString();
  updateDemoState((prev) => ({
    ...prev,
    attendance: prev.attendance.map((a) =>
      a.id === recordId ? { ...a, clockOutAt: nowIso, clockOutSelfie: selfieDataUrl } : a
    ),
  }));
}

export function demoSubmitLeave(
  employee: Employee,
  input: { type: LeaveType; startDate: string; endDate: string; reason: string }
): string {
  const id = `demo_leave_${uidSuffix()}`;
  const totalDays = calculateInclusiveDays(input.startDate, input.endDate);
  updateDemoState((prev) => ({
    ...prev,
    leaves: [
      {
        id,
        employeeUid: employee.uid,
        employeeName: employee.fullName,
        positionTitle: employee.positionTitle,
        type: input.type,
        startDate: input.startDate,
        endDate: input.endDate,
        totalDays,
        reason: input.reason.trim(),
        status: 'menunggu',
        reviewNote: '',
        reviewedBy: '',
      },
      ...prev.leaves,
    ],
  }));
  return id;
}

export function demoCancelLeave(leaveId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    leaves: prev.leaves.filter((l) => l.id !== leaveId),
  }));
}

export function demoReviewLeave(
  leaveId: string,
  status: Exclude<LeaveStatus, 'menunggu'>,
  reviewNote: string,
  reviewedBy: string
): void {
  updateDemoState((prev) => ({
    ...prev,
    leaves: prev.leaves.map((l) =>
      l.id === leaveId ? { ...l, status, reviewNote: reviewNote.trim(), reviewedBy } : l
    ),
  }));
}

export function demoSavePayrollRun(input: {
  periodLabel: string;
  startDate: string;
  endDate: string;
  items: PayrollItem[];
  status: 'draft' | 'final';
  createdBy: string;
}): string {
  const id = `demo_pay_${uidSuffix()}`;
  const totalEmployees = input.items.length;
  const totalPresentDays = input.items.reduce((sum, i) => sum + i.presentDays, 0);
  const totalPayout = input.items.reduce((sum, i) => sum + i.totalSalary, 0);

  updateDemoState((prev) => ({
    ...prev,
    payrollRuns: [
      {
        id,
        periodLabel: input.periodLabel,
        startDate: input.startDate,
        endDate: input.endDate,
        totalEmployees,
        totalPresentDays,
        totalPayout,
        status: input.status,
        items: input.items,
        createdBy: input.createdBy,
      },
      ...prev.payrollRuns,
    ],
  }));
  return id;
}

export function demoFinalizePayrollRun(runId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    payrollRuns: prev.payrollRuns.map((r) => (r.id === runId ? { ...r, status: 'final' } : r)),
  }));
}

export function demoDeletePayrollRun(runId: string): void {
  updateDemoState((prev) => ({
    ...prev,
    payrollRuns: prev.payrollRuns.filter((r) => r.id !== runId),
  }));
}
