import {
  Edit3,
  ImagePlus,
  MapPin,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import BorrowModal from '../components/BorrowModal';
import Modal from '../components/Modal';
import { ConditionBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const INITIAL_ITEM_FORM = {
  category_id: '',
  code: '',
  name: '',
  description: '',
  stock_total: 1,
  condition: 'baik',
  location: '',
  is_active: true,
  image: null,
  remove_image: false,
};

export default function ItemsPage() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [condition, setCondition] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [borrowItem, setBorrowItem] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_ITEM_FORM);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data.data || []);
    } catch {
      // Ignore silent failure
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/items', {
        params: {
          page,
          per_page: 9,
          search: search || undefined,
          category_id: categoryId || undefined,
          condition: condition || undefined,
          available_only: availableOnly ? 1 : undefined,
        },
      });
      setItems(data.data || []);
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
  }, [page, search, categoryId, condition, availableOnly]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadItems();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadItems]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...INITIAL_ITEM_FORM,
      category_id: categories[0]?.id || '',
    });
    setPreviewUrl('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      category_id: item.category_id,
      code: item.code,
      name: item.name,
      description: item.description || '',
      stock_total: item.stock_total,
      condition: item.condition,
      location: item.location || '',
      is_active: Boolean(item.is_active),
      image: null,
      remove_image: false,
    });
    setPreviewUrl(item.image_url || '');
    setFormError('');
    setFormOpen(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({ ...prev, image: file, remove_image: false }));
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      const payload = new FormData();
      payload.append('category_id', form.category_id);
      payload.append('code', form.code);
      payload.append('name', form.name);
      payload.append('description', form.description);
      payload.append('stock_total', String(form.stock_total));
      payload.append('condition', form.condition);
      payload.append('location', form.location);
      payload.append('is_active', form.is_active ? '1' : '0');
      if (form.image) {
        payload.append('image', form.image);
      }
      if (form.remove_image) {
        payload.append('remove_image', '1');
      }

      if (editingItem) {
        payload.append('_method', 'PUT');
        const { data } = await api.post(`/items/${editingItem.id}`, payload);
        setFeedback({ type: 'success', message: data.message });
      } else {
        const { data } = await api.post('/items', payload);
        setFeedback({ type: 'success', message: data.message });
      }

      setFormOpen(false);
      loadItems();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Hapus barang "${item.name}" (${item.code})?`)) return;
    try {
      const { data } = await api.delete(`/items/${item.id}`);
      setFeedback({ type: 'success', message: data.message });
      loadItems();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {isAdmin ? 'Inventaris & Stok Barang' : 'Katalog Barang'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? 'Kelola daftar barang inventaris, stok unit, kondisi, dan foto barang.'
              : 'Cari barang yang tersedia dan ajukan peminjaman sesuai kebutuhan Anda.'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Barang
          </button>
        )}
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

      {/* Filter bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/80 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Cari nama barang, kode, atau lokasi..."
            className="w-full rounded-xl border border-slate-200 py-2 pr-4 pl-10 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryId}
            onChange={(e) => {
              setPage(1);
              setCategoryId(e.target.value);
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={condition}
            onChange={(e) => {
              setPage(1);
              setCondition(e.target.value);
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Semua Kondisi</option>
            <option value="baik">Baik</option>
            <option value="rusak_ringan">Rusak Ringan</option>
            <option value="rusak_berat">Rusak Berat</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 md:col-span-2">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => {
              setPage(1);
              setAvailableOnly(e.target.checked);
            }}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="truncate">Tersedia saja</span>
        </label>
      </div>

      {/* Items grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center shadow-xs ring-1 ring-slate-200/80">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-900">Barang tidak ditemukan</h3>
          <p className="mt-1 text-sm text-slate-500">
            Ubah kata kunci pencarian atau filter kategori Anda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const canBorrow =
              item.is_active && item.stock_available > 0 && item.condition !== 'rusak_berat';
            return (
              <div
                key={item.id}
                className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-xs ring-1 transition hover:shadow-md ${
                  item.is_active ? 'ring-slate-200/90' : 'ring-slate-200/60 opacity-75'
                }`}
              >
                <div className="relative h-44 bg-gradient-to-br from-slate-100 to-indigo-50">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-indigo-300">
                      <Package className="h-12 w-12" />
                      <span className="mt-1 text-xs font-medium text-slate-400">
                        {item.category?.name || 'Inventaris'}
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-lg bg-white/95 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 shadow-xs">
                      {item.code}
                    </span>
                    {!item.is_active && (
                      <span className="rounded-lg bg-slate-800/85 px-2 py-0.5 text-xs font-semibold text-white">
                        Nonaktif
                      </span>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    <ConditionBadge condition={item.condition} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-indigo-600">
                      {item.category?.name}
                    </p>
                    <h3 className="mt-1 line-clamp-1 text-base font-bold text-slate-900">
                      {item.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">
                      {item.description || 'Tidak ada deskripsi tambahan.'}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>Ketersediaan Stok</span>
                      <span
                        className={`font-bold ${
                          item.stock_available > 0 ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {item.stock_available} / {item.stock_total} unit
                      </span>
                    </div>
                    {item.location && (
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canBorrow}
                      onClick={() => setBorrowItem(item)}
                      className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {canBorrow ? 'Ajukan Pinjam' : 'Tidak Tersedia'}
                    </button>

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600"
                          title="Edit barang"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item)}
                          className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus barang"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-3.5 shadow-xs ring-1 ring-slate-200/80">
          <p className="text-xs text-slate-500">
            Menampilkan halaman <strong>{meta.current_page}</strong> dari{' '}
            <strong>{meta.last_page}</strong> ({meta.total} barang)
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

      {/* Borrow modal */}
      <BorrowModal
        open={Boolean(borrowItem)}
        item={borrowItem}
        onClose={() => setBorrowItem(null)}
        onSuccess={(msg) => {
          setFeedback({ type: 'success', message: msg });
          loadItems();
        }}
      />

      {/* Admin create/edit item modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? 'Edit Data Barang' : 'Tambah Barang Baru'}
        subtitle="Pastikan kode barang unik dan total stok sesuai kondisi gudang"
        maxWidth="max-w-xl"
      >
        {formError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Kode Barang</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Contoh: BRG-011"
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Kategori</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Pilih Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Nama Barang</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Contoh: Proyektor BenQ MX560"
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Total Stok</label>
              <input
                type="number"
                min={0}
                value={form.stock_total}
                onChange={(e) => setForm((p) => ({ ...p, stock_total: e.target.value }))}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Kondisi</label>
              <select
                value={form.condition}
                onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="baik">Baik</option>
                <option value="rusak_ringan">Rusak Ringan</option>
                <option value="rusak_berat">Rusak Berat</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Lokasi Simpan</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="Rak A1"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Deskripsi</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Spesifikasi singkat atau kelengkapan unit..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Foto Barang (Opsional)</label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <ImagePlus className="h-4 w-4 text-indigo-600" />
                Pilih Gambar
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
              {previewUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUrl('');
                      setForm((p) => ({ ...p, image: null, remove_image: true }));
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Hapus foto
                  </button>
                </div>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Barang aktif dan tampil di katalog peminjam
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Barang'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
