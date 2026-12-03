<?php

namespace Database\Seeders;

use App\Models\Batch;
use App\Models\Client;
use App\Models\Departure;
use App\Models\Entry;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\DepartureService;
use App\Services\EntryService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ThesisTransactionsSeeder extends Seeder
{
    private const NOTE = 'Datos demostrativos para el dashboard de tesis.';

    public function run(): void
    {
        if (Entry::where('notes', self::NOTE)->exists()) {
            $this->normalizeDemoDocuments();
            $this->command->info('Movimientos de tesis ya cargados; no se generaron duplicados.');

            return;
        }

        $user = User::where('email', 'superadmin@drogueria.com')->firstOrFail();
        Auth::login($user);

        DB::transaction(function () {
            $this->assignDemoPrices();
            $this->createEntries();
            $this->createDepartures();
        });

        Auth::logout();
        $this->command->info('Dashboard alimentado con 10 ingresos, 24 salidas y sus movimientos Kardex.');
    }

    private function normalizeDemoDocuments(): void
    {
        $series = [
            'Droguería Tobal' => 'F001',
            'Laboratorio Markos' => 'F002',
            'Laboratorio Roxfarma' => 'F003',
        ];
        $counters = array_fill_keys(array_values($series), 1);

        Entry::with('laboratory')
            ->where('notes', self::NOTE)
            ->orderBy('entry_date')
            ->get()
            ->each(function (Entry $entry) use ($series, &$counters) {
                $documentSeries = $series[$entry->laboratory->name] ?? 'F004';
                $entry->update([
                    'invoice_number' => sprintf('%s-%08d', $documentSeries, $counters[$documentSeries]++),
                ]);
            });
    }

    private function assignDemoPrices(): void
    {
        Product::whereHas('laboratory', fn ($query) => $query->whereIn('name', [
            'Droguería Tobal',
            'Laboratorio Markos',
            'Laboratorio Roxfarma',
        ]))
            ->orderBy('id')
            ->get()
            ->each(function (Product $product, int $index) {
                $purchasePrice = 6 + (($index % 12) * 1.75);
                $product->update([
                    'purchase_price' => $purchasePrice,
                    'sale_price' => round($purchasePrice * 1.42, 2),
                    'min_stock' => 15 + (($index % 4) * 5),
                ]);
            });
    }

    private function createEntries(): void
    {
        /** @var EntryService $service */
        $service = app(EntryService::class);
        $laboratories = Laboratory::whereIn('name', [
            'Droguería Tobal',
            'Laboratorio Markos',
            'Laboratorio Roxfarma',
        ])->orderBy('id')->get();

        $dates = [
            Carbon::today()->subMonths(5)->startOfMonth()->addDays(7),
            Carbon::today()->subMonths(4)->startOfMonth()->addDays(11),
            Carbon::today()->subMonths(3)->startOfMonth()->addDays(8),
            Carbon::today()->subMonths(2)->startOfMonth()->addDays(13),
            Carbon::today()->subMonth()->startOfMonth()->addDays(9),
            Carbon::today()->subDays(26),
            Carbon::today()->subDays(19),
            Carbon::today()->subDays(12),
            Carbon::today()->subDays(6),
            Carbon::today()->subDays(2),
        ];

        foreach ($dates as $entryIndex => $date) {
            $laboratory = $laboratories[$entryIndex % $laboratories->count()];
            $products = Product::where('laboratory_id', $laboratory->id)
                ->orderBy('id')
                ->get()
                ->slice(($entryIndex * 5) % max(1, Product::where('laboratory_id', $laboratory->id)->count()))
                ->take(5);

            if ($products->count() < 5) {
                $products = Product::where('laboratory_id', $laboratory->id)
                    ->orderBy('id')
                    ->limit(5)
                    ->get();
            }

            $details = $products->values()->map(function (Product $product, int $detailIndex) use ($entryIndex, $date) {
                $expirationDays = match ($detailIndex) {
                    0 => 10 + $entryIndex,
                    1 => 21 + $entryIndex,
                    2 => 48 + ($entryIndex * 2),
                    3 => 90 + ($entryIndex * 5),
                    default => 210 + ($entryIndex * 7),
                };

                return [
                    'product_id' => $product->id,
                    'batch_number' => sprintf('TES-%02d-%03d', $entryIndex + 1, $detailIndex + 1),
                    'manufacturing_date' => $date->copy()->subMonths(3)->format('Y-m-d'),
                    'expiration_date' => Carbon::today()->addDays($expirationDays)->format('Y-m-d'),
                    'quantity' => 75 + ($detailIndex * 15) + ($entryIndex * 3),
                    'unit_price' => (float) $product->purchase_price,
                ];
            })->all();

            $entry = $service->create([
                'laboratory_id' => $laboratory->id,
                'invoice_number' => sprintf('F%03d-%08d', ($entryIndex % 3) + 1, intdiv($entryIndex, 3) + 1),
                'entry_date' => $date->format('Y-m-d'),
                'notes' => self::NOTE,
                'details' => $details,
            ]);

            $service->confirm($entry);
            $this->backdateEntry($entry->fresh(), $date);
        }
    }

    private function createDepartures(): void
    {
        /** @var DepartureService $service */
        $service = app(DepartureService::class);
        $clients = Client::orderBy('name')->pluck('name')->values();

        $dates = collect();
        for ($monthsAgo = 5; $monthsAgo >= 0; $monthsAgo--) {
            foreach ([5, 12, 19, 25] as $day) {
                $date = Carbon::today()->subMonths($monthsAgo)->startOfMonth()->addDays($day - 1);
                if ($date->lessThanOrEqualTo(Carbon::today())) {
                    $dates->push($date);
                }
            }
        }

        $batches = Batch::where('batch_number', 'like', 'TES-%')
            ->where('status', 'active')
            ->with('product')
            ->orderBy('id')
            ->get();

        foreach ($dates->take(24)->values() as $departureIndex => $date) {
            $selected = collect(range(0, 2))->map(function (int $offset) use ($batches, $departureIndex) {
                return $batches[($departureIndex * 3 + $offset) % $batches->count()];
            });

            $details = $selected->map(function (Batch $batch, int $detailIndex) use ($departureIndex) {
                return [
                    'product_id' => $batch->product_id,
                    'batch_id' => $batch->id,
                    'quantity' => 4 + (($departureIndex + $detailIndex) % 9),
                    'unit_price' => (float) $batch->product->sale_price,
                ];
            })->all();

            $departureType = $departureIndex > 0 && $departureIndex % 11 === 0
                ? 'loss'
                : ($departureIndex > 0 && $departureIndex % 7 === 0 ? 'transfer' : 'sale');

            $departure = $service->create([
                'customer_name' => $clients[$departureIndex % $clients->count()],
                'customer_document_type' => 'ruc',
                'departure_type' => $departureType,
                'departure_date' => $date->format('Y-m-d'),
                'notes' => self::NOTE,
                'details' => $details,
            ]);

            $service->confirm($departure);
            $this->backdateDeparture($departure->fresh(), $date);
        }
    }

    private function backdateEntry(Entry $entry, Carbon $date): void
    {
        $timestamp = $date->copy()->setTime(9, 15);
        $entry->timestamps = false;
        $entry->forceFill(['created_at' => $timestamp, 'updated_at' => $timestamp])->saveQuietly();
        StockMovement::where('reference', $entry->entry_number)
            ->update(['moved_at' => $timestamp, 'created_at' => $timestamp, 'updated_at' => $timestamp]);
    }

    private function backdateDeparture(Departure $departure, Carbon $date): void
    {
        $timestamp = $date->copy()->setTime(15, 30);
        $departure->timestamps = false;
        $departure->forceFill(['created_at' => $timestamp, 'updated_at' => $timestamp])->saveQuietly();
        StockMovement::where('reference', $departure->departure_number)
            ->update(['moved_at' => $timestamp, 'created_at' => $timestamp, 'updated_at' => $timestamp]);
    }
}
