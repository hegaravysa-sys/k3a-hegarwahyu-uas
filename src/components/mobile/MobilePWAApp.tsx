import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, CalendarDays, Camera, FileBarChart2, Home, Smartphone, UserCircle2 } from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import { subscribeDemoState } from '../../services/demoStore';
import {
  subscribeEmployeeAttendance,
  subscribeEmployeeLeaves,
  subscribeWorkSchedule,
} from '../../services/hrmService';
import type {
  AttendanceRecord,
  Employee,
  EmployeeTab,
  LeaveRequest,
  WorkSchedule,
} from '../../types/hrm';
import { PWAInstallButton } from '../PWAInstallButton';
import { MobileAttendanceTab } from './MobileAttendanceTab';
import { MobileHomeTab } from './MobileHomeTab';
import { MobileLeaveTab } from './MobileLeaveTab';
import { MobileProfileTab } from './MobileProfileTab';
import { MobileReportTab } from './MobileReportTab';

interface MobilePWAAppProps {
  employee: Employee;
  demoEmployees?: Employee[];
  onSelectDemoEmployee?: (uid: string) => void;
  onSwitchToAdminPortal: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: EmployeeTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'presensi', label: 'Presensi', icon: Camera },
  { id: 'cuti', label: 'Cuti', icon: CalendarDays },
  { id: 'laporan', label: 'Laporan', icon: FileBarChart2 },
  { id: 'profil', label: 'Profil', icon: UserCircle2 },
];

export const MobilePWAApp: React.FC<MobilePWAAppProps> = ({
  employee,
  demoEmployees,
  onSelectDemoEmployee,
  onSwitchToAdminPortal,
  onSignOut,
}) => {
  const { dataMode } = useHrm();
  const [activeTab, setActiveTab] = useState<EmployeeTab>('beranda');
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [schedule, setSchedule] = useState<WorkSchedule | null>(null);

  useEffect(() => {
    if (dataMode === 'demo') {
      return subscribeDemoState((state) => {
        setAttendance(state.attendance.filter((a) => a.employeeUid === employee.uid));
        setLeaves(state.leaves.filter((l) => l.employeeUid === employee.uid));
        setSchedule(state.workSchedule);
      });
    }

    const unsubAtt = subscribeEmployeeAttendance(employee.uid, setAttendance);
    const unsubLeave = subscribeEmployeeLeaves(employee.uid, setLeaves);
    const unsubSched = subscribeWorkSchedule(setSchedule);
    return () => {
      unsubAtt();
      unsubLeave();
      unsubSched();
    };
  }, [dataMode, employee.uid]);

  return (
    <div className="min-h-screen bg-[#E2E8F0]/65 flex flex-col items-center md:py-5 md:px-4">
      {/* Desktop Portrait Preview Bar (visible only on md+ desktop screens outside the phone bezel) */}
      <div className="hidden md:flex w-full max-w-[440px] items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
          <span className="font-semibold text-slate-800">Mode Potret Mobile PWA</span>
          <span className={`font-semibold ${dataMode === 'firebase' ? 'text-emerald-700' : 'text-slate-500'}`}>
            · {dataMode === 'firebase' ? 'Cloud Real-Time' : 'Sandbox Lokal'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {dataMode === 'demo' && demoEmployees && onSelectDemoEmployee && (
            <select
              aria-label="Pilih profil karyawan demo"
              value={employee.uid}
              onChange={(e) => onSelectDemoEmployee(e.target.value)}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800"
            >
              {demoEmployees.map((emp) => (
                <option key={emp.uid} value={emp.uid}>
                  {emp.fullName.split(' ')[0]} ({emp.positionTitle})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onSwitchToAdminPortal}
            className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Backoffice Lanskap</span>
          </button>
        </div>
      </div>

      {/* Centered Portrait Smartphone Frame on md+, Full Screen Native on real Mobile */}
      <div className="w-full min-h-screen md:min-h-0 md:w-[392px] md:h-[812px] md:max-h-[calc(100vh-84px)] bg-[#F8FAFC] md:rounded-[44px] md:border-[10px] md:border-slate-900 md:shadow-2xl flex flex-col overflow-hidden relative">
        {/* Subtle Phone Top Speaker Notch (Desktop Preview Only) */}
        <div className="hidden md:flex items-center justify-center pt-2 pb-1 bg-white shrink-0">
          <div className="w-24 h-4 rounded-full bg-slate-900" />
        </div>

        {/* Mobile App Header Bar */}
        <header className="h-[50px] shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-display font-bold text-sm flex items-center justify-center">
              K
            </div>
            <span className="font-display text-sm font-bold text-slate-900 whitespace-nowrap">
              KaryaPay ESS
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setActiveTab('profil')}
              className="text-xs font-semibold text-slate-700 hover:text-emerald-700 truncate max-w-[100px]"
            >
              {employee.fullName.split(' ')[0]}
            </button>
          </div>
        </header>

        {/* Scrollable Portrait Content Area */}
        <main className="flex-1 overflow-y-auto px-4 py-4">
          {activeTab === 'beranda' && (
            <MobileHomeTab
              employee={employee}
              attendance={attendance}
              leaves={leaves}
              schedule={schedule}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'presensi' && (
            <MobileAttendanceTab
              employee={employee}
              attendance={attendance}
              schedule={schedule}
            />
          )}
          {activeTab === 'cuti' && <MobileLeaveTab employee={employee} leaves={leaves} />}
          {activeTab === 'laporan' && (
            <MobileReportTab employee={employee} attendance={attendance} />
          )}
          {activeTab === 'profil' && (
            <MobileProfileTab
              employee={employee}
              attendance={attendance}
              onSwitchToAdminPortal={onSwitchToAdminPortal}
              onSignOut={onSignOut}
            />
          )}
        </main>

        {/* Pinned Bottom 5-Tab Navigation Bar */}
        <nav
          aria-label="Navigasi Utama Karyawan"
          className="shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-5 items-center h-16">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                    active ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-[21px] h-[21px] ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                  <span className={`text-[10px] tracking-tight leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
