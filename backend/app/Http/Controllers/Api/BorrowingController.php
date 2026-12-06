<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Borrowing;
use App\Models\Item;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class BorrowingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();

        $query = Borrowing::with([
            'user:id,name,email,department,phone',
            'item:id,code,name,location,condition,image_path,category_id',
            'item.category:id,name',
            'approver:id,name',
            'returner:id,name',
        ]);

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        } elseif ($userId = $request->input('user_id')) {
            $query->where('user_id', $userId);
        }

        if ($status = $request->input('status')) {
            if ($status === 'overdue') {
                $query->where('status', 'borrowed')->whereDate('due_date', '<', $today);
            } else {
                $query->where('status', $status);
            }
        }

        if ($request->boolean('overdue_only')) {
            $query->where('status', 'borrowed')->whereDate('due_date', '<', $today);
        }

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('borrow_code', 'like', "%{$search}%")
                    ->orWhere('purpose', 'like', "%{$search}%")
                    ->orWhereHas('item', function ($iq) use ($search) {
                        $iq->where('name', 'like', "%{$search}%")
                            ->orWhere('code', 'like', "%{$search}%");
                    })
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        if ($dateFrom = $request->input('date_from')) {
            $query->whereDate('borrow_date', '>=', $dateFrom);
        }

        if ($dateTo = $request->input('date_to')) {
            $query->whereDate('borrow_date', '<=', $dateTo);
        }

        $perPage = min(max((int) $request->input('per_page', 12), 1), 100);

        return response()->json(
            $query->latest()->paginate($perPage)
        );
    }

    public function show(Request $request, Borrowing $borrowing): JsonResponse
    {
        $user = $request->user();
        if (! $user->isAdmin() && $borrowing->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $borrowing->load([
            'user:id,name,email,department,phone',
            'item:id,code,name,location,condition,image_path,category_id',
            'item.category:id,name',
            'approver:id,name',
            'returner:id,name',
        ]);

        return response()->json(['data' => $borrowing]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'item_id' => ['required', 'exists:items,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'borrow_date' => ['required', 'date', 'after_or_equal:today'],
            'due_date' => ['required', 'date', 'after_or_equal:borrow_date'],
            'purpose' => ['required', 'string', 'min:5', 'max:1000'],
        ], [
            'borrow_date.after_or_equal' => 'Tanggal pinjam tidak boleh sebelum hari ini.',
            'due_date.after_or_equal' => 'Tanggal kembali harus sama atau setelah tanggal pinjam.',
        ]);

        $item = Item::findOrFail($validated['item_id']);

        if (! $item->is_active) {
            return response()->json([
                'message' => 'Barang ini sedang tidak aktif dan tidak dapat dipinjam.',
            ], 422);
        }

        if ($item->condition === 'rusak_berat') {
            return response()->json([
                'message' => 'Barang dalam kondisi rusak berat dan tidak dapat dipinjam.',
            ], 422);
        }

        if ($item->stock_available < $validated['quantity']) {
            return response()->json([
                'message' => "Stok tersedia tidak mencukupi. Tersisa {$item->stock_available} unit.",
            ], 422);
        }

        $borrowing = DB::transaction(function () use ($request, $validated) {
            $today = now()->format('Ymd');
            $prefix = "PJM-{$today}-";
            $latest = Borrowing::where('borrow_code', 'like', "{$prefix}%")
                ->lockForUpdate()
                ->orderByDesc('id')
                ->first();

            $seq = 1;
            if ($latest) {
                $parts = explode('-', $latest->borrow_code);
                $seq = ((int) end($parts)) + 1;
            }

            $borrowCode = $prefix.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

            return Borrowing::create([
                'borrow_code' => $borrowCode,
                'user_id' => $request->user()->id,
                'item_id' => $validated['item_id'],
                'quantity' => $validated['quantity'],
                'borrow_date' => $validated['borrow_date'],
                'due_date' => $validated['due_date'],
                'status' => 'pending',
                'purpose' => $validated['purpose'],
            ]);
        });

        $borrowing->load(['item:id,code,name,location,category_id', 'item.category:id,name']);

        return response()->json([
            'message' => 'Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan admin.',
            'data' => $borrowing,
        ], 201);
    }

    public function approve(Request $request, Borrowing $borrowing): JsonResponse
    {
        $validated = $request->validate([
            'admin_notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $updated = DB::transaction(function () use ($request, $borrowing, $validated) {
                $lockedBorrowing = Borrowing::lockForUpdate()->findOrFail($borrowing->id);

                if ($lockedBorrowing->status !== 'pending') {
                    abort(422, 'Hanya pengajuan berstatus menunggu (pending) yang dapat disetujui.');
                }

                $lockedItem = Item::lockForUpdate()->findOrFail($lockedBorrowing->item_id);

                if (! $lockedItem->is_active || $lockedItem->condition === 'rusak_berat') {
                    abort(422, 'Barang sedang tidak aktif atau rusak berat.');
                }

                if ($lockedItem->stock_available < $lockedBorrowing->quantity) {
                    abort(422, "Stok tersedia tidak mencukupi ({$lockedItem->stock_available} unit tersedia).");
                }

                $lockedItem->decrement('stock_available', $lockedBorrowing->quantity);

                $lockedBorrowing->update([
                    'status' => 'borrowed',
                    'admin_notes' => $validated['admin_notes'] ?? null,
                    'approved_by' => $request->user()->id,
                    'approved_at' => now(),
                ]);

                return $lockedBorrowing->fresh([
                    'user:id,name,email,department,phone',
                    'item:id,code,name,location,category_id',
                    'item.category:id,name',
                    'approver:id,name',
                ]);
            });

            return response()->json([
                'message' => 'Peminjaman disetujui dan stok barang telah diperbarui.',
                'data' => $updated,
            ]);
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
        }
    }

    public function reject(Request $request, Borrowing $borrowing): JsonResponse
    {
        $validated = $request->validate([
            'admin_notes' => ['required', 'string', 'min:3', 'max:500'],
        ], [
            'admin_notes.required' => 'Alasan penolakan wajib diisi.',
        ]);

        if ($borrowing->status !== 'pending') {
            return response()->json([
                'message' => 'Hanya pengajuan berstatus menunggu (pending) yang dapat ditolak.',
            ], 422);
        }

        $borrowing->update([
            'status' => 'rejected',
            'admin_notes' => $validated['admin_notes'],
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        return response()->json([
            'message' => 'Pengajuan peminjaman ditolak.',
            'data' => $borrowing->fresh(['user:id,name,email,department', 'item:id,code,name', 'approver:id,name']),
        ]);
    }

    public function processReturn(Request $request, Borrowing $borrowing): JsonResponse
    {
        $validated = $request->validate([
            'return_date' => ['nullable', 'date'],
            'return_condition' => ['required', Rule::in(['baik', 'rusak_ringan', 'rusak_berat'])],
            'return_notes' => ['nullable', 'string', 'max:1000'],
            'damage_fine' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'update_item_condition' => ['nullable', 'boolean'],
        ]);

        $returnDate = Carbon::parse($validated['return_date'] ?? now()->toDateString())->startOfDay();
        $borrowDate = Carbon::parse($borrowing->borrow_date)->startOfDay();

        if ($returnDate->lessThan($borrowDate)) {
            return response()->json([
                'message' => 'Tanggal pengembalian tidak boleh sebelum tanggal pinjam.',
            ], 422);
        }

        try {
            $updated = DB::transaction(function () use ($request, $borrowing, $validated, $returnDate) {
                $lockedBorrowing = Borrowing::lockForUpdate()->findOrFail($borrowing->id);

                if ($lockedBorrowing->status !== 'borrowed') {
                    abort(422, 'Hanya peminjaman aktif (borrowed) yang dapat diproses pengembaliannya.');
                }

                $lockedItem = Item::lockForUpdate()->findOrFail($lockedBorrowing->item_id);

                $dueDate = Carbon::parse($lockedBorrowing->due_date)->startOfDay();
                $daysLate = $returnDate->greaterThan($dueDate) ? $dueDate->diffInDays($returnDate) : 0;
                $lateFine = $daysLate * Borrowing::DAILY_FINE_RATE * $lockedBorrowing->quantity;
                $damageFine = (int) ($validated['damage_fine'] ?? 0);
                $totalFine = $lateFine + $damageFine;

                $restoredAvailable = min(
                    $lockedItem->stock_total,
                    $lockedItem->stock_available + $lockedBorrowing->quantity
                );

                $itemUpdates = ['stock_available' => $restoredAvailable];
                if ($request->boolean('update_item_condition')) {
                    $itemUpdates['condition'] = $validated['return_condition'];
                }
                $lockedItem->update($itemUpdates);

                $lockedBorrowing->update([
                    'status' => 'returned',
                    'return_date' => $returnDate->toDateString(),
                    'return_condition' => $validated['return_condition'],
                    'return_notes' => $validated['return_notes'] ?? null,
                    'fine_amount' => $totalFine,
                    'returned_by' => $request->user()->id,
                    'returned_at' => now(),
                ]);

                return $lockedBorrowing->fresh([
                    'user:id,name,email,department,phone',
                    'item:id,code,name,location,condition,category_id',
                    'item.category:id,name',
                    'approver:id,name',
                    'returner:id,name',
                ]);
            });

            return response()->json([
                'message' => 'Pengembalian barang berhasil dicatat dan stok telah dipulihkan.',
                'data' => $updated,
            ]);
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getStatusCode());
        }
    }

    public function cancel(Request $request, Borrowing $borrowing): JsonResponse
    {
        $user = $request->user();
        if (! $user->isAdmin() && $borrowing->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if ($borrowing->status !== 'pending') {
            return response()->json([
                'message' => 'Hanya pengajuan berstatus menunggu yang dapat dibatalkan.',
            ], 422);
        }

        $borrowing->update([
            'status' => 'cancelled',
        ]);

        return response()->json([
            'message' => 'Pengajuan peminjaman dibatalkan.',
            'data' => $borrowing->fresh(['item:id,code,name']),
        ]);
    }
}
