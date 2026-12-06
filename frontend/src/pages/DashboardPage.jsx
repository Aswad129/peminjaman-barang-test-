import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  Coins,
  Package,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import BorrowModal from '../components/BorrowModal';
import { BorrowingStatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/formatters';

function StatCard({ title, value, subtitle, icon: Icon, accent }) {
  const accentMap = {
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-blue-50 text-blue-600',
    rose: 'bg-rose-50 text-rose-600',
    emerald: 'bg-emerald-50 text-emerald-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accentMap[accent] || accentMap.indigo}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [borrowItem, setBorrowItem] = useState(null);
  const [toast, setToast] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
          Memuat ringkasan data...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Halo, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Pantau inventaris barang, persetujuan peminjaman, dan status pengembalian.'
              : 'Lihat status peminjaman Anda dan ajukan barang inventaris yang tersedia.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/items"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Boxes className="h-4 w-4" />
            {isAdmin ? 'Kelola Barang' : 'Jelajahi Katalog'}
          </Link>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {isAdmin ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Barang"
            value={stats.total_items}
            subtitle={`${stats.available_stock_units} / ${stats.total_stock_units} unit tersedia`}
            icon={Boxes}
            accent="indigo"
          />
          <StatCard
            title="Menunggu Approval"
            value={stats.pending_count}
            subtitle="Perlu ditinjau admin"
            icon={Clock}
            accent="amber"
          />
          <StatCard
            title="Sedang Dipinjam"
            value={stats.active_borrowed_count}
            subtitle="Transaksi aktif"
            icon={Package}
            accent="blue"
          />
          <StatCard
            title="Terlambat"
            value={stats.overdue_count}
            subtitle="Melewati tenggat kembali"
            icon={AlertTriangle}
            accent="rose"
          />
          <StatCard
            title="Total Denda Masuk"
            value={formatCurrency(stats.total_fines_collected)}
            subtitle={`${stats.returned_count} pengembalian selesai`}
            icon={Coins}
            accent="emerald"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Menunggu Persetujuan"
            value={stats.my_pending_count}
            subtitle="Pengajuan dalam antrean"
            icon={Clock}
            accent="amber"
          />
          <StatCard
            title="Sedang Dipinjam"
            value={stats.my_borrowed_count}
            subtitle="Barang yang Anda bawa"
            icon={Package}
            accent="blue"
          />
          <StatCard
            title="Terlambat"
            value={stats.my_overdue_count}
            subtitle="Segera kembalikan"
            icon={AlertTriangle}
            accent="rose"
          />
          <StatCard
            title="Selesai Dikembalikan"
            value={stats.my_returned_count}
            subtitle={`Total denda: ${formatCurrency(stats.my_total_fines)}`}
            icon={CheckCircle2}
            accent="emerald"
          />
        </div>
      )}

      {/* Admin Overdue Warning */}
      {isAdmin && data?.overdue_borrowings?.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-bold">Peminjaman Melewati Tenggat</h2>
            </div>
            <Link
              to="/borrowings?status=overdue"
              className="text-xs font-semibold text-rose-700 hover:underline"
            >
              Lihat semua
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.overdue_borrowings.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl bg-white p-3.5 shadow-2xs ring-1 ring-rose-200"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {b.item?.name} ({b.quantity} unit)
                  </p>
                  <p className="text-xs text-slate-500">
                    Peminjam: {b.user?.name} • Tenggat: {formatDate(b.due_date)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                    +{b.days_overdue} hari
                  </span>
                  <p className="mt-1 text-xs font-semibold text-rose-600">
                    Est. {formatCurrency(b.estimated_fine)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent borrowings */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {isAdmin ? 'Aktivitas Peminjaman Terbaru' : 'Riwayat Peminjaman Terakhir'}
            </h2>
            <Link
              to="/borrowings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Lihat semua <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data?.recent_borrowings?.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada data peminjaman.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_borrowings.map((b) => (
                <div key={b.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {b.borrow_code}
                      </span>
                      <BorrowingStatusBadge borrowing={b} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {b.item?.name} <span className="text-slate-500">× {b.quantity}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {isAdmin && b.user ? `${b.user.name} • ` : ''}
                      {formatDate(b.borrow_date)} s/d {formatDate(b.due_date)}
                    </p>
                  </div>
                  <Link
                    to="/borrowings"
                    className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:self-center"
                  >
                    Detail
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right panel: Category summary for Admin or Available items for Peminjam */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            {isAdmin ? 'Stok per Kategori' : 'Barang Siap Dipinjam'}
          </h2>

          {isAdmin ? (
            <div className="space-y-3">
              {data?.category_breakdown?.map((cat) => (
                <div key={cat.id} className="rounded-xl bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-800">{cat.name}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                      {cat.items_count} jenis
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Tersedia <strong>{cat.items_sum_stock_available ?? 0}</strong> dari{' '}
                    {cat.items_sum_stock_total ?? 0} unit
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {data?.available_items?.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      Tersedia {item.stock_available} unit • {item.category?.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBorrowItem(item)}
                    className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Pinjam
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BorrowModal
        open={Boolean(borrowItem)}
        item={borrowItem}
        onClose={() => setBorrowItem(null)}
        onSuccess={(msg) => {
          setToast(msg);
          loadDashboard();
        }}
      />
    </div>
  );
}
