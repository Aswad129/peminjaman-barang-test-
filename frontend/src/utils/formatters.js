export const DAILY_FINE_RATE = 5000;

export function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function todayInputValue() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysInputValue(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const CONDITION_CONFIG = {
  baik: {
    label: 'Baik',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  },
  rusak_ringan: {
    label: 'Rusak Ringan',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  },
  rusak_berat: {
    label: 'Rusak Berat',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
  },
};

export const BORROWING_STATUS_CONFIG = {
  pending: {
    label: 'Menunggu Persetujuan',
    shortLabel: 'Menunggu',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  },
  borrowed: {
    label: 'Sedang Dipinjam',
    shortLabel: 'Dipinjam',
    className: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20',
  },
  overdue: {
    label: 'Melewati Tenggat',
    shortLabel: 'Terlambat',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
  },
  returned: {
    label: 'Dikembalikan',
    shortLabel: 'Dikembalikan',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  },
  rejected: {
    label: 'Ditolak',
    shortLabel: 'Ditolak',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20',
  },
  cancelled: {
    label: 'Dibatalkan',
    shortLabel: 'Dibatalkan',
    className: 'bg-slate-100 text-slate-500 ring-1 ring-slate-400/20',
  },
};
