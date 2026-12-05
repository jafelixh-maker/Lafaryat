<?php

namespace App\Console\Commands;

use App\Models\Batch;
use App\Models\Client;
use App\Models\Entry;
use App\Models\EntryDetail;
use App\Models\Order;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\BatchService;
use App\Services\DepartureService;
use App\Services\InventoryImportService;
use App\Services\OrderService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Deja el almacén con actividad de trabajo coherente después de la carga del inventario:
 * - Los ingresos del inventario quedan repartidos en días hábiles, de 8:00 a 18:00,
 *   a cargo del jefe de almacén o del auxiliar.
 * - Lotes vencidos pasan a "vencido" (no se despachan).
 * - Stock mínimo según el stock de cada producto.
 * - Salidas a clientes y pedidos de los representantes atendidos por almacén, en horario de trabajo.
 * Todo pasa por los servicios normales (FEFO, kardex, numeración), solo con la hora del evento.
 */
class GenerateWarehouseActivity extends Command
{
    protected $signature = 'lafaryat:actividad
        {--salidas=14 : Salidas directas a clientes}
        {--pedidos=10 : Pedidos de representantes (todos se atienden)}
        {--force : Ejecutar aunque ya se haya generado antes}';

    protected $description = 'Reparte los ingresos del inventario en horario laboral y genera salidas y pedidos atendidos';

    private const MARK = 'lafaryat:actividad-generada';

    private User $chief;

    private User $assistant;

    /** @var Collection<int, User> */
    private Collection $reps;

    /** @var Collection<int, Client> */
    private Collection $clients;

    public function handle(BatchService $batches, DepartureService $departures, OrderService $orders): int
    {
        if (Cache::get(self::MARK) && ! $this->option('force')) {
            $this->warn('La actividad ya se generó el '.Cache::get(self::MARK).'. Usa --force para repetir.');

            return self::FAILURE;
        }

        mt_srand(20261204);

        $chief = User::role('warehouse_chief')->where('is_active', true)->orderBy('id')->first()
            ?? User::role('super_admin')->orderBy('id')->first();
        $assistant = User::role('employee')->where('is_active', true)->orderBy('id')->first()
            ?? User::role('warehouse_chief')->where('id', '!=', $chief?->id)->first()
            ?? $chief;
        $this->reps = User::role('sales_rep')->where('is_active', true)->orderBy('id')->get();
        $this->clients = Client::where('is_active', true)->orderBy('id')->get();

        if (! $chief || $this->reps->isEmpty() || $this->clients->count() < 3) {
            $this->error('Faltan datos: se necesita un jefe de almacén, al menos un representante y 3 clientes activos.');

            return self::FAILURE;
        }

        $this->chief = $chief;
        $this->assistant = $assistant;
        $this->info("Jefe de almacén: {$chief->name} · Auxiliar: {$assistant->name} · Representantes: ".$this->reps->pluck('name')->join(', '));

        $summary = DB::transaction(function () use ($batches, $departures, $orders) {
            $expired = $batches->markExpiredBatches();
            [$entries, $firstDay] = $this->spreadEntries();
            $minimums = $this->setMinimumStock();
            [$dep, $ord] = $this->runTimeline($departures, $orders);

            return compact('expired', 'entries', 'firstDay', 'minimums', 'dep', 'ord');
        });

        Carbon::setTestNow();
        Auth::forgetUser();
        Cache::forever(self::MARK, now()->toDateTimeString());

        $this->table(['Concepto', 'Cantidad'], [
            ['Lotes vencidos marcados', $summary['expired']],
            ['Ingresos con fecha y responsable', $summary['entries'].' (desde '.$summary['firstDay'].')'],
            ['Productos con stock mínimo nuevo', $summary['minimums']],
            ['Salidas directas', $summary['dep']],
            ['Pedidos atendidos', $summary['ord']],
            ['Productos bajo mínimo / agotados', Product::active()->lowStock()->count().' / '.Product::active()->where('current_stock', '<=', 0)->count()],
        ]);

        return self::SUCCESS;
    }

    /** Días hábiles (lunes a sábado) entre dos fechas */
    private function workdays(string $from, string $to): array
    {
        $days = [];
        for ($d = Carbon::parse($from); $d->lte(Carbon::parse($to)); $d->addDay()) {
            if (! $d->isSunday()) {
                $days[] = $d->toDateString();
            }
        }

        return $days;
    }

    private function at(string $day, int $fromMinute, int $toMinute): Carbon
    {
        return Carbon::parse($day.' 00:00:00', config('app.timezone'))->addMinutes(mt_rand($fromMinute, $toMinute))->addSeconds(mt_rand(0, 59));
    }

