import {
  Check,
  Eye,
  Plus,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import BorrowModal from '../components/BorrowModal';
import Modal from '../components/Modal';
import { BorrowingStatusBadge, ConditionBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { DAILY_FINE_RATE, formatCurrency, formatDate, todayInputValue } from '../utils/formatters';

const STATUS_TABS = [
  { key: '', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'borrowed', label: 'Dipinjam' },
  { key: 'overdue', label: 'Terlambat' },
  { key: 'returned', label: 'Dikembalikan' },
  { key: 'rejected', label: 'Ditolak' },
  { key: 'cancelled', label: 'Dibatalkan' },
];

export default function BorrowingsPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [borrowings, setBorrowings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Quick new borrow picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [availableItems, setAvailableItems] = useState([]);
  const [selectedBorrowItem, setSelectedBorrowItem] = useState(null);

  // Action modals
  const [detailTarget, setDetailTarget] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);

  const [adminNotes, setAdminNotes] = useState('');
  const [returnForm, setReturnForm] = useState({
    return_date: todayInputValue(),
    return_condition: 'baik',
    return_notes: '',
    damage_fine: 0,
    update_item_condition: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadBorrowings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/borrowings', {
        params: {
          page,
          per_page: 10,
          status: status || undefined,
          search: search || undefined,
        },
      });
      setBorrowings(data.data || []);
      setMeta({
        current_page: data.current_page,
        last_page: data.last_page,
        total: data.total,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadBorrowings();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadBorrowings]);

  const handleTabChange = (nextStatus) => {
    setPage(1);
    setStatus(nextStatus);
    if (nextStatus) {
      setSearchParams({ status: nextStatus });
    } else {
      setSearchParams({});
    }
  };

  const openQuickBorrow = async () => {
    try {
      const { data } = await api.get('/items', { params: { available_only: 1, all: 1 } });
      setAvailableItems(data.data || []);
      setPickerOpen(true);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const { data } = await api.post(`/borrowings/${approveTarget.id}/approve`, {
        admin_notes: adminNotes || null,
      });
      setFeedback({ type: 'success', message: data.message });
      setApproveTarget(null);
      loadBorrowings();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const { data } = await api.post(`/borrowings/${rejectTarget.id}/reject`, {
        admin_notes: adminNotes,
      });
      setFeedback({ type: 'success', message: data.message });
      setRejectTarget(null);
      loadBorrowings();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessReturn = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError('');
    try {
      const { data } = await api.post(`/borrowings/${returnTarget.id}/return`, {
        ...returnForm,
        damage_fine: Number(returnForm.damage_fine || 0),
      });
      setFeedback({ type: 'success', message: data.message });
      setReturnTarget(null);
      loadBorrowings();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (b) => {
    if (!window.confirm(`Batalkan pengajuan ${b.borrow_code}?`)) return;
    try {
      const { data } = await api.post(`/borrowings/${b.id}/cancel`);
      setFeedback({ type: 'success', message: data.message });
      loadBorrowings();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  // Calculate preview late fine in return modal
  const computeLateFinePreview = () => {
    if (!returnTarget || !returnForm.return_date) return { daysLate: 0, lateFine: 0 };
    const due = new Date(`${returnTarget.due_date}T00:00:00`);
    const ret = new Date(`${returnForm.return_date}T00:00:00`);
    const diffDays = Math.max(0, Math.round((ret - due) / (1000 * 60 * 60 * 24)));
    return {
      daysLate: diffDays,
      lateFine: diffDays * DAILY_FINE_RATE * Number(returnTarget.quantity || 1),
    };
  };

  const latePreview = computeLateFinePreview();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {isAdmin ? 'Kelola Transaksi Peminjaman' : 'Riwayat Peminjaman Saya'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Verifikasi pengajuan baru, pantau tenggat waktu, dan proses pengembalian barang.'
              : 'Pantau status persetujuan pengajuan Anda, tenggat kembali, dan denda.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openQuickBorrow}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Ajukan Peminjaman
        </button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Tabs + Search */}
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                status === tab.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari kode peminjaman, nama barang, keperluan, atau nama peminjam..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-4 pl-10 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500 uppercase">
                <th className="px-5 py-3.5">Kode</th>
                {isAdmin && <th className="px-5 py-3.5">Peminjam</th>}
                <th className="px-5 py-3.5">Barang & Jumlah</th>
                <th className="px-5 py-3.5">Jadwal</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Denda</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-5 py-10 text-center text-slate-500">
                    Memuat data peminjaman...
                  </td>
                </tr>
              ) : borrowings.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-5 py-10 text-center text-slate-500">
                    Tidak ada transaksi peminjaman yang sesuai filter.
                  </td>
                </tr>
              ) : (
                borrowings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {b.borrow_code}
                      </span>
                      <p className="mt-0.5 line-clamp-1 max-w-[180px] text-xs text-slate-500">
                        {b.purpose}
                      </p>
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{b.user?.name}</p>
                        <p className="text-xs text-slate-500">{b.user?.department || b.user?.email}</p>
                      </td>
                    )}
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{b.item?.name}</p>
                      <p className="text-xs text-slate-500">
                        {b.item?.code} &bull; <strong>{b.quantity} unit</strong>
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <p>Pinjam: {formatDate(b.borrow_date)}</p>
                      <p>Tenggat: {formatDate(b.due_date)}</p>
                      {b.return_date && (
                        <p className="text-emerald-700">Kembali: {formatDate(b.return_date)}</p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <BorrowingStatusBadge borrowing={b} />
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {b.status === 'returned' ? (
                        <span className={b.fine_amount > 0 ? 'font-bold text-rose-600' : 'text-slate-500'}>
                          {b.fine_amount > 0 ? formatCurrency(b.fine_amount) : '-'}
                        </span>
                      ) : b.estimated_fine > 0 ? (
                        <span className="font-semibold text-rose-600">
                          Est. {formatCurrency(b.estimated_fine)}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Lihat detail"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {isAdmin && b.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setAdminNotes('');
                                setActionError('');
                                setApproveTarget(b);
                              }}
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                              title="Setujui peminjaman"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdminNotes('');
                                setActionError('');
                                setRejectTarget(b);
                              }}
                              className="rounded-lg bg-rose-50 p-1.5 text-rose-700 ring-1 ring-rose-600/20 hover:bg-rose-100"
                              title="Tolak peminjaman"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        )}

                        {isAdmin && b.status === 'borrowed' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setReturnForm({
                                return_date: todayInputValue(),
                                return_condition: 'baik',
                                return_notes: '',
                                damage_fine: 0,
                                update_item_condition: false,
                              });
                              setReturnTarget(b);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20 hover:bg-indigo-100"
                            title="Proses pengembalian"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Kembali
                          </button>
                        )}

                        {b.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleCancel(b)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Batalkan pengajuan"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5">
            <p className="text-xs text-slate-500">
              Halaman <strong>{meta.current_page}</strong> dari <strong>{meta.last_page}</strong> ({meta.total} transaksi)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Item Picker Modal */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Pilih Barang untuk Dipinjam"
        subtitle="Daftar barang yang sedang aktif dan memiliki stok tersedia"
      >
        <div className="space-y-2.5">
          {availableItems.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setSelectedBorrowItem(it);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{it.name}</p>
                <p className="text-xs text-slate-500">
                  {it.code} &bull; {it.category?.name}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                Stok: {it.stock_available}
              </span>
            </button>
          ))}
          {availableItems.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">
              Tidak ada barang yang tersedia saat ini.
            </p>
          )}
        </div>
      </Modal>

      {/* Borrow Form Modal */}
      <BorrowModal
        open={Boolean(selectedBorrowItem)}
        item={selectedBorrowItem}
        onClose={() => setSelectedBorrowItem(null)}
        onSuccess={(msg) => {
          setFeedback({ type: 'success', message: msg });
          loadBorrowings();
        }}
      />

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={`Detail Peminjaman ${detailTarget?.borrow_code || ''}`}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
              <span className="font-medium text-slate-600">Status Transaksi</span>
              <BorrowingStatusBadge borrowing={detailTarget} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-4">
              <div>
                <p className="text-xs text-slate-500">Barang</p>
                <p className="font-semibold text-slate-900">{detailTarget.item?.name}</p>
                <p className="text-xs text-slate-500">{detailTarget.item?.code}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Jumlah</p>
                <p className="font-semibold text-slate-900">{detailTarget.quantity} unit</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Peminjam</p>
                <p className="font-semibold text-slate-900">{detailTarget.user?.name}</p>
                <p className="text-xs text-slate-500">{detailTarget.user?.department || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tanggal Pinjam & Tenggat</p>
                <p className="font-medium text-slate-900">
                  {formatDate(detailTarget.borrow_date)} &rarr; {formatDate(detailTarget.due_date)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Keperluan</p>
              <p className="mt-1 rounded-xl bg-slate-50 p-3 text-slate-700">{detailTarget.purpose}</p>
            </div>

            {detailTarget.admin_notes && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Catatan Admin</p>
                <p className="mt-1 rounded-xl bg-indigo-50/60 p-3 text-slate-700">
                  {detailTarget.admin_notes}
                </p>
              </div>
            )}

            {detailTarget.status === 'returned' && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800 uppercase">
                    Info Pengembalian
                  </span>
                  <ConditionBadge condition={detailTarget.return_condition} />
                </div>
                <p className="text-xs text-slate-700">
                  Dikembalikan pada: <strong>{formatDate(detailTarget.return_date)}</strong>
                </p>
                <p className="text-xs text-slate-700">
                  Total Denda: <strong>{formatCurrency(detailTarget.fine_amount)}</strong>
                </p>
                {detailTarget.return_notes && (
                  <p className="text-xs text-slate-600">Catatan: {detailTarget.return_notes}</p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve Modal */}
      <Modal
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Setujui Peminjaman"
        subtitle={
          approveTarget
            ? `${approveTarget.borrow_code} — ${approveTarget.item?.name} (${approveTarget.quantity} unit)`
            : ''
        }
      >
        {actionError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        )}
        <form onSubmit={handleApprove} className="space-y-4">
          <p className="text-sm text-slate-600">
            Menyetujui pengajuan ini akan mengurangi stok tersedia barang secara otomatis sebanyak{' '}
            <strong>{approveTarget?.quantity} unit</strong>.
          </p>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Catatan Persetujuan (Opsional)
            </label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Contoh: Harap kembalikan bersama kabel & tasnya."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setApproveTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Memproses...' : 'Setujui & Serahkan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Tolak Pengajuan Peminjaman"
        subtitle={rejectTarget ? `${rejectTarget.borrow_code} — ${rejectTarget.user?.name}` : ''}
      >
        {actionError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        )}
        <form onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Alasan Penolakan
            </label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Jelaskan alasan penolakan agar peminjam memahami..."
              required
              minLength={3}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {submitting ? 'Memproses...' : 'Tolak Pengajuan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Process Return Modal */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Proses Pengembalian Barang"
        subtitle={
          returnTarget
            ? `${returnTarget.borrow_code} — ${returnTarget.item?.name} (${returnTarget.quantity} unit)`
            : ''
        }
      >
        {actionError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        )}
        <form onSubmit={handleProcessReturn} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tanggal Pengembalian
              </label>
              <input
                type="date"
                min={returnTarget?.borrow_date}
                value={returnForm.return_date}
                onChange={(e) => setReturnForm((p) => ({ ...p, return_date: e.target.value }))}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Kondisi Saat Kembali
              </label>
              <select
                value={returnForm.return_condition}
                onChange={(e) => setReturnForm((p) => ({ ...p, return_condition: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="baik">Baik</option>
                <option value="rusak_ringan">Rusak Ringan</option>
                <option value="rusak_berat">Rusak Berat</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Denda Kerusakan Tambahan (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={returnForm.damage_fine}
              onChange={(e) => setReturnForm((p) => ({ ...p, damage_fine: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Catatan Pengembalian
            </label>
            <textarea
              rows={2}
              value={returnForm.return_notes}
              onChange={(e) => setReturnForm((p) => ({ ...p, return_notes: e.target.value }))}
              placeholder="Kelengkapan aksesori, kondisi fisik, dll..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={returnForm.update_item_condition}
              onChange={(e) =>
                setReturnForm((p) => ({ ...p, update_item_condition: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Perbarui status kondisi master barang sesuai kondisi kembali
          </label>

          <div className="rounded-xl bg-slate-50 p-4 text-xs ring-1 ring-slate-200">
            <div className="flex justify-between text-slate-600">
              <span>Keterlambatan ({latePreview.daysLate} hari)</span>
              <span>{formatCurrency(latePreview.lateFine)}</span>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>Denda Kerusakan</span>
              <span>{formatCurrency(returnForm.damage_fine)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>Total Denda</span>
              <span className={latePreview.lateFine + Number(returnForm.damage_fine || 0) > 0 ? 'text-rose-600' : ''}>
                {formatCurrency(latePreview.lateFine + Number(returnForm.damage_fine || 0))}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Konfirmasi Pengembalian'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
