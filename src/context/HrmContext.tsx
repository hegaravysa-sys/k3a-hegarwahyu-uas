import React, { createContext, useContext } from 'react';
import {
  activatePendingEmployeeESS,
  cancelLeaveRequest,
  clockInWithSelfie,
  clockOutWithSelfie,
  createEmployeeWithESS,
  createPosition,
  deleteEmployeeRecord,
  deletePayrollRun,
  deletePosition,
  finalizePayrollRun,
  reviewLeaveRequest,
  savePayrollRun,
  saveWorkSchedule,
  seedCloudStarterData,
  submitLeaveRequest,
  triggerEmployeePasswordReset,
  updateEmployee,
  updatePosition,
  type EmployeeFormInput,
} from '../services/hrmService';
import {
  demoCancelLeave,
  demoClockIn,
  demoClockOut,
  demoCreateEmployee,
  demoCreatePosition,
  demoDeleteEmployee,
  demoDeletePayrollRun,
  demoDeletePosition,
  demoFinalizePayrollRun,
  demoReviewLeave,
  demoSavePayrollRun,
  demoSaveWorkSchedule,
  demoSubmitLeave,
  demoUpdateEmployee,
  demoUpdatePosition,
  resetDemoDatabase,
} from '../services/demoStore';
import type {
  Employee,
  LeaveStatus,
  LeaveType,
  PayrollItem,
  WorkSchedule,
} from '../types/hrm';

export type AppDataMode = 'firebase' | 'demo';

export interface HrmActions {
  createPosition: (input: {
    title: string;
    department: string;
    defaultDailyRate: number;
    description: string;
  }) => Promise<string>;
  updatePosition: (
    id: string,
    input: {
      title: string;
      department: string;
      defaultDailyRate: number;
      description: string;
    }
  ) => Promise<void>;
  deletePosition: (id: string) => Promise<void>;
  createEmployeeWithESS: (
    input: EmployeeFormInput,
    skipAuthIfDisabled?: boolean
  ) => Promise<{ uid: string; essProvisioned: boolean }>;
  activatePendingEmployeeESS: (
    existingEmp: Employee,
    newEmail: string,
    password: string
  ) => Promise<string>;
  updateEmployee: (uid: string, input: EmployeeFormInput) => Promise<void>;
  deleteEmployeeRecord: (uid: string) => Promise<void>;
  triggerEmployeePasswordReset: (email: string) => Promise<void>;
  saveWorkSchedule: (input: {
    workDays: string[];
    startTime: string;
    endTime: string;
    lateToleranceMinutes: number;
  }) => Promise<void>;
  clockInWithSelfie: (
    employee: Employee,
    selfieDataUrl: string,
    schedule: WorkSchedule | null
  ) => Promise<void>;
  clockOutWithSelfie: (recordId: string, selfieDataUrl: string) => Promise<void>;
  submitLeaveRequest: (
    employee: Employee,
    input: { type: LeaveType; startDate: string; endDate: string; reason: string }
  ) => Promise<string>;
  cancelLeaveRequest: (leaveId: string) => Promise<void>;
  reviewLeaveRequest: (
    leaveId: string,
    status: Exclude<LeaveStatus, 'menunggu'>,
    reviewNote: string,
    reviewedBy: string
  ) => Promise<void>;
  savePayrollRun: (input: {
    periodLabel: string;
    startDate: string;
    endDate: string;
    items: PayrollItem[];
    status: 'draft' | 'final';
    createdBy: string;
  }) => Promise<string>;
  finalizePayrollRun: (runId: string) => Promise<void>;
  deletePayrollRun: (runId: string) => Promise<void>;
  seedCloudStarterData: (
    adminName: string,
    options?: { onlyIfEmpty?: boolean }
  ) => Promise<{ seeded: boolean; employeeCount: number }>;
}

interface HrmContextValue {
  dataMode: AppDataMode;
  actions: HrmActions;
  resetDemo: () => void;
}

const HrmContext = createContext<HrmContextValue | null>(null);

export const HrmProvider: React.FC<{
  dataMode: AppDataMode;
  children: React.ReactNode;
}> = ({ dataMode, children }) => {
  const actions: HrmActions =
    dataMode === 'demo'
      ? {
          createPosition: async (input) => demoCreatePosition(input),
          updatePosition: async (id, input) => demoUpdatePosition(id, input),
          deletePosition: async (id) => demoDeletePosition(id),
          createEmployeeWithESS: async (input) => ({
            uid: demoCreateEmployee(input),
            essProvisioned: true,
          }),
          activatePendingEmployeeESS: async (emp) => emp.uid,
          updateEmployee: async (uid, input) => demoUpdateEmployee(uid, input),
          deleteEmployeeRecord: async (uid) => demoDeleteEmployee(uid),
          triggerEmployeePasswordReset: async () => undefined,
          saveWorkSchedule: async (input) => demoSaveWorkSchedule(input),
          clockInWithSelfie: async (emp, selfie, sched) => demoClockIn(emp, selfie, sched),
          clockOutWithSelfie: async (recordId, selfie) => demoClockOut(recordId, selfie),
          submitLeaveRequest: async (emp, input) => demoSubmitLeave(emp, input),
          cancelLeaveRequest: async (id) => demoCancelLeave(id),
          reviewLeaveRequest: async (id, st, note, by) => demoReviewLeave(id, st, note, by),
          savePayrollRun: async (input) => demoSavePayrollRun(input),
          finalizePayrollRun: async (id) => demoFinalizePayrollRun(id),
          deletePayrollRun: async (id) => demoDeletePayrollRun(id),
          seedCloudStarterData: async () => {
            resetDemoDatabase();
            return { seeded: true, employeeCount: 4 };
          },
        }
      : {
          createPosition,
          updatePosition,
          deletePosition,
          createEmployeeWithESS,
          activatePendingEmployeeESS,
          updateEmployee,
          deleteEmployeeRecord,
          triggerEmployeePasswordReset,
          saveWorkSchedule,
          clockInWithSelfie,
          clockOutWithSelfie,
          submitLeaveRequest,
          cancelLeaveRequest,
          reviewLeaveRequest,
          savePayrollRun,
          finalizePayrollRun,
          deletePayrollRun,
          seedCloudStarterData,
        };

  return (
    <HrmContext.Provider
      value={{
        dataMode,
        actions,
        resetDemo: resetDemoDatabase,
      }}
    >
      {children}
    </HrmContext.Provider>
  );
};

export function useHrm(): HrmContextValue {
  const ctx = useContext(HrmContext);
  if (!ctx) {
    throw new Error('useHrm must be used inside HrmProvider');
  }
  return ctx;
}
