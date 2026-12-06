<?php

namespace Database\Seeders;

use App\Models\Borrowing;
use App\Models\Category;
use App\Models\Item;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@pinjam.test'],
            [
                'name' => 'Administrator Inventaris',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'department' => 'Manajemen Aset & Logistik',
                'phone' => '081234567890',
                'is_active' => true,
            ]
        );

        $budi = User::updateOrCreate(
            ['email' => 'budi@pinjam.test'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password'),
                'role' => 'peminjam',
                'department' => 'Divisi Multimedia & IT',
                'phone' => '081298765432',
                'is_active' => true,
            ]
        );

        $siti = User::updateOrCreate(
            ['email' => 'siti@pinjam.test'],
            [
                'name' => 'Siti Rahmawati',
                'password' => Hash::make('password'),
                'role' => 'peminjam',
                'department' => 'Himpunan Mahasiswa',
                'phone' => '081355551234',
                'is_active' => true,
            ]
        );

        $categoriesData = [
            [
                'name' => 'Elektronik & Multimedia',
                'slug' => 'elektronik-multimedia',
                'description' => 'Proyektor, kamera, mikrofon, dan perangkat presentasi.',
            ],
            [
                'name' => 'Perlengkapan Acara',
                'slug' => 'perlengkapan-acara',
                'description' => 'Sound system portable, meja lipat, tenda, dan kebutuhan event.',
            ],
            [
                'name' => 'Peralatan Lab & Bengkel',
                'slug' => 'peralatan-lab-bengkel',
                'description' => 'Multimeter, solder station, toolkit, dan alat ukur presisi.',
            ],
            [
                'name' => 'Komputer & Jaringan',
                'slug' => 'komputer-jaringan',
                'description' => 'Laptop operasional, router portable, kabel LAN, dan switch.',
            ],
            [
                'name' => 'Olahraga & Outdoor',
                'slug' => 'olahraga-outdoor',
                'description' => 'Tenda camping, HT walkie-talkie, dan perlengkapan kegiatan luar ruang.',
            ],
        ];

        $categories = [];
        foreach ($categoriesData as $cat) {
            $categories[$cat['slug']] = Category::updateOrCreate(
                ['slug' => $cat['slug']],
                $cat
            );
        }

        $itemsData = [
            [
                'category_id' => $categories['elektronik-multimedia']->id,
                'code' => 'BRG-001',
                'name' => 'Proyektor Epson EB-X500',
                'description' => 'Proyektor XGA 3600 Lumens lengkap dengan kabel HDMI & tas.',
                'stock_total' => 5,
                'stock_available' => 4,
                'condition' => 'baik',
                'location' => 'Gudang Utama - Rak A1',
            ],
            [
                'category_id' => $categories['elektronik-multimedia']->id,
                'code' => 'BRG-002',
                'name' => 'Kamera Mirrorless Sony A6400',
                'description' => 'Kit lensa 16-50mm, 2 baterai cadangan, dan memory card 64GB.',
                'stock_total' => 3,
                'stock_available' => 2,
                'condition' => 'baik',
                'location' => 'Lemari Kaca Studio - S2',
            ],
            [
                'category_id' => $categories['elektronik-multimedia']->id,
                'code' => 'BRG-003',
                'name' => 'Mic Wireless Dual Sennheiser',
                'description' => 'Set 2 mikrofon wireless handheld dengan receiver UHF.',
                'stock_total' => 4,
                'stock_available' => 4,
                'condition' => 'baik',
                'location' => 'Gudang Audio - Rak B2',
            ],
            [
                'category_id' => $categories['perlengkapan-acara']->id,
                'code' => 'BRG-004',
                'name' => 'Speaker Aktif Portable 15 Inch',
                'description' => 'Speaker portable bluetooth + stand tripod untuk aula dan seminar.',
                'stock_total' => 4,
                'stock_available' => 3,
                'condition' => 'baik',
                'location' => 'Gudang Audio - Lantai 1',
            ],
            [
                'category_id' => $categories['perlengkapan-acara']->id,
                'code' => 'BRG-005',
                'name' => 'Meja Lipat Event 180cm',
                'description' => 'Meja lipat HPL rangka besi untuk registrasi & stand pameran.',
                'stock_total' => 12,
                'stock_available' => 12,
                'condition' => 'baik',
                'location' => 'Gudang Logistik - Area C',
            ],
            [
                'category_id' => $categories['peralatan-lab-bengkel']->id,
                'code' => 'BRG-006',
                'name' => 'Multimeter Digital Fluke 117',
                'description' => 'Alat ukur tegangan/arus presisi dengan probe dan tas pelindung.',
                'stock_total' => 6,
                'stock_available' => 6,
                'condition' => 'baik',
                'location' => 'Lab Elektronika - Laci 3',
            ],
            [
                'category_id' => $categories['peralatan-lab-bengkel']->id,
                'code' => 'BRG-007',
                'name' => 'Bor Cordless Bosch 18V',
                'description' => 'Bor baterai dengan 2 unit baterai Li-Ion dan set mata bor.',
                'stock_total' => 3,
                'stock_available' => 3,
                'condition' => 'rusak_ringan',
                'location' => 'Bengkel Sarpras - Rak D1',
            ],
            [
                'category_id' => $categories['komputer-jaringan']->id,
                'code' => 'BRG-008',
                'name' => 'Laptop Operasional ThinkPad L14',
                'description' => 'Intel Core i5, RAM 16GB, SSD 512GB untuk kegiatan seminar/ujian.',
                'stock_total' => 8,
                'stock_available' => 8,
                'condition' => 'baik',
                'location' => 'Ruang IT - Lemari A',
            ],
            [
                'category_id' => $categories['komputer-jaringan']->id,
                'code' => 'BRG-009',
                'name' => 'Crimping Tool & LAN Tester Kit',
                'description' => 'Paket instalasi jaringan LAN lengkap dengan tas perkakas.',
                'stock_total' => 5,
                'stock_available' => 5,
                'condition' => 'baik',
                'location' => 'Ruang IT - Rak B3',
            ],
            [
                'category_id' => $categories['olahraga-outdoor']->id,
                'code' => 'BRG-010',
                'name' => 'Handy Talky Baofeng UV-5R (Set 4 Unit)',
                'description' => 'Paket 4 unit HT beserta charger dock dan earpiece panitia.',
                'stock_total' => 5,
                'stock_available' => 5,
                'condition' => 'baik',
                'location' => 'Gudang Logistik - Rak E2',
            ],
        ];

        $items = [];
        foreach ($itemsData as $itemData) {
            $items[$itemData['code']] = Item::updateOrCreate(
                ['code' => $itemData['code']],
                $itemData
            );
        }

        if (Borrowing::count() === 0) {
            $today = Carbon::today();

            // 1. Sedang dipinjam (normal)
            Borrowing::create([
                'borrow_code' => 'PJM-'.$today->format('Ymd').'-0001',
                'user_id' => $budi->id,
                'item_id' => $items['BRG-001']->id,
                'quantity' => 1,
                'borrow_date' => $today->copy()->subDays(1)->toDateString(),
                'due_date' => $today->copy()->addDays(2)->toDateString(),
                'status' => 'borrowed',
                'purpose' => 'Presentasi Workshop UI/UX di Ruang Auditorium',
                'admin_notes' => 'Disetujui, harap jaga kabel HDMI.',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDay(),
            ]);

            // 2. Sedang dipinjam & melewati tenggat (overdue 2 hari -> denda estimasi Rp 10.000)
            Borrowing::create([
                'borrow_code' => 'PJM-'.$today->copy()->subDays(5)->format('Ymd').'-0002',
                'user_id' => $siti->id,
                'item_id' => $items['BRG-002']->id,
                'quantity' => 1,
                'borrow_date' => $today->copy()->subDays(5)->toDateString(),
                'due_date' => $today->copy()->subDays(2)->toDateString(),
                'status' => 'borrowed',
                'purpose' => 'Dokumentasi kegiatan bakti sosial himpunan',
                'admin_notes' => 'Disetujui untuk 3 hari pemakaian.',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(5),
            ]);

            // 3. Sedang dipinjam (normal)
            Borrowing::create([
                'borrow_code' => 'PJM-'.$today->format('Ymd').'-0003',
                'user_id' => $siti->id,
                'item_id' => $items['BRG-004']->id,
                'quantity' => 1,
                'borrow_date' => $today->toDateString(),
                'due_date' => $today->copy()->addDays(3)->toDateString(),
                'status' => 'borrowed',
                'purpose' => 'Acara penyambutan mahasiswa baru',
                'admin_notes' => 'Stand speaker disertakan.',
                'approved_by' => $admin->id,
                'approved_at' => now()->subHours(3),
            ]);

            // 4. Menunggu persetujuan (pending)
            Borrowing::create([
                'borrow_code' => 'PJM-'.$today->format('Ymd').'-0004',
                'user_id' => $budi->id,
                'item_id' => $items['BRG-008']->id,
                'quantity' => 2,
                'borrow_date' => $today->copy()->addDay()->toDateString(),
                'due_date' => $today->copy()->addDays(4)->toDateString(),
                'status' => 'pending',
                'purpose' => 'Pelatihan Laravel & React untuk tim magang',
            ]);

            // 5. Sudah dikembalikan (returned)
            Borrowing::create([
                'borrow_code' => 'PJM-'.$today->copy()->subDays(10)->format('Ymd').'-0005',
                'user_id' => $budi->id,
                'item_id' => $items['BRG-003']->id,
                'quantity' => 1,
                'borrow_date' => $today->copy()->subDays(10)->toDateString(),
                'due_date' => $today->copy()->subDays(8)->toDateString(),
                'return_date' => $today->copy()->subDays(8)->toDateString(),
                'status' => 'returned',
                'purpose' => 'Rapat evaluasi bulanan divisi',
                'admin_notes' => 'Disetujui.',
                'return_condition' => 'baik',
                'return_notes' => 'Semua unit kembali lengkap & bersih.',
                'fine_amount' => 0,
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(10),
                'returned_by' => $admin->id,
                'returned_at' => now()->subDays(8),
            ]);
        }
    }
}
