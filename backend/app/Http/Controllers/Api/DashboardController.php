<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Borrowing;
use App\Models\Category;
use App\Models\Item;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = Carbon::today()->toDateString();

        if ($user->isAdmin()) {
            $stats = [
                'total_items' => Item::count(),
                'active_items' => Item::where('is_active', true)->count(),
                'total_stock_units' => (int) Item::sum('stock_total'),
                'available_stock_units' => (int) Item::where('is_active', true)->sum('stock_available'),
                'total_categories' => Category::count(),
                'total_borrowers' => User::where('role', 'peminjam')->count(),
                'pending_count' => Borrowing::where('status', 'pending')->count(),
                'active_borrowed_count' => Borrowing::where('status', 'borrowed')->count(),
                'overdue_count' => Borrowing::where('status', 'borrowed')
                    ->whereDate('due_date', '<', $today)
                    ->count(),
                'returned_count' => Borrowing::where('status', 'returned')->count(),
                'total_fines_collected' => (int) Borrowing::where('status', 'returned')->sum('fine_amount'),
            ];

            $recentBorrowings = Borrowing::with(['user:id,name,email,department', 'item:id,code,name,category_id', 'item.category:id,name'])
                ->latest()
                ->limit(6)
                ->get();

            $overdueBorrowings = Borrowing::with(['user:id,name,email,phone,department', 'item:id,code,name'])
                ->where('status', 'borrowed')
                ->whereDate('due_date', '<', $today)
                ->orderBy('due_date')
                ->limit(6)
                ->get();

            $categoryBreakdown = Category::withCount('items')
                ->withSum('items', 'stock_total')
                ->withSum('items', 'stock_available')
                ->orderBy('name')
                ->get();

            return response()->json([
                'role' => 'admin',
                'stats' => $stats,
                'recent_borrowings' => $recentBorrowings,
                'overdue_borrowings' => $overdueBorrowings,
                'category_breakdown' => $categoryBreakdown,
            ]);
        }

        $myQuery = Borrowing::where('user_id', $user->id);

        $stats = [
            'my_pending_count' => (clone $myQuery)->where('status', 'pending')->count(),
            'my_borrowed_count' => (clone $myQuery)->where('status', 'borrowed')->count(),
            'my_overdue_count' => (clone $myQuery)->where('status', 'borrowed')
                ->whereDate('due_date', '<', $today)
                ->count(),
            'my_returned_count' => (clone $myQuery)->where('status', 'returned')->count(),
            'my_total_fines' => (int) (clone $myQuery)->where('status', 'returned')->sum('fine_amount'),
            'available_catalog_count' => Item::where('is_active', true)->where('stock_available', '>', 0)->count(),
        ];

        $recentBorrowings = Borrowing::with(['item:id,code,name,location,category_id,image_path', 'item.category:id,name'])
            ->where('user_id', $user->id)
            ->latest()
            ->limit(6)
            ->get();

        $availableItems = Item::with('category:id,name')
            ->where('is_active', true)
            ->where('stock_available', '>', 0)
            ->where('condition', '!=', 'rusak_berat')
            ->orderByDesc('stock_available')
            ->limit(6)
            ->get();

        return response()->json([
            'role' => 'peminjam',
            'stats' => $stats,
            'recent_borrowings' => $recentBorrowings,
            'available_items' => $availableItems,
        ]);
    }
}
