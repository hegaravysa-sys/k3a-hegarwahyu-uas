import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useHrm } from '../../context/HrmContext';
import type { Employee, Position } from '../../types/hrm';
import { formatCurrencyIDR, formatDateDDMMMYYYY, getTodayDateKey } from '../../utils/dateFormat';

interface AdminEmployeesTabProps {
  employees: Employee[];
  positions: Position[];
}

export const AdminEmployeesTab: React.FC<AdminEmployeesTabProps> = ({ employees, positions }) => {
  const { dataMode, actions } = useHrm();
  const [subTab, setSubTab] = useState<'employees' | 'positions'>('employees');
  const [searchQuery, setSearchQuery] = useState('');

  // Position Modal State
  const [posModalOpen, setPosModalOpen] = useState(false);
  const [editingPos, setEditingPos] = useState<Position | null>(null);
  const [posTitle, setPosTitle] = useState('');
  const [posDept, setPosDept] = useState('');
  const [posRate, setPosRate] = useState('250000');
  const [posDesc, setPosDesc] = useState('');

  // Employee Modal State
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [nik, setNik] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [positionId, setPositionId] = useState('');
  const [dailyRate, setDailyRate] = useState('250000');
  const [joinDate, setJoinDate] = useState(getTodayDateKey());
  const [status, setStatus] = useState<'aktif' | 'nonaktif'>('aktif');
  const [annualLeaveQuota, setAnnualLeaveQuota] = useState('12');
  const [essPassword, setEssPassword] = useState('');

  // Activate ESS Modal for pending employee
  const [activateTarget, setActivateTarget] = useState<Employee | null>(null);
  const [activateEmail, setActivateEmail] = useState('');
  const [activatePassword, setActivatePassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.nik.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.positionTitle.toLowerCase().includes(q)
    );
  }, [employees, searchQuery]);

  const openNewPositionModal = () => {
    setEditingPos(null);
    setPosTitle('');
    setPosDept('');
    setPosRate('250000');
    setPosDesc('');
    setPosModalOpen(true);
  };

  const openEditPositionModal = (pos: Position) => {
    setEditingPos(pos);
    setPosTitle(pos.title);
    setPosDept(pos.department);
    setPosRate(String(pos.defaultDailyRate));
    setPosDesc(pos.description);
    setPosModalOpen(true);
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    setBusy(true);
    try {
      const rateNum = Number(posRate) || 0;
      if (editingPos) {
        await actions.updatePosition(editingPos.id, {
          title: posTitle,
          department: posDept,
          defaultDailyRate: rateNum,
          description: posDesc,
        });
        setBanner({ type: 'ok', text: `Jabatan "${posTitle}" berhasil diperbarui.` });
      } else {
        await actions.createPosition({
          title: posTitle,
          department: posDept,
          defaultDailyRate: rateNum,
          description: posDesc,
        });
        setBanner({ type: 'ok', text: `Jabatan "${posTitle}" berhasil ditambahkan.` });
      }
      setPosModalOpen(false);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data jabatan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const openNewEmployeeModal = () => {
    if (positions.length === 0) {
      setBanner({
        type: 'warn',
        text: 'Tambahkan minimal 1 Jabatan terlebih dahulu di tab Master Jabatan sebelum mendaftarkan karyawan.',
      });
      setSubTab('positions');
      return;
    }
    const firstPos = positions[0];
    setEditingEmp(null);
    setNik(`EMP-${String(employees.length + 1).padStart(3, '0')}`);
    setFullName('');
    setEmail('');
    setPhone('');
    setPositionId(firstPos.id);
    setDailyRate(String(firstPos.defaultDailyRate));
    setJoinDate(getTodayDateKey());
    setStatus('aktif');
    setAnnualLeaveQuota('12');
    setEssPassword('');
    setEmpModalOpen(true);
  };

  const openEditEmployeeModal = (emp: Employee) => {
    setEditingEmp(emp);
    setNik(emp.nik);
    setFullName(emp.fullName);
    setEmail(emp.email);
    setPhone(emp.phone);
    setPositionId(emp.positionId);
    setDailyRate(String(emp.dailyRate));
    setJoinDate(emp.joinDate);
    setStatus(emp.status);
    setAnnualLeaveQuota(String(emp.annualLeaveQuota));
    setEssPassword('');
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const chosenPos = positions.find((p) => p.id === positionId) ?? positions[0];
    if (!chosenPos) {
      setBanner({ type: 'err', text: 'Pilih jabatan yang valid.' });
      return;
    }
    if (!editingEmp && essPassword && essPassword.length < 6) {
      setBanner({ type: 'err', text: 'Kata sandi ESS minimal 6 karakter.' });
      return;
    }

    setBusy(true);
    try {
      const payload = {
        nik,
        fullName,
        email,
        phone,
        positionId: chosenPos.id,
        positionTitle: chosenPos.title,
        department: chosenPos.department,
        dailyRate: Number(dailyRate) || 0,
        joinDate,
        status,
        annualLeaveQuota: Number(annualLeaveQuota) || 12,
        essPassword: essPassword || undefined,
      };

      if (editingEmp) {
        await actions.updateEmployee(editingEmp.uid, payload);
        setBanner({ type: 'ok', text: `Data karyawan "${fullName}" berhasil diperbarui.` });
      } else {
        const res = await actions.createEmployeeWithESS(payload, true);
        if (res.essProvisioned) {
          setBanner({
            type: 'ok',
            text: `Karyawan "${fullName}" & akun login ESS (${email}) berhasil dibuat.`,
          });
        } else if (essPassword) {
          setBanner({
            type: 'warn',
            text: `Data karyawan "${fullName}" tersimpan (bisa langsung login dengan Google memakai email ${email}). Untuk login sandi ESS, aktifkan Email/Password di Firebase Console.`,
          });
        } else {
          setBanner({
            type: 'ok',
            text: `Karyawan "${fullName}" tersimpan dan siap masuk ke Mobile PWA menggunakan akun Google (${email}).`,
          });
        }
      }
      setEmpModalOpen(false);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/email-already-in-use') {
        setBanner({
          type: 'err',
          text: `Email "${email}" sudah terdaftar di Firebase Auth. Gunakan email lain untuk karyawan ini.`,
        });
      } else {
        setBanner({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal menyimpan data karyawan.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleActivateESS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activateTarget) return;
    if (activatePassword.length < 6) {
      setBanner({ type: 'err', text: 'Kata sandi minimal 6 karakter.' });
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      await actions.activatePendingEmployeeESS(activateTarget, activateEmail, activatePassword);
      setBanner({
        type: 'ok',
        text: `Akun login ESS untuk "${activateTarget.fullName}" (${activateEmail}) telah diaktifkan.`,
      });
      setActivateTarget(null);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setBanner({
          type: 'warn',
          text: 'Aktifkan dulu metode Email/Password di Firebase Console → Authentication → Sign-in method → Email/Password.',
        });
      } else {
        setBanner({
          type: 'err',
          text: err instanceof Error ? err.message : 'Gagal mengaktifkan akun ESS.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (emp: Employee) => {
    setBanner(null);
    if (dataMode === 'demo') {
      setBanner({
        type: 'ok',
        text: `Simulasi Demo: tautan reset password ESS dikirim ke ${emp.email}.`,
      });
      return;
    }
    try {
      await actions.triggerEmployeePasswordReset(emp.email);
      setBanner({
        type: 'ok',
        text: `Tautan atur ulang kata sandi telah dikirim ke email ${emp.email}.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengirim email reset password.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70">
          <button
            type="button"
            onClick={() => setSubTab('employees')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'employees'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Karyawan &amp; Login ESS ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('positions')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'positions'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Master Jabatan ({positions.length})
          </button>
        </div>

        {subTab === 'employees' ? (
          <button
            type="button"
            onClick={openNewEmployeeModal}
            className="min-h-[42px] flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Karyawan &amp; ESS</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openNewPositionModal}
            className="min-h-[42px] flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Jabatan</span>
          </button>
        )}
      </div>

      {banner && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : banner.type === 'warn'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span className="leading-relaxed">{banner.text}</span>
        </div>
      )}

      {subTab === 'employees' ? (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari NIK, nama, email, atau jabatan..."
                className="w-full min-h-[38px] rounded-xl border border-slate-200 pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredEmployees.length} karyawan
            </span>
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Belum ada data karyawan yang sesuai. Tambahkan karyawan beserta akun login ESS untuk Mobile PWA.
              </p>
              <button
                type="button"
                onClick={openNewEmployeeModal}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <UserPlus className="w-4 h-4" />
                <span>Daftarkan Karyawan Pertama</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Jabatan</th>
                    <th className="py-3 px-4 text-right">Tarif Harian</th>
                    <th className="py-3 px-4">Tgl Gabung</th>
                    <th className="py-3 px-4">Akses Login ESS</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.uid} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{emp.fullName}</div>
                        <div className="text-xs text-slate-500 font-mono">{emp.nik} · {emp.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-900 font-medium">{emp.positionTitle}</div>
                        <div className="text-xs text-slate-500">{emp.department}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyIDR(emp.dailyRate)}/hari
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateDDMMMYYYY(emp.joinDate)}
                      </td>
                      <td className="py-3 px-4">
                        {emp.essEnabled ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-emerald-700">ESS &amp; Google Aktif</span>
                            <button
                              type="button"
                              onClick={() => void handleResetPassword(emp)}
                              title="Kirim Email Reset Password ESS"
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-emerald-700 underline underline-offset-2"
                            >
                              <Send className="w-3 h-3" />
                              <span>Reset Sandi</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-emerald-700">Login Google Siap</span>
                            <button
                              type="button"
                              onClick={() => {
                                setActivateTarget(emp);
                                setActivateEmail(emp.email);
                                setActivatePassword('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-emerald-700 underline underline-offset-2"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>+ Sandi ESS</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            emp.status === 'aktif' ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {emp.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditEmployeeModal(emp)}
                            aria-label={`Edit ${emp.fullName}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void actions.deleteEmployeeRecord(emp.uid)}
                            aria-label={`Hapus ${emp.fullName}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          {positions.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Belum ada master jabatan. Buat jabatan beserta tarif harian standarnya terlebih dahulu.
              </p>
              <button
                type="button"
                onClick={openNewPositionModal}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Jabatan Pertama</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Nama Jabatan</th>
                    <th className="py-3 px-4">Departemen</th>
                    <th className="py-3 px-4 text-right">Tarif Harian Default</th>
                    <th className="py-3 px-4">Keterangan</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {positions.map((pos) => (
                    <tr key={pos.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{pos.title}</td>
                      <td className="py-3 px-4 text-slate-600">{pos.department}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyIDR(pos.defaultDailyRate)}/hari
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                        {pos.description || '-'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditPositionModal(pos)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void actions.deletePosition(pos.id)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Position Modal */}
      {posModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSavePosition}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingPos ? 'Edit Jabatan' : 'Tambah Jabatan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setPosModalOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Jabatan</label>
              <input
                type="text"
                value={posTitle}
                onChange={(e) => setPosTitle(e.target.value)}
                placeholder="Contoh: Staff Operasional"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Departemen</label>
              <input
                type="text"
                value={posDept}
                onChange={(e) => setPosDept(e.target.value)}
                placeholder="Contoh: Operasional"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tarif Gaji Harian Standar (Rp/hari)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={posRate}
                onChange={(e) => setPosRate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
              <input
                type="text"
                value={posDesc}
                onChange={(e) => setPosDesc(e.target.value)}
                placeholder="Opsional"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPosModalOpen(false)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busy ? 'Menyimpan...' : 'Simpan Jabatan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Employee + ESS Account Modal */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEmployee}
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingEmp ? 'Edit Data Karyawan' : 'Tambah Karyawan & Pengaturan Login ESS'}
              </h3>
              <button
                type="button"
                onClick={() => setEmpModalOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIK</label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap karyawan"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
                <select
                  value={positionId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setPositionId(pid);
                    const found = positions.find((p) => p.id === pid);
                    if (found && !editingEmp) {
                      setDailyRate(String(found.defaultDailyRate));
                    }
                  }}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm bg-white focus:outline-none focus:border-emerald-600"
                >
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tarif Gaji Harian (Rp/hari)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">No. HP</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tgl Bergabung
                </label>
                <input
                  type="date"
                  value={joinDate}
                  onChange={(e) => setJoinDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-mono focus:outline-none focus:border-emerald-600"
                  required
                />
                <span className="text-[11px] font-mono text-slate-500">
                  {formatDateDDMMMYYYY(joinDate)}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kuota Cuti / Tahun
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={annualLeaveQuota}
                  onChange={(e) => setAnnualLeaveQuota(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            {/* ESS Login Credentials Section */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <KeyRound className="w-4 h-4 text-emerald-600" />
                <span>Pengaturan Login Mobile App Karyawan (ESS)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Login Karyawan
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!!editingEmp && editingEmp.essEnabled}
                    placeholder="karyawan@perusahaan.com"
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100 focus:outline-none focus:border-emerald-600"
                    required
                  />
                </div>
                {!editingEmp && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kata Sandi ESS (Opsional)
                    </label>
                    <input
                      type="password"
                      minLength={6}
                      value={essPassword}
                      onChange={(e) => setEssPassword(e.target.value)}
                      placeholder="Kosongkan bila login Google"
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-emerald-600"
                    />
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {editingEmp
                  ? 'Karyawan dapat masuk dengan Google menggunakan email di atas, atau gunakan Reset Sandi bila memakai akun ESS.'
                  : 'Karyawan dapat langsung masuk ke Mobile PWA dengan Google memakai email ini, atau isi kata sandi untuk login Email/Password ESS.'}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700">Status:</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'aktif' | 'nonaktif')}
                  className="min-h-[36px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold bg-white"
                >
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEmpModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? 'Menyimpan...' : 'Simpan Karyawan'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Activate Pending ESS Modal */}
      {activateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleActivateESS}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Aktifkan Akun ESS · {activateTarget.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setActivateTarget(null)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email ESS</label>
              <input
                type="email"
                value={activateEmail}
                onChange={(e) => setActivateEmail(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi Baru (min. 6 karakter)
              </label>
              <input
                type="password"
                minLength={6}
                value={activatePassword}
                onChange={(e) => setActivatePassword(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActivateTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {busy ? 'Memproses...' : 'Aktifkan Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
