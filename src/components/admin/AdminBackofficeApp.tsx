import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarCheck2,
  Clock,
  Cloud,
  Database,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import { subscribeDemoState } from '../../services/demoStore';
import {
  ensureAdminProfile,
  ensureDefaultWorkSchedule,
  subscribeAllAttendance,
  subscribeAllLeaves,
  subscribeEmployees,
  subscribePayrollRuns,
  subscribePositions,
  subscribeWorkSchedule,
} from '../../services/hrmService';
import type {
  AdminTab,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  PayrollRun,
  Position,
  WorkSchedule,
} from '../../types/hrm';
import { formatDateDDMMMYYYY, getIndonesianDayName, getTodayDateKey } from '../../utils/dateFormat';
import { AdminAttendanceLeaveTab } from './AdminAttendanceLeaveTab';
import { AdminEmployeesTab } from './AdminEmployeesTab';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminPayrollTab } from './AdminPayrollTab';
import { AdminScheduleTab } from './AdminScheduleTab';

interface AdminBackofficeAppProps {
  adminUid: string;
  adminEmail: string;
  adminName: string;
  onSwitchToEmployeePortal: () => void;
  onSignOut: () => void;
}

const SIDEBAR_ITEMS: {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'karyawan', label: 'Karyawan & Jabatan', icon: Users },
  { id: 'jadwal', label: 'Hari & Jam Kerja', icon: Clock },
  { id: 'kehadiran', label: 'Kehadiran & Cuti', icon: CalendarCheck2 },
  { id: 'payroll', label: 'Payroll Harian', icon: Wallet },
];

export const AdminBackofficeApp: React.FC<AdminBackofficeAppProps> = ({
  adminUid,
  adminEmail,
  adminName,
  onSwitchToEmployeePortal,
  onSignOut,
}) => {
  const { dataMode, actions, resetDemo } = useHrm();
  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [positions, setPositions] = useState<Position[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedule, setSchedule] = useState<WorkSchedule | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);

  const [seedingCloud, setSeedingCloud] = useState(false);
  const [cloudBanner, setCloudBanner] = useState<string | null>(null);
  const autoSeededRef = useRef(false);

  useEffect(() => {
    if (dataMode === 'demo') {
      return subscribeDemoState((state) => {
        setPositions(state.positions);
        setEmployees(state.employees);
        setSchedule(state.workSchedule);
        setAttendance(state.attendance);
        setLeaves(state.leaves);
        setPayrollRuns(state.payrollRuns);
      });
    }

    const initAndSeedCloud = async () => {
      await ensureAdminProfile(adminUid, adminEmail, adminName);
      await ensureDefaultWorkSchedule();
      if (!autoSeededRef.current) {
        autoSeededRef.current = true;
        const result = await actions.seedCloudStarterData(adminName, { onlyIfEmpty: true });
        if (result.seeded) {
          setCloudBanner(
            `Database Cloud berhasil diisi otomatis dengan ${result.employeeCount} karyawan contoh, 4 jabatan, dan jadwal kerja.`
          );
        }
      }
    };

    void initAndSeedCloud();

    const unsubPos = subscribePositions(setPositions);
    const unsubEmp = subscribeEmployees(setEmployees);
    const unsubSched = subscribeWorkSchedule(setSchedule);
    const unsubAtt = subscribeAllAttendance(setAttendance);
    const unsubLeave = subscribeAllLeaves(setLeaves);
    const unsubPay = subscribePayrollRuns(setPayrollRuns);

    return () => {
      unsubPos();
      unsubEmp();
      unsubSched();
      unsubAtt();
      unsubLeave();
      unsubPay();
    };
  }, [dataMode, adminUid, adminEmail, adminName, actions]);

  const handleManualCloudSeed = async () => {
    setSeedingCloud(true);
    setCloudBanner(null);
    try {
      const result = await actions.seedCloudStarterData(adminName, { onlyIfEmpty: false });
      if (result.seeded) {
        setCloudBanner(
          'Data contoh Cloud Firestore (jabatan, karyawan, jadwal, presensi, dan cuti) siap digunakan & tersinkronisasi real-time.'
        );
      }
    } finally {
      setSeedingCloud(false);
    }
  };

  const todayKey = getTodayDateKey();
  const activeItem = SIDEBAR_ITEMS.find((i) => i.id === activeTab) ?? SIDEBAR_ITEMS[0];

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white border-r border-slate-200 p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-display font-bold text-base flex items-center justify-center">
              K
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 leading-none">
                KaryaPay
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {dataMode === 'demo' ? 'Sandbox Lokal' : 'Cloud Real-Time'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setDrawerOpen(false);
                }}
                className={`w-full min-h-[42px] flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-3 px-2 pb-1">
          <img
            src="/src/assets/images/avatar_hr_admin_1795757103477.jpg"
            alt={adminName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{adminName}</div>
            <div className="text-[11px] text-slate-500 truncate">{adminEmail}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSwitchToEmployeePortal}
          className="w-full min-h-[38px] flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
          <span>Switch ke Mobile Potret</span>
        </button>

        {dataMode === 'firebase' ? (
          <button
            type="button"
            disabled={seedingCloud}
            onClick={() => void handleManualCloudSeed()}
            className="w-full min-h-[38px] flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/70 disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{seedingCloud ? 'Mengisi Cloud...' : 'Isi Data Contoh Cloud'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={resetDemo}
            className="w-full min-h-[38px] flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Sandbox Lokal</span>
          </button>
        )}

        <button
          type="button"
          onClick={onSignOut}
          className="w-full min-h-[38px] flex items-center gap-2 rounded-xl px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{dataMode === 'demo' ? 'Keluar Sandbox Lokal' : 'Keluar Backoffice'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex">
      {/* Desktop Landscape Fixed Sidebar (Always visible on md+ landscape laptop screens) */}
      <aside className="hidden md:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-64 h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Landscape Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm font-display font-bold text-slate-900 truncate">
              <Laptop className="hidden sm:inline w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Backoffice Lanskap / {activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold ${
                dataMode === 'firebase' ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{dataMode === 'firebase' ? 'Cloud Real-Time' : 'Sandbox Lokal'}</span>
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
              {getIndonesianDayName(todayKey)}, {formatDateDDMMMYYYY(todayKey)}
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8 space-y-5">
          {cloudBanner && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900">
              <span>{cloudBanner}</span>
              <button
                type="button"
                onClick={() => setCloudBanner(null)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 shrink-0"
              >
                Tutup
              </button>
            </div>
          )}
          {activeTab === 'ringkasan' && (
            <AdminOverviewTab
              employees={employees}
              attendance={attendance}
              leaves={leaves}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'karyawan' && (
            <AdminEmployeesTab employees={employees} positions={positions} />
          )}
          {activeTab === 'jadwal' && <AdminScheduleTab schedule={schedule} />}
          {activeTab === 'kehadiran' && (
            <AdminAttendanceLeaveTab
              attendance={attendance}
              leaves={leaves}
              adminName={adminName}
            />
          )}
          {activeTab === 'payroll' && (
            <AdminPayrollTab
              employees={employees}
              attendance={attendance}
              payrollRuns={payrollRuns}
              adminName={adminName}
            />
          )}
        </main>
      </div>
    </div>
  );
};
