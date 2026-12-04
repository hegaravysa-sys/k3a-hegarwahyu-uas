import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  provisionEmployeeAuthAccount,
  sendEmployeePasswordReset,
} from '../lib/firebase';
import type {
  AdminUser,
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

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function shiftDateKey(baseDateKey: string, deltaDays: number): string {
  const [y, m, d] = baseDateKey.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function makeSeedSelfieSvg(
  initials: string,
  bgHex: string,
  action: string,
  dateKey: string,
  timeStr: string
): string {
  const label = `${formatDateDDMMMYYYY(dateKey)} ${timeStr}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360"><rect width="360" height="360" fill="${bgHex}"/><circle cx="180" cy="132" r="52" fill="#FFFFFF" fill-opacity="0.22"/><path d="M92 296c0-48.6 39.4-88 88-88s88 39.4 88 88" fill="#FFFFFF" fill-opacity="0.22"/><text x="180" y="148" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="700" font-size="40">${initials}</text><rect x="0" y="294" width="360" height="66" fill="#0F172A" fill-opacity="0.82"/><text x="18" y="320" fill="#34D399" font-family="sans-serif" font-weight="700" font-size="12">KARYAPAY ${action}</text><text x="18" y="342" fill="#FFFFFF" font-family="sans-serif" font-weight="600" font-size="13">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function ensureAdminProfile(uid: string, email: string, name: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    const ref = doc(db, 'admins', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Omit<AdminUser, 'createdAt'> & { createdAt: unknown } = {
        uid,
        email: email.slice(0, 160),
        name: (name || 'Administrator').slice(0, 120),
        role: 'superadmin',
        createdAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureDefaultWorkSchedule(): Promise<void> {
  const path = 'workSchedules/default';
  try {
    const ref = doc(db, 'workSchedules', 'default');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: 'default',
        workDays: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
        startTime: '08:00',
        endTime: '17:00',
        lateToleranceMinutes: 15,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Real-time Subscriptions ---

export function subscribePositions(onData: (items: Position[]) => void): Unsubscribe {
  const path = 'positions';
  const q = query(collection(db, path), orderBy('title', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Position));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeEmployees(onData: (items: Employee[]) => void): Unsubscribe {
  const path = 'employees';
  const q = query(collection(db, path), orderBy('fullName', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Employee));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSingleEmployee(
  uid: string,
  onData: (emp: Employee | null) => void
): Unsubscribe {
  const path = `employees/${uid}`;
  return onSnapshot(
    doc(db, 'employees', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as Employee) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeWorkSchedule(onData: (schedule: WorkSchedule | null) => void): Unsubscribe {
  const path = 'workSchedules/default';
  return onSnapshot(
    doc(db, 'workSchedules', 'default'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as WorkSchedule) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeAllAttendance(onData: (items: AttendanceRecord[]) => void): Unsubscribe {
  const path = 'attendance';
  const q = query(collection(db, path), orderBy('dateKey', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as AttendanceRecord));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeEmployeeAttendance(
  employeeUid: string,
  onData: (items: AttendanceRecord[]) => void
): Unsubscribe {
  const path = 'attendance';
  const q = query(collection(db, path), where('employeeUid', '==', employeeUid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AttendanceRecord)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAllLeaves(onData: (items: LeaveRequest[]) => void): Unsubscribe {
  const path = 'leaveRequests';
  const q = query(collection(db, path), orderBy('startDate', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as LeaveRequest));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeEmployeeLeaves(
  employeeUid: string,
  onData: (items: LeaveRequest[]) => void
): Unsubscribe {
  const path = 'leaveRequests';
  const q = query(collection(db, path), where('employeeUid', '==', employeeUid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as LeaveRequest)
        .sort((a, b) => b.startDate.localeCompare(a.startDate));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribePayrollRuns(onData: (items: PayrollRun[]) => void): Unsubscribe {
  const path = 'payrollRuns';
  const q = query(collection(db, path), orderBy('startDate', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as PayrollRun));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

// --- Positions CRUD ---

export async function createPosition(input: {
  title: string;
  department: string;
  defaultDailyRate: number;
  description: string;
}): Promise<string> {
  const id = makeSafeId('pos');
  const path = `positions/${id}`;
  try {
    await setDoc(doc(db, 'positions', id), {
      id,
      title: input.title.trim().slice(0, 120),
      department: input.department.trim().slice(0, 120),
      defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
      description: input.description.trim().slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePosition(
  id: string,
  input: {
    title: string;
    department: string;
    defaultDailyRate: number;
    description: string;
  }
): Promise<void> {
  const path = `positions/${id}`;
  try {
    await updateDoc(doc(db, 'positions', id), {
      title: input.title.trim().slice(0, 120),
      department: input.department.trim().slice(0, 120),
      defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
      description: input.description.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePosition(id: string): Promise<void> {
  const path = `positions/${id}`;
  try {
    await deleteDoc(doc(db, 'positions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Employees & ESS Credential Provisioning ---

export interface EmployeeFormInput {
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
}

export async function createEmployeeWithESS(
  input: EmployeeFormInput,
  skipAuthIfDisabled = false
): Promise<{ uid: string; essProvisioned: boolean; authErrorCode?: string }> {
  let uid = '';
  let essEnabled = false;
  let essProvisionedAt = '';

  if (input.essPassword && input.essPassword.length >= 6) {
    try {
      const authResult = await provisionEmployeeAuthAccount(input.email, input.essPassword);
      uid = authResult.uid;
      essEnabled = true;
      essProvisionedAt = new Date().toISOString();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed' && skipAuthIfDisabled) {
        uid = makeSafeId('emp');
        essEnabled = false;
        essProvisionedAt = '';
      } else {
        throw err;
      }
    }
  } else {
    uid = makeSafeId('emp');
  }

  const path = `employees/${uid}`;
  try {
    await setDoc(doc(db, 'employees', uid), {
      uid,
      nik: input.nik.trim().slice(0, 40),
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().toLowerCase().slice(0, 160),
      phone: input.phone.trim().slice(0, 32),
      positionId: input.positionId,
      positionTitle: input.positionTitle.trim().slice(0, 120),
      department: input.department.trim().slice(0, 120),
      dailyRate: Math.max(0, Math.round(input.dailyRate)),
      joinDate: input.joinDate,
      status: input.status,
      essEnabled,
      essProvisionedAt,
      annualLeaveQuota: Math.max(0, Math.min(60, Math.round(input.annualLeaveQuota))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { uid, essProvisioned: essEnabled };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function activatePendingEmployeeESS(
  existingEmp: Employee,
  newEmail: string,
  password: string
): Promise<string> {
  const { uid } = await provisionEmployeeAuthAccount(newEmail, password);
  const newPath = `employees/${uid}`;
  try {
    await setDoc(doc(db, 'employees', uid), {
      uid,
      nik: existingEmp.nik,
      fullName: existingEmp.fullName,
      email: newEmail.trim().toLowerCase().slice(0, 160),
      phone: existingEmp.phone,
      positionId: existingEmp.positionId,
      positionTitle: existingEmp.positionTitle,
      department: existingEmp.department,
      dailyRate: existingEmp.dailyRate,
      joinDate: existingEmp.joinDate,
      status: existingEmp.status,
      essEnabled: true,
      essProvisionedAt: new Date().toISOString(),
      annualLeaveQuota: existingEmp.annualLeaveQuota,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (existingEmp.uid !== uid) {
      await deleteDoc(doc(db, 'employees', existingEmp.uid));
    }
    return uid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, newPath);
  }
}

export async function updateEmployee(uid: string, input: EmployeeFormInput): Promise<void> {
  const path = `employees/${uid}`;
  try {
    await updateDoc(doc(db, 'employees', uid), {
      nik: input.nik.trim().slice(0, 40),
      fullName: input.fullName.trim().slice(0, 120),
      email: input.email.trim().toLowerCase().slice(0, 160),
      phone: input.phone.trim().slice(0, 32),
      positionId: input.positionId,
      positionTitle: input.positionTitle.trim().slice(0, 120),
      department: input.department.trim().slice(0, 120),
      dailyRate: Math.max(0, Math.round(input.dailyRate)),
      joinDate: input.joinDate,
      status: input.status,
      annualLeaveQuota: Math.max(0, Math.min(60, Math.round(input.annualLeaveQuota))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEmployeeRecord(uid: string): Promise<void> {
  const path = `employees/${uid}`;
  try {
    await deleteDoc(doc(db, 'employees', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function triggerEmployeePasswordReset(email: string): Promise<void> {
  await sendEmployeePasswordReset(email);
}

// --- Work Schedule ---

export async function saveWorkSchedule(input: {
  workDays: string[];
  startTime: string;
  endTime: string;
  lateToleranceMinutes: number;
}): Promise<void> {
  const path = 'workSchedules/default';
  try {
    await setDoc(doc(db, 'workSchedules', 'default'), {
      id: 'default',
      workDays: input.workDays.length > 0 ? input.workDays : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
      startTime: input.startTime,
      endTime: input.endTime,
      lateToleranceMinutes: Math.max(0, Math.min(240, Math.round(input.lateToleranceMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Attendance (Selfie Clock-In / Clock-Out) ---

export async function clockInWithSelfie(
  employee: Employee,
  selfieDataUrl: string,
  schedule: WorkSchedule | null
): Promise<void> {
  const dateKey = getTodayDateKey();
  const id = `${employee.uid}_${dateKey}`;
  const path = `attendance/${id}`;
  const nowIso = new Date().toISOString();

  const late = schedule
    ? isLateClockIn(nowIso, schedule.startTime, schedule.lateToleranceMinutes)
    : false;

  try {
    await setDoc(doc(db, 'attendance', id), {
      id,
      employeeUid: employee.uid,
      employeeName: employee.fullName.slice(0, 120),
      positionTitle: employee.positionTitle.slice(0, 120),
      dateKey,
      clockInAt: nowIso,
      clockInSelfie: selfieDataUrl.slice(0, 150000),
      clockOutAt: '',
      clockOutSelfie: '',
      status: late ? 'terlambat' : 'hadir',
      dailyRateSnapshot: employee.dailyRate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clockOutWithSelfie(
  recordId: string,
  selfieDataUrl: string
): Promise<void> {
  const path = `attendance/${recordId}`;
  try {
    await updateDoc(doc(db, 'attendance', recordId), {
      clockOutAt: new Date().toISOString(),
      clockOutSelfie: selfieDataUrl.slice(0, 150000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Leave Requests ---

export async function submitLeaveRequest(
  employee: Employee,
  input: {
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }
): Promise<string> {
  const id = makeSafeId('leave');
  const path = `leaveRequests/${id}`;
  const totalDays = calculateInclusiveDays(input.startDate, input.endDate);

  try {
    await setDoc(doc(db, 'leaveRequests', id), {
      id,
      employeeUid: employee.uid,
      employeeName: employee.fullName.slice(0, 120),
      positionTitle: employee.positionTitle.slice(0, 120),
      type: input.type,
      startDate: input.startDate,
      endDate: input.endDate,
      totalDays,
      reason: input.reason.trim().slice(0, 500),
      status: 'menunggu',
      reviewNote: '',
      reviewedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelLeaveRequest(leaveId: string): Promise<void> {
  const path = `leaveRequests/${leaveId}`;
  try {
    await deleteDoc(doc(db, 'leaveRequests', leaveId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reviewLeaveRequest(
  leaveId: string,
  status: Exclude<LeaveStatus, 'menunggu'>,
  reviewNote: string,
  reviewedBy: string
): Promise<void> {
  const path = `leaveRequests/${leaveId}`;
  try {
    await updateDoc(doc(db, 'leaveRequests', leaveId), {
      status,
      reviewNote: reviewNote.trim().slice(0, 300),
      reviewedBy: reviewedBy.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Payroll Runs ---

export async function savePayrollRun(input: {
  periodLabel: string;
  startDate: string;
  endDate: string;
  items: PayrollItem[];
  status: 'draft' | 'final';
  createdBy: string;
}): Promise<string> {
  const id = makeSafeId('pay');
  const path = `payrollRuns/${id}`;
  const totalEmployees = input.items.length;
  const totalPresentDays = input.items.reduce((sum, i) => sum + i.presentDays, 0);
  const totalPayout = input.items.reduce((sum, i) => sum + i.totalSalary, 0);

  try {
    await setDoc(doc(db, 'payrollRuns', id), {
      id,
      periodLabel: input.periodLabel.trim().slice(0, 80),
      startDate: input.startDate,
      endDate: input.endDate,
      totalEmployees,
      totalPresentDays,
      totalPayout,
      status: input.status,
      items: input.items.slice(0, 200),
      createdBy: input.createdBy.trim().slice(0, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function finalizePayrollRun(runId: string): Promise<void> {
  const path = `payrollRuns/${runId}`;
  try {
    await updateDoc(doc(db, 'payrollRuns', runId), {
      status: 'final',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePayrollRun(runId: string): Promise<void> {
  const path = `payrollRuns/${runId}`;
  try {
    await deleteDoc(doc(db, 'payrollRuns', runId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Google Employee Claim & Cloud Starter Seeding ---

export async function resolveOrClaimEmployeeByEmail(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean
): Promise<Employee | null> {
  const directPath = `employees/${uid}`;
  try {
    const directSnap = await getDoc(doc(db, 'employees', uid));
    if (directSnap.exists()) {
      return directSnap.data() as Employee;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, directPath);
  }

  const normalizedEmail = (email ?? '').trim().toLowerCase();
  if (!normalizedEmail || !emailVerified) {
    return null;
  }

  const listPath = 'employees';
  try {
    const q = query(
      collection(db, listPath),
      where('email', '==', normalizedEmail),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return null;
    }

    const sourceDoc = snap.docs[0];
    const sourceEmp = sourceDoc.data() as Employee;
    if (sourceEmp.status !== 'aktif') {
      return null;
    }

    if (sourceEmp.uid === uid) {
      return sourceEmp;
    }

    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    batch.set(doc(db, 'employees', uid), {
      uid,
      nik: sourceEmp.nik,
      fullName: sourceEmp.fullName,
      email: sourceEmp.email.trim().toLowerCase(),
      phone: sourceEmp.phone,
      positionId: sourceEmp.positionId,
      positionTitle: sourceEmp.positionTitle,
      department: sourceEmp.department,
      dailyRate: sourceEmp.dailyRate,
      joinDate: sourceEmp.joinDate,
      status: sourceEmp.status,
      essEnabled: true,
      essProvisionedAt: sourceEmp.essProvisionedAt || nowIso,
      annualLeaveQuota: sourceEmp.annualLeaveQuota,
      claimedFromId: sourceEmp.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'employees', sourceEmp.uid));
    await batch.commit();

    return {
      ...sourceEmp,
      uid,
      essEnabled: true,
      essProvisionedAt: sourceEmp.essProvisionedAt || nowIso,
      claimedFromId: sourceEmp.uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, listPath);
  }
}

export async function createSelfTestEmployeeProfile(
  uid: string,
  email: string,
  fullName: string
): Promise<Employee> {
  const normalizedEmail = email.trim().toLowerCase().slice(0, 160);
  const posRef = doc(db, 'positions', 'seed_pos_ops');
  const posListSnap = await getDocs(query(collection(db, 'positions'), limit(1)));

  let positionId = 'seed_pos_ops';
  let positionTitle = 'Staff Operasional';
  let department = 'Operasional';
  let dailyRate = 250000;

  if (!posListSnap.empty) {
    const firstPos = posListSnap.docs[0].data() as Position;
    positionId = firstPos.id;
    positionTitle = firstPos.title;
    department = firstPos.department;
    dailyRate = firstPos.defaultDailyRate;
  } else {
    try {
      await setDoc(posRef, {
        id: 'seed_pos_ops',
        title: positionTitle,
        department,
        defaultDailyRate: dailyRate,
        description: 'Pengelolaan operasional harian dan distribusi lapangan',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'positions/seed_pos_ops');
    }
  }

  const today = getTodayDateKey();
  const nowIso = new Date().toISOString();
  const empPayload: Employee = {
    uid,
    nik: `KP-UJI-${String(Date.now()).slice(-3)}`,
    fullName: (fullName || 'Pengguna Uji HR').trim().slice(0, 120),
    email: normalizedEmail,
    phone: '0812-0000-0001',
    positionId,
    positionTitle,
    department,
    dailyRate,
    joinDate: today,
    status: 'aktif',
    essEnabled: true,
    essProvisionedAt: nowIso,
    annualLeaveQuota: 12,
    claimedFromId: '',
  };

  const path = `employees/${uid}`;
  try {
    await setDoc(doc(db, 'employees', uid), {
      ...empPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return empPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedCloudStarterData(
  adminName: string,
  options?: { onlyIfEmpty?: boolean }
): Promise<{ seeded: boolean; employeeCount: number }> {
  if (options?.onlyIfEmpty) {
    try {
      const [posCheck, empCheck] = await Promise.all([
        getDocs(query(collection(db, 'positions'), limit(1))),
        getDocs(query(collection(db, 'employees'), limit(1))),
      ]);
      if (!posCheck.empty || !empCheck.empty) {
        return { seeded: false, employeeCount: 0 };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'positions');
    }
  }

  const today = getTodayDateKey();
  const d1 = shiftDateKey(today, -1);
  const d2 = shiftDateKey(today, -2);
  const d3 = shiftDateKey(today, -3);
  const d4 = shiftDateKey(today, -4);

  const seedPositions = [
    {
      id: 'seed_pos_ops',
      title: 'Staff Operasional',
      department: 'Operasional',
      defaultDailyRate: 220000,
      description: 'Pengelolaan operasional harian dan distribusi lapangan',
    },
    {
      id: 'seed_pos_fin',
      title: 'Analis Keuangan',
      department: 'Keuangan',
      defaultDailyRate: 300000,
      description: 'Rekonsiliasi transaksi, laporan arus kas, dan payroll',
    },
    {
      id: 'seed_pos_eng',
      title: 'Product Engineer',
      department: 'Teknologi',
      defaultDailyRate: 400000,
      description: 'Pengembangan sistem aplikasi internal dan PWA',
    },
    {
      id: 'seed_pos_cs',
      title: 'Customer Success',
      department: 'Layanan Mitra',
      defaultDailyRate: 200000,
      description: 'Pendampingan mitra dan penanganan tiket layanan',
    },
  ];

  // Phase 1 Batch: Positions & Default Schedule (must commit before Employees due to exists() rule)
  try {
    const masterBatch = writeBatch(db);
    masterBatch.set(doc(db, 'workSchedules', 'default'), {
      id: 'default',
      workDays: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'],
      startTime: '08:00',
      endTime: '17:00',
      lateToleranceMinutes: 15,
      updatedAt: serverTimestamp(),
    });
    for (const pos of seedPositions) {
      const existingSnap = await getDoc(doc(db, 'positions', pos.id));
      if (!existingSnap.exists()) {
        masterBatch.set(doc(db, 'positions', pos.id), {
          ...pos,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await masterBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'positions');
  }

  const seedEmployees = [
    {
      uid: 'seed_emp_budi',
      nik: 'KP-2026-001',
      fullName: 'Budi Santoso',
      email: 'budi.santoso@karyapay.id',
      phone: '0812-3456-7801',
      positionId: 'seed_pos_ops',
      positionTitle: 'Staff Operasional',
      department: 'Operasional',
      dailyRate: 220000,
      joinDate: '2025-03-10',
      status: 'aktif',
      essEnabled: false,
      essProvisionedAt: '',
      annualLeaveQuota: 12,
      claimedFromId: '',
    },
    {
      uid: 'seed_emp_siti',
      nik: 'KP-2026-002',
      fullName: 'Siti Rahmawati',
      email: 'siti.rahma@karyapay.id',
      phone: '0813-9821-4402',
      positionId: 'seed_pos_fin',
      positionTitle: 'Analis Keuangan',
      department: 'Keuangan',
      dailyRate: 300000,
      joinDate: '2024-11-04',
      status: 'aktif',
      essEnabled: false,
      essProvisionedAt: '',
      annualLeaveQuota: 12,
      claimedFromId: '',
    },
    {
      uid: 'seed_emp_andi',
      nik: 'KP-2026-003',
      fullName: 'Andi Pratama',
      email: 'andi.pratama@karyapay.id',
      phone: '0815-7740-1103',
      positionId: 'seed_pos_eng',
      positionTitle: 'Product Engineer',
      department: 'Teknologi',
      dailyRate: 400000,
      joinDate: '2025-01-15',
      status: 'aktif',
      essEnabled: false,
      essProvisionedAt: '',
      annualLeaveQuota: 14,
      claimedFromId: '',
    },
    {
      uid: 'seed_emp_dewi',
      nik: 'KP-2026-004',
      fullName: 'Dewi Lestari',
      email: 'dewi.lestari@karyapay.id',
      phone: '0817-6620-8804',
      positionId: 'seed_pos_cs',
      positionTitle: 'Customer Success',
      department: 'Layanan Mitra',
      dailyRate: 200000,
      joinDate: '2025-07-01',
      status: 'aktif',
      essEnabled: false,
      essProvisionedAt: '',
      annualLeaveQuota: 12,
      claimedFromId: '',
    },
  ];

  const seedAttendance = [
    {
      id: `seed_emp_siti_${today}`,
      employeeUid: 'seed_emp_siti',
      employeeName: 'Siti Rahmawati',
      positionTitle: 'Analis Keuangan',
      dateKey: today,
      clockInAt: `${today}T07:54:00`,
      clockInSelfie: makeSeedSelfieSvg('SR', '#059669', 'CLOCK-IN', today, '07:54'),
      clockOutAt: '',
      clockOutSelfie: '',
      status: 'hadir',
      dailyRateSnapshot: 300000,
    },
    {
      id: `seed_emp_andi_${today}`,
      employeeUid: 'seed_emp_andi',
      employeeName: 'Andi Pratama',
      positionTitle: 'Product Engineer',
      dateKey: today,
      clockInAt: `${today}T08:22:00`,
      clockInSelfie: makeSeedSelfieSvg('AP', '#0D9488', 'CLOCK-IN', today, '08:22'),
      clockOutAt: '',
      clockOutSelfie: '',
      status: 'terlambat',
      dailyRateSnapshot: 400000,
    },
    {
      id: `seed_emp_budi_${d1}`,
      employeeUid: 'seed_emp_budi',
      employeeName: 'Budi Santoso',
      positionTitle: 'Staff Operasional',
      dateKey: d1,
      clockInAt: `${d1}T07:55:00`,
      clockInSelfie: makeSeedSelfieSvg('BS', '#059669', 'CLOCK-IN', d1, '07:55'),
      clockOutAt: `${d1}T17:06:00`,
      clockOutSelfie: makeSeedSelfieSvg('BS', '#1E293B', 'CLOCK-OUT', d1, '17:06'),
      status: 'hadir',
      dailyRateSnapshot: 220000,
    },
    {
      id: `seed_emp_budi_${d2}`,
      employeeUid: 'seed_emp_budi',
      employeeName: 'Budi Santoso',
      positionTitle: 'Staff Operasional',
      dateKey: d2,
      clockInAt: `${d2}T08:21:00`,
      clockInSelfie: makeSeedSelfieSvg('BS', '#059669', 'CLOCK-IN', d2, '08:21'),
      clockOutAt: `${d2}T17:04:00`,
      clockOutSelfie: makeSeedSelfieSvg('BS', '#1E293B', 'CLOCK-OUT', d2, '17:04'),
      status: 'terlambat',
      dailyRateSnapshot: 220000,
    },
    {
      id: `seed_emp_siti_${d1}`,
      employeeUid: 'seed_emp_siti',
      employeeName: 'Siti Rahmawati',
      positionTitle: 'Analis Keuangan',
      dateKey: d1,
      clockInAt: `${d1}T07:50:00`,
      clockInSelfie: makeSeedSelfieSvg('SR', '#059669', 'CLOCK-IN', d1, '07:50'),
      clockOutAt: `${d1}T17:02:00`,
      clockOutSelfie: makeSeedSelfieSvg('SR', '#1E293B', 'CLOCK-OUT', d1, '17:02'),
      status: 'hadir',
      dailyRateSnapshot: 300000,
    },
    {
      id: `seed_emp_dewi_${d3}`,
      employeeUid: 'seed_emp_dewi',
      employeeName: 'Dewi Lestari',
      positionTitle: 'Customer Success',
      dateKey: d3,
      clockInAt: `${d3}T07:58:00`,
      clockInSelfie: makeSeedSelfieSvg('DL', '#047857', 'CLOCK-IN', d3, '07:58'),
      clockOutAt: `${d3}T17:01:00`,
      clockOutSelfie: makeSeedSelfieSvg('DL', '#1E293B', 'CLOCK-OUT', d3, '17:01'),
      status: 'hadir',
      dailyRateSnapshot: 200000,
    },
  ];

  const seedLeaves = [
    {
      id: 'seed_leave_1',
      employeeUid: 'seed_emp_budi',
      employeeName: 'Budi Santoso',
      positionTitle: 'Staff Operasional',
      type: 'cuti_tahunan',
      startDate: shiftDateKey(today, 3),
      endDate: shiftDateKey(today, 4),
      totalDays: 2,
      reason: 'Acara keluarga di luar kota dan perpanjangan dokumen kendaraan.',
      status: 'menunggu',
      reviewNote: '',
      reviewedBy: '',
    },
    {
      id: 'seed_leave_2',
      employeeUid: 'seed_emp_dewi',
      employeeName: 'Dewi Lestari',
      positionTitle: 'Customer Success',
      type: 'sakit',
      startDate: d4,
      endDate: d4,
      totalDays: 1,
      reason: 'Demam tinggi dan istirahat sesuai surat dokter klinik.',
      status: 'disetujui',
      reviewNote: 'Disetujui, lekas pulih dan kirimkan foto resep bila diperlukan.',
      reviewedBy: (adminName || 'HR Admin').slice(0, 120),
    },
  ];

  // Phase 2 Batch: Employees, Attendance, Leave Requests
  try {
    const dataBatch = writeBatch(db);
    for (const emp of seedEmployees) {
      const existingEmp = await getDoc(doc(db, 'employees', emp.uid));
      if (!existingEmp.exists()) {
        dataBatch.set(doc(db, 'employees', emp.uid), {
          ...emp,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const att of seedAttendance) {
      const existingAtt = await getDoc(doc(db, 'attendance', att.id));
      if (!existingAtt.exists()) {
        dataBatch.set(doc(db, 'attendance', att.id), {
          ...att,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const lv of seedLeaves) {
      const existingLv = await getDoc(doc(db, 'leaveRequests', lv.id));
      if (!existingLv.exists()) {
        dataBatch.set(doc(db, 'leaveRequests', lv.id), {
          ...lv,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await dataBatch.commit();
    return { seeded: true, employeeCount: seedEmployees.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'employees');
  }
}
