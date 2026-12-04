const MONTHS_MMM = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/**
 * Global Date Format Rule: DD-MMM-YYYY (e.g., 26-Nov-2026)
 */
export function formatDateDDMMMYYYY(input: string | Date | null | undefined): string {
  if (!input) return '-';

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return '-';

    // Exact YYYY-MM-DD parsing without timezone shift
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymdMatch) {
      const year = ymdMatch[1];
      const monthIdx = parseInt(ymdMatch[2], 10) - 1;
      const day = ymdMatch[3];
      const mmm = MONTHS_MMM[monthIdx] ?? 'Jan';
      return `${day}-${mmm}-${year}`;
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return trimmed;
    return formatDateDDMMMYYYY(parsed);
  }

  if (Number.isNaN(input.getTime())) return '-';
  const day = String(input.getDate()).padStart(2, '0');
  const mmm = MONTHS_MMM[input.getMonth()] ?? 'Jan';
  const year = input.getFullYear();
  return `${day}-${mmm}-${year}`;
}

export function formatDateTimeDDMMMYYYY(isoStr: string | null | undefined): string {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '-';
  return `${formatDateDDMMMYYYY(d)}, ${formatTimeHHmm(isoStr)}`;
}

export function formatTimeHHmm(isoStr: string | null | undefined): string {
  if (!isoStr) return '--:--';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeHHmmss(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthRangeKeys(yearMonth?: string): { startDate: string; endDate: string } {
  const now = new Date();
  const [yStr, mStr] = yearMonth ? yearMonth.split('-') : [String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, '0')];
  const year = parseInt(yStr, 10);
  const month = parseInt(mStr, 10);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${yStr}-${String(month).padStart(2, '0')}-01`,
    endDate: `${yStr}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function getIndonesianDayName(input: string | Date): string {
  let d: Date;
  if (typeof input === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim());
    d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(input);
  } else {
    d = input;
  }
  if (Number.isNaN(d.getTime())) return '';
  return DAYS_ID[d.getDay()] ?? '';
}

export function calculateInclusiveDays(startDate: string, endDate: string): number {
  const s = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate);
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate);
  if (!s || !e) return 1;
  const d1 = new Date(Number(s[1]), Number(s[2]) - 1, Number(s[3]));
  const d2 = new Date(Number(e[1]), Number(e[2]) - 1, Number(e[3]));
  const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function formatCurrencyIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function isLateClockIn(clockInIso: string, scheduleStart: string, toleranceMinutes: number): boolean {
  const d = new Date(clockInIso);
  if (Number.isNaN(d.getTime())) return false;
  const [hh, mm] = scheduleStart.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return false;
  const scheduledMins = hh * 60 + mm + toleranceMinutes;
  const actualMins = d.getHours() * 60 + d.getMinutes();
  return actualMins > scheduledMins;
}
