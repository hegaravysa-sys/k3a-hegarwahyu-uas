export type AppPortalMode = 'employee' | 'admin';

export type EmployeeTab = 'beranda' | 'presensi' | 'cuti' | 'laporan' | 'profil';

export type AdminTab = 'ringkasan' | 'karyawan' | 'jadwal' | 'kehadiran' | 'payroll';

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: 'superadmin' | 'admin';
  createdAt?: unknown;
}

export interface Position {
  id: string;
  title: string;
  department: string;
  defaultDailyRate: number;
  description: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Employee {
  uid: string;
  nik: string;
  fullName: string;
  email: string;
  phone: string;
  positionId: string;
  positionTitle: string;
  department: string;
  dailyRate: number;
  joinDate: string; // YYYY-MM-DD canonical storage
  status: 'aktif' | 'nonaktif';
  essEnabled: boolean;
  essProvisionedAt: string;
  annualLeaveQuota: number;
  claimedFromId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkSchedule {
  id: string;
  workDays: string[]; // ['Sen', 'Sel', 'Rab', 'Kam', 'Jum']
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  lateToleranceMinutes: number;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  employeeUid: string;
  employeeName: string;
  positionTitle: string;
  dateKey: string; // YYYY-MM-DD
  clockInAt: string; // ISO string
  clockInSelfie: string; // compressed JPEG data URL
  clockOutAt: string; // ISO string or ''
  clockOutSelfie: string; // compressed JPEG data URL or ''
  status: 'hadir' | 'terlambat';
  dailyRateSnapshot: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LeaveType = 'cuti_tahunan' | 'sakit' | 'izin';
export type LeaveStatus = 'menunggu' | 'disetujui' | 'ditolak';

export interface LeaveRequest {
  id: string;
  employeeUid: string;
  employeeName: string;
  positionTitle: string;
  type: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewNote: string;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayrollItem {
  employeeUid: string;
  nik: string;
  employeeName: string;
  positionTitle: string;
  dailyRate: number;
  presentDays: number;
  lateDays: number;
  totalSalary: number;
}

export interface PayrollRun {
  id: string;
  periodLabel: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalEmployees: number;
  totalPresentDays: number;
  totalPayout: number;
  status: 'draft' | 'final';
  items: PayrollItem[];
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