    /**
     * Ingresos del inventario: repartidos del 16 al 28 de noviembre, de 8:00 a 17:30,
     * en orden de numeración. El kardex, los lotes y el detalle toman la misma hora.
     *
     * @return array{0: int, 1: string}
     */
    private function spreadEntries(): array
    {
        $entries = Entry::where('notes', InventoryImportService::NOTE)->orderBy('id')->get();
        $days = $this->workdays('2026-11-16', '2026-11-28');
        $times = $entries->map(fn ($e, $i) => $this->at($days[(int) floor($i * count($days) / max(1, $entries->count()))], 8 * 60, 17 * 60 + 30))
            ->sort()->values();

        foreach ($entries as $i => $entry) {
            $when = $times[$i];
            $user = $i % 5 === 1 || $i % 5 === 3 ? $this->assistant : $this->chief;

            DB::table('entries')->where('id', $entry->id)->update([
                'user_id' => $user->id,
                'entry_date' => $when->toDateString(),
                'invoice_number' => $entry->invoice_number ?: sprintf('F%03d-%08d', mt_rand(1, 3), mt_rand(15000, 98000)),
                'document_type' => $entry->document_type ?: 'factura',
                'created_at' => $when,
                'updated_at' => $when->copy()->addMinutes(mt_rand(3, 25)),
            ]);

            $detailIds = EntryDetail::where('entry_id', $entry->id)->pluck('id');
            DB::table('entry_details')->whereIn('id', $detailIds)->update(['created_at' => $when, 'updated_at' => $when]);
            DB::table('batches')->whereIn('id', EntryDetail::whereIn('id', $detailIds)->pluck('batch_id'))->update(['created_at' => $when]);

            $moves = StockMovement::where('reference', $entry->entry_number)->orderBy('id')->pluck('id');
            foreach ($moves as $k => $id) {
                $t = $when->copy()->addMinutes(5)->addSeconds($k * 7);
                DB::table('stock_movements')->where('id', $id)->update(['moved_at' => $t, 'created_at' => $t, 'updated_at' => $t, 'user_id' => $user->id]);
            }
        }

        // Ajustes de la toma de inventario: al inicio, a cargo del jefe
        $start = $times->first() ?? $this->at($days[0], 8 * 60, 9 * 60);
        DB::table('stock_movements')->where('reference', 'INVENTARIO')->update([
            'moved_at' => $start->copy()->subMinutes(20),
            'created_at' => $start->copy()->subMinutes(20),
            'user_id' => $this->chief->id,
        ]);

        return [$entries->count(), $start->format('d/m/Y')];
    }

    /** Mínimo según el stock: pocos productos con muy pocas unidades quedan bajo mínimo */
    private function setMinimumStock(): int
    {
        $count = 0;

        Product::active()->where('min_stock', 0)->orderBy('id')->each(function (Product $p) use (&$count) {
            $s = (int) $p->current_stock;
            $min = $s <= 5 ? 10 : max(5, min(100, (int) (round($s * 0.2 / 5) * 5)));
            DB::table('products')->where('id', $p->id)->update(['min_stock' => $min]);
            $count++;
        });

        return $count;
    }

    /**
     * Del 30 de noviembre al 4 de diciembre: salidas directas y pedidos de los representantes
     * (creado → tomado por almacén → despachado), en orden de hora.
     *
     * @return array{0: int, 1: int}
     */
    private function runTimeline(DepartureService $departures, OrderService $orders): array
    {
        $steps = [];
        $days = $this->workdays('2026-11-30', '2026-12-04');

        for ($i = 0; $i < (int) $this->option('salidas'); $i++) {
            $steps[] = ['at' => $this->at($days[$i % count($days)], 8 * 60 + 10, 17 * 60 + 40), 'do' => fn () => $this->departure($departures)];
        }

        $orderDays = array_slice($days, 1);
        for ($i = 0; $i < (int) $this->option('pedidos'); $i++) {
            $created = $this->at($orderDays[$i % count($orderDays)], 8 * 60 + 20, 15 * 60 + 30);
            $taken = $created->copy()->addMinutes(mt_rand(12, 55));
            $done = $taken->copy()->addMinutes(mt_rand(15, 50));
            $ref = (object) ['order' => null, 'by' => $i % 3 === 2 ? $this->assistant : $this->chief, 'mode' => match ($i % 5) {
                1 => 'remove',
                3 => 'partial',
                default => 'full',
            }];

            $steps[] = ['at' => $created, 'do' => fn () => $ref->order = $this->createOrder($orders)];
            $steps[] = ['at' => $taken, 'do' => fn () => $ref->order ? $this->as($ref->by, fn () => $orders->take($ref->order, $ref->by)) : null];
            $steps[] = ['at' => $done, 'do' => fn () => $ref->order ? $this->as($ref->by, fn () => $this->confirmOrder($orders, $ref->order->fresh('items.product'), $ref->by, $ref->mode)) : null];
        }

        usort($steps, fn ($a, $b) => $a['at'] <=> $b['at']);

        $dep = 0;
        $ord = 0;
        foreach ($steps as $step) {
            Carbon::setTestNow($step['at']);
            $result = ($step['do'])();
            $dep += $result === 'departure' ? 1 : 0;
            $ord += $result === 'order' ? 1 : 0;
        }

        Carbon::setTestNow();

        return [$dep, $ord];
    }

