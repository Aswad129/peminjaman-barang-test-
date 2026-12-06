import { Calendar, MapPin, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { addDaysInputValue, todayInputValue } from '../utils/formatters';
import Modal from './Modal';
import { ConditionBadge } from './StatusBadge';

export default function BorrowModal({ open, item, onClose, onSuccess }) {
  const [quantity, setQuantity] = useState(1);
  const [borrowDate, setBorrowDate] = useState(todayInputValue());
  const [dueDate, setDueDate] = useState(addDaysInputValue(3));
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setQuantity(1);
      setBorrowDate(todayInputValue());
      setDueDate(addDaysInputValue(3));
      setPurpose('');
      setError('');
    }
  }, [open, item]);

  if (!item) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/borrowings', {
        item_id: item.id,
        quantity: Number(quantity),
        borrow_date: borrowDate,
        due_date: dueDate,
        purpose,
      });
      onSuccess?.(data.message || 'Pengajuan peminjaman berhasil dikirim.');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajukan Peminjaman Barang"
      subtitle="Isi formulir pengajuan untuk diverifikasi oleh admin"
    >
      <div className="mb-5 flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-100 text-indigo-600">
          {item.image_url ? (
            <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
          ) : (
            <Package className="h-7 w-7" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {item.code}
            </span>
            <ConditionBadge condition={item.condition} />
          </div>
          <h4 className="mt-1 font-semibold text-slate-900">{item.name}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>Stok tersedia: <strong className="text-emerald-700">{item.stock_available}</strong> / {item.stock_total}</span>
            {item.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {item.location}
              </span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Jumlah Unit
          </label>
          <input
            type="number"
            min={1}
            max={item.stock_available}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">Maksimal {item.stock_available} unit tersedia saat ini.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Calendar className="h-4 w-4 text-slate-400" />
              Tanggal Pinjam
            </label>
            <input
              type="date"
              min={todayInputValue()}
              value={borrowDate}
              onChange={(e) => {
                setBorrowDate(e.target.value);
                if (dueDate < e.target.value) setDueDate(e.target.value);
              }}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Calendar className="h-4 w-4 text-slate-400" />
              Tenggat Kembali
            </label>
            <input
              type="date"
              min={borrowDate}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Keperluan Peminjaman
          </label>
          <textarea
            rows={3}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Contoh: Digunakan untuk kegiatan seminar di Ruang Auditorium..."
            required
            minLength={5}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Keterlambatan pengembalian dikenakan denda sebesar <strong>Rp 5.000 / hari / unit</strong>.
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
