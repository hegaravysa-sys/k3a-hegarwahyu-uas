import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AdminBackofficeApp } from './components/admin/AdminBackofficeApp';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobilePWAApp } from './components/mobile/MobilePWAApp';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PortalAuthView } from './components/PortalAuthView';
import { HrmProvider } from './context/HrmContext';
import { auth, BOOTSTRAP_ADMIN_EMAIL, db } from './lib/firebase';
import { getDemoState, subscribeDemoState } from './services/demoStore';
import {
  createSelfTestEmployeeProfile,
  resolveOrClaimEmployeeByEmail,
  subscribeSingleEmployee,
} from './services/hrmService';
import type { AppPortalMode, Employee } from './types/hrm';

interface DemoSession {
  role: 'employee' | 'admin';
  employeeUid: string;
}

function AppShell() {
  const [portalMode, setPortalMode] = useState<AppPortalMode>('employee');
  const [demoSession, setDemoSession] = useState<DemoSession | null>(null);
  const [demoEmployees, setDemoEmployees] = useState<Employee[]>(() => getDemoState().employees);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [roleChecked, setRoleChecked] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [employeeProfile, setEmployeeProfile] = useState<Employee | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [creatingSelfProfile, setCreatingSelfProfile] = useState(false);

  useEffect(() => {
    return subscribeDemoState((state) => {
      setDemoEmployees(state.employees);
    });
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setIsAdminUser(false);
        setEmployeeProfile(null);
        setRoleChecked(true);
      } else {
        setRoleChecked(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    let unsubEmp: (() => void) | null = null;

    const resolveAccess = async () => {
      try {
        const isBootstrapped =
          user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
          user.emailVerified;

        let adminExists = isBootstrapped;
        if (!adminExists) {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          adminExists = adminSnap.exists();
        }

        if (cancelled) return;
        setIsAdminUser(adminExists);

        await resolveOrClaimEmployeeByEmail(
          user.uid,
          user.email,
          user.emailVerified
        );

        if (cancelled) return;

        unsubEmp = subscribeSingleEmployee(user.uid, (emp) => {
          if (cancelled) return;
          setEmployeeProfile(emp);
          setRoleChecked(true);
        });
      } catch {
        if (!cancelled) {
          setIsAdminUser(false);
          setEmployeeProfile(null);
          setRoleChecked(true);
        }
      }
    };

    void resolveAccess();

    return () => {
      cancelled = true;
      if (unsubEmp) unsubEmp();
    };
  }, [authReady, user]);

  const handleSignOut = async () => {
    setAuthNotice(null);
    if (demoSession) {
      setDemoSession(null);
      return;
    }
    await signOut(auth);
  };

  const handleSwitchPortal = async (target: AppPortalMode) => {
    setAuthNotice(null);
    if (demoSession) {
      setPortalMode(target);
      setDemoSession((prev) =>
        prev
          ? {
              role: target,
              employeeUid: prev.employeeUid || demoEmployees[0]?.uid || 'demo_emp_budi',
            }
          : null
      );
      return;
    }

    if (user) {
      if (target === 'admin' && isAdminUser) {
        setPortalMode('admin');
        return;
      }
      if (target === 'employee' && (employeeProfile || isAdminUser)) {
        setPortalMode('employee');
        return;
      }
      await signOut(auth);
    }

    setPortalMode(target);
  };

  const handleCreateAdminSelfEmployee = async () => {
    if (!user || !user.email || !isAdminUser) return;
    setCreatingSelfProfile(true);
    try {
      const created = await createSelfTestEmployeeProfile(
        user.uid,
        user.email,
        user.displayName ?? 'Admin HR'
      );
      setEmployeeProfile(created);
    } finally {
      setCreatingSelfProfile(false);
    }
  };

  // --- Optional Local Demo Sandbox ---
  if (demoSession) {
    const activeDemoEmployee =
      demoEmployees.find((e) => e.uid === demoSession.employeeUid) ?? demoEmployees[0];

    return (
      <HrmProvider dataMode="demo">
        {demoSession.role === 'admin' ? (
          <AdminBackofficeApp
            adminUid="demo_admin"
            adminEmail="hr.demo@karyapay.id"
            adminName="Sari Wijaya (Sandbox Lokal)"
            onSwitchToEmployeePortal={() => void handleSwitchPortal('employee')}
            onSignOut={() => void handleSignOut()}
          />
        ) : activeDemoEmployee ? (
          <MobilePWAApp
            employee={activeDemoEmployee}
            demoEmployees={demoEmployees}
            onSelectDemoEmployee={(uid) =>
              setDemoSession({ role: 'employee', employeeUid: uid })
            }
            onSwitchToAdminPortal={() => void handleSwitchPortal('admin')}
            onSignOut={() => void handleSignOut()}
          />
        ) : null}
      </HrmProvider>
    );
  }

  if (!authReady || (user && !roleChecked)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-display font-bold text-lg flex items-center justify-center mb-3">
          K
        </div>
        <p className="text-sm font-medium text-slate-600">
          Menghubungkan Cloud Firestore Real-Time...
        </p>
      </div>
    );
  }

  // --- Authenticated Firebase Cloud Mode (Online & Real-Time) ---
  if (user && portalMode === 'admin') {
    if (!isAdminUser) {
      return (
        <PortalAuthView
          portalMode="admin"
          onChangePortalMode={(m) => void handleSwitchPortal(m)}
          onEnterDemoEmployee={(uid) => {
            setPortalMode('employee');
            setDemoSession({ role: 'employee', employeeUid: uid });
          }}
          onEnterDemoAdmin={() => {
            setPortalMode('admin');
            setDemoSession({
              role: 'admin',
              employeeUid: demoEmployees[0]?.uid ?? 'demo_emp_budi',
            });
          }}
          authNotice={
            authNotice ??
            `Akun ${user.email ?? ''} tidak terdaftar sebagai Administrator Backoffice. Masuk dengan ${BOOTSTRAP_ADMIN_EMAIL} atau beralih ke Mobile Karyawan.`
          }
        />
      );
    }

    return (
      <HrmProvider dataMode="firebase">
        <AdminBackofficeApp
          adminUid={user.uid}
          adminEmail={user.email ?? BOOTSTRAP_ADMIN_EMAIL}
          adminName={user.displayName ?? 'HR Administrator'}
          onSwitchToEmployeePortal={() => void handleSwitchPortal('employee')}
          onSignOut={() => void handleSignOut()}
        />
      </HrmProvider>
    );
  }

  if (user && portalMode === 'employee') {
    if (!employeeProfile) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 space-y-4 text-center shadow-sm">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Profil Karyawan Belum Terhubung
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Email <strong>{user.email}</strong> belum terdaftar pada daftar karyawan aktif di Backoffice Management.
            </p>
            {isAdminUser && (
              <button
                type="button"
                disabled={creatingSelfProfile}
                onClick={() => void handleCreateAdminSelfEmployee()}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {creatingSelfProfile
                  ? 'Membuat Profil Uji...'
                  : 'Daftarkan Akun Ini sebagai Karyawan Uji Cloud'}
              </button>
            )}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleSwitchPortal('admin')}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Buka Backoffice Admin
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Keluar &amp; Ganti Akun
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <HrmProvider dataMode="firebase">
        <MobilePWAApp
          employee={employeeProfile}
          onSwitchToAdminPortal={() => void handleSwitchPortal('admin')}
          onSignOut={() => void handleSignOut()}
        />
      </HrmProvider>
    );
  }

  return (
    <PortalAuthView
      portalMode={portalMode}
      onChangePortalMode={(m) => {
        setAuthNotice(null);
        setPortalMode(m);
      }}
      onEnterDemoEmployee={(uid) => {
        setAuthNotice(null);
        setPortalMode('employee');
        setDemoSession({ role: 'employee', employeeUid: uid });
      }}
      onEnterDemoAdmin={() => {
        setAuthNotice(null);
        setPortalMode('admin');
        setDemoSession({
          role: 'admin',
          employeeUid: demoEmployees[0]?.uid ?? 'demo_emp_budi',
        });
      }}
      authNotice={authNotice}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OfflineIndicator />
      <AppShell />
    </ErrorBoundary>
  );
}