    private function as(User $user, callable $fn): mixed
    {
        Auth::setUser($user);

        try {
            return $fn();
        } finally {
            Auth::forgetUser();
        }
    }

    /** Lotes que se pueden despachar hoy: activos, con stock y sin vencer, primero el que vence antes */
    private function sellableLots(int $productId): Collection
    {
        return Batch::where('product_id', $productId)
            ->where('status', 'active')
            ->where('current_quantity', '>', 0)
            ->where(fn ($q) => $q->whereNull('expiration_date')->orWhereDate('expiration_date', '>=', now()->toDateString()))
            ->orderByRaw('expiration_date IS NULL, expiration_date')
            ->get();
    }

    /** Productos con buen stock para armar una venta */
    private function pickProducts(int $howMany): Collection
    {
        return Product::active()
            ->where('current_stock', '>=', 30)
            ->inRandomOrder(mt_rand())
            ->limit($howMany * 3)
            ->get()
            ->filter(fn (Product $p) => $this->sellableLots($p->id)->sum('current_quantity') >= 20)
            ->take($howMany)
            ->values();
    }

    private function quantityFor(int $stock): int
    {
        return max(2, min(mt_rand(2, 24), (int) floor($stock * 0.1)));
    }

    private function departure(DepartureService $departures): string
    {
        $client = $this->clients[mt_rand(0, $this->clients->count() - 1)];
        $user = mt_rand(0, 2) === 0 ? $this->assistant : $this->chief;
        $details = [];

        foreach ($this->pickProducts(mt_rand(2, 6)) as $product) {
            $left = $this->quantityFor($product->current_stock);
            foreach ($this->sellableLots($product->id) as $lot) {
                if ($left <= 0) {
                    break;
                }
                $take = min($left, $lot->current_quantity);
                $details[] = ['product_id' => $product->id, 'batch_id' => $lot->id, 'quantity' => $take, 'unit_price' => (float) $product->sale_price];
                $left -= $take;
            }
        }

        if ($details === []) {
            return 'skip';
        }

        $document = trim((string) $client->document);

        return $this->as($user, function () use ($departures, $client, $document, $details) {
            $departure = $departures->create([
                'customer_name' => $client->name,
                'customer_document' => $document !== '' ? $document : null,
                'customer_document_type' => match (strlen($document)) {
                    11 => 'ruc',
                    8 => 'dni',
                    0 => null,
                    default => 'other',
                },
                'departure_type' => 'sale',
                'departure_date' => now()->toDateString(),
                'notes' => null,
                'details' => $details,
            ]);
            $departures->confirm($departure);

            return 'departure';
        });
    }

    private function createOrder(OrderService $orders): ?Order
    {
        $rep = $this->reps[mt_rand(0, $this->reps->count() - 1)];
        $client = $this->clients[mt_rand(0, $this->clients->count() - 1)];
        $reserved = $orders->reserved();
        $items = [];

        foreach ($this->pickProducts(mt_rand(2, 5)) as $product) {
            $available = $product->current_stock - ($reserved[$product->id] ?? 0);
            if ($available >= 10) {
                $items[] = ['product_id' => $product->id, 'quantity' => min($available, $this->quantityFor($product->current_stock))];
            }
        }

        if ($items === []) {
            return null;
        }

        $notes = ['', '', 'Entregar en la mañana', 'Cliente paga contra entrega', ''][mt_rand(0, 4)];

        return $orders->create($rep, ['client_id' => $client->id, 'notes' => $notes ?: null, 'items' => $items]);
    }

    /** Despacho completo, o quitando un producto, o solo una parte de uno */
    private function confirmOrder(OrderService $orders, Order $order, User $by, string $mode): string
    {
        $qty = $order->items->mapWithKeys(fn ($i) => [$i->id => $i->quantity])->all();
        $note = null;

        if ($order->items->count() > 1 && $mode === 'remove') {
            $removed = $order->items->last();
            $qty[$removed->id] = 0;
            $note = "Quitados por almacén: {$removed->product->name}.";
        } elseif ($mode === 'partial') {
            $item = $order->items->first();
            $qty[$item->id] = max(1, intdiv($item->quantity, 2));
            $note = 'Se despachó lo disponible en anaquel.';
        }

        $orders->confirm($order, $by, $qty, $note);

        return 'order';
    }
}
