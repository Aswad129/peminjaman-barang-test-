<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Item::with('category:id,name,slug');

        if (! $request->user()?->isAdmin() || ! $request->boolean('include_inactive', true)) {
            if (! $request->user()?->isAdmin()) {
                $query->where('is_active', true);
            } elseif ($request->has('is_active') && $request->input('is_active') !== '') {
                $query->where('is_active', $request->boolean('is_active'));
            }
        }

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($categoryId = $request->input('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($condition = $request->input('condition')) {
            $query->where('condition', $condition);
        }

        if ($request->boolean('available_only')) {
            $query->where('is_active', true)
                ->where('stock_available', '>', 0)
                ->where('condition', '!=', 'rusak_berat');
        }

        $query->orderBy('name');

        if ($request->boolean('all')) {
            return response()->json([
                'data' => $query->get(),
            ]);
        }

        $perPage = min(max((int) $request->input('per_page', 12), 1), 100);

        return response()->json($query->paginate($perPage));
    }

    public function show(Item $item): JsonResponse
    {
        $item->load('category:id,name,slug');
        $item->loadCount([
            'borrowings as active_borrowings_count' => fn ($q) => $q->where('status', 'borrowed'),
            'borrowings as pending_borrowings_count' => fn ($q) => $q->where('status', 'pending'),
        ]);

        return response()->json([
            'data' => $item,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'code' => ['required', 'string', 'max:50', 'unique:items,code'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'stock_total' => ['required', 'integer', 'min:0', 'max:100000'],
            'stock_available' => ['nullable', 'integer', 'min:0', 'lte:stock_total'],
            'condition' => ['required', Rule::in(['baik', 'rusak_ringan', 'rusak_berat'])],
            'location' => ['nullable', 'string', 'max:120'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'max:2048'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('items', 'public');
        }

        $item = Item::create([
            'category_id' => $validated['category_id'],
            'code' => strtoupper(trim($validated['code'])),
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'stock_total' => $validated['stock_total'],
            'stock_available' => $validated['stock_available'] ?? $validated['stock_total'],
            'condition' => $validated['condition'],
            'location' => $validated['location'] ?? null,
            'image_path' => $imagePath,
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : true,
        ]);

        return response()->json([
            'message' => 'Barang berhasil ditambahkan.',
            'data' => $item->load('category:id,name,slug'),
        ], 201);
    }

    public function update(Request $request, Item $item): JsonResponse
    {
        $currentlyBorrowed = (int) $item->borrowings()
            ->where('status', 'borrowed')
            ->sum('quantity');

        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'code' => ['required', 'string', 'max:50', Rule::unique('items', 'code')->ignore($item->id)],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'stock_total' => ['required', 'integer', "min:{$currentlyBorrowed}", 'max:100000'],
            'condition' => ['required', Rule::in(['baik', 'rusak_ringan', 'rusak_berat'])],
            'location' => ['nullable', 'string', 'max:120'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'max:2048'],
            'remove_image' => ['nullable', 'boolean'],
        ], [
            'stock_total.min' => "Total stok tidak boleh kurang dari jumlah yang sedang dipinjam ({$currentlyBorrowed} unit).",
        ]);

        $imagePath = $item->image_path;

        if ($request->boolean('remove_image') && $imagePath) {
            Storage::disk('public')->delete($imagePath);
            $imagePath = null;
        }

        if ($request->hasFile('image')) {
            if ($imagePath) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $request->file('image')->store('items', 'public');
        }

        $newStockTotal = (int) $validated['stock_total'];
        $newStockAvailable = max(0, $newStockTotal - $currentlyBorrowed);

        $item->update([
            'category_id' => $validated['category_id'],
            'code' => strtoupper(trim($validated['code'])),
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'stock_total' => $newStockTotal,
            'stock_available' => $newStockAvailable,
            'condition' => $validated['condition'],
            'location' => $validated['location'] ?? null,
            'image_path' => $imagePath,
            'is_active' => $request->has('is_active') ? $request->boolean('is_active') : $item->is_active,
        ]);

        return response()->json([
            'message' => 'Data barang berhasil diperbarui.',
            'data' => $item->load('category:id,name,slug'),
        ]);
    }

    public function destroy(Item $item): JsonResponse
    {
        if ($item->borrowings()->exists()) {
            return response()->json([
                'message' => 'Barang tidak dapat dihapus karena sudah memiliki riwayat peminjaman. Nonaktifkan status barang jika sudah tidak digunakan.',
            ], 422);
        }

        if ($item->image_path) {
            Storage::disk('public')->delete($item->image_path);
        }

        $item->delete();

        return response()->json([
            'message' => 'Barang berhasil dihapus.',
        ]);
    }
}
