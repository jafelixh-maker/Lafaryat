<?php

namespace App\Services;

use App\Exceptions\BusinessRuleException;
use App\Models\Batch;
use App\Models\Category;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

/**
 * Toma de inventario desde el Excel "stock x laboratorio"
 * (columnas: nitem | proveedor | producto | detalle | vence | Lote | saldos).
 *
 * El Excel es el stock físico de hoy. Se respeta todo el historial de salidas:
 * - Lote que ya existe en el sistema → se ajusta a la cantidad del Excel (kardex: ajuste).
 * - Lote nuevo → entra con un ingreso confirmado por laboratorio (kardex: ingreso).
 * - Lote de un producto del Excel que no figura en él → se ajusta a 0.
 * - Productos que no están en el Excel no se tocan.
 * Se puede volver a ejecutar: si nada cambió, no hace nada.
 */
class InventoryImportService
{
    public const NOTE = 'Inventario físico (Excel stock x laboratorio)';

    public const NO_LOT = 'S/L';

    /**
     * Datos públicos encontrados en la web (SUNAT / DIGEMID / directorios de empresas).
     * Clave: palabra que identifica al proveedor en el Excel.
     *
     * @var array<string, array{ruc?: string, address?: string}>
     */
    private const KNOWN_LABS = [
        'MARKOS' => ['ruc' => '20100677661', 'address' => 'Av. Separadora Industrial 531, Urb. Los Álamos de Salamanca, Ate, Lima'],
        'TOBAL' => ['ruc' => '20536926306'],
        'ROXFARMA' => ['ruc' => '20101348203', 'address' => 'Los Olivos, Lima'],
        'DELFARMA' => ['ruc' => '20505550111', 'address' => 'Lurín, Lima'],
        'DIMEXA' => ['ruc' => '20100220700', 'address' => 'Paucarpata, Arequipa'],
        'ALCIMAR' => ['ruc' => '20515631829'],
        'DROGUERIA PERU' => ['ruc' => '20271470381'],
        'BIOS PERU' => ['ruc' => '20420563168'],
        'SEBAL' => [],
        'ALFARO' => [],
        'LAS AMERICAS' => [],
        'LAGOMEDICA' => [],
        'NORDIC' => [],
        'FARMASUR' => [],
        'DICAR' => [],
        'CAFERMA' => [],
        'MEDICAL STORE' => [],
        'DROGUERIAS UNIDAS' => [],
        'COBEFAR' => [],
    ];

    /** @var array<string, mixed> */
    private array $report = [];

    public function __construct(private EntryService $entries)
    {
    }

    /**
     * Lee el Excel y aplica el inventario. Con $dryRun todo se revierte
     * y solo se devuelve el resumen de lo que haría.
     *
     * @return array<string, mixed>
     */
    public function run(string $path, User $user, bool $dryRun = false): array
    {
        $rows = $this->read($path);

        if ($rows === []) {
            throw new BusinessRuleException('El archivo no tiene filas de inventario. Revisa que sea el Excel "stock x laboratorio" (columnas proveedor, producto, detalle, vence, Lote, saldos).');
        }

        $this->report = [
            'rows' => count($rows),
            'laboratories' => [],
            'labs_created' => 0,
            'products_created' => 0,
            'products_moved' => 0,
            'lots_created' => 0,
            'lots_adjusted' => 0,
            'lots_zeroed' => 0,
            'units' => 0,
            'no_date' => 0,
            'no_lot' => 0,
            'entries' => [],
            'skipped' => [],
            'untouched' => [],
            'dry_run' => $dryRun,
        ];

        $previousUser = Auth::user();
        Auth::setUser($user);

        DB::beginTransaction();

        try {
            $this->apply($rows, $user);
            $dryRun ? DB::rollBack() : DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();

            throw $e;
        } finally {
            $previousUser ? Auth::setUser($previousUser) : Auth::forgetUser();
        }

        return $this->report;
    }

    // ─── Aplicación ─────────────────────────────────────────────

    /** @param  list<array<string, mixed>>  $rows */
    private function apply(array $rows, User $user): void
    {
        $labs = [];
        foreach (collect($rows)->pluck('provider')->unique() as $provider) {
            $labs[$provider] = $this->laboratory($provider);
        }

        $root = Category::firstOrCreate(
            ['name' => 'Medicamentos', 'parent_id' => null],
            ['description' => 'Medicamentos y productos farmacéuticos', 'is_active' => true],
        );

        $newLots = []; // laboratory_id => detalles para el ingreso

        foreach (collect($rows)->groupBy('code') as $code => $lines) {
            $first = $lines->first();
            $lab = $labs[$first['provider']];
            $product = $this->product((string) $code, $first['name'], $lab, $root);

            // Un mismo lote puede venir partido en varias filas (incluso con saldos negativos): se netea
            $lots = $lines->groupBy('lot')->map(fn ($l) => [
                'quantity' => (int) $l->sum('quantity'),
                'expiration' => $l->pluck('expiration')->filter()->max(),
            ]);

            $existing = Batch::withTrashed()->where('product_id', $product->id)->get()->keyBy(fn ($b) => Str::upper(trim($b->batch_number)));

            foreach ($lots as $lot => $data) {
                if ($data['quantity'] <= 0) {
                    $this->report['skipped'][] = [
                        'code' => $code, 'name' => $product->name, 'lot' => $lot, 'quantity' => $data['quantity'],
                    ];

                    continue;
                }

                $this->report['units'] += $data['quantity'];
                $this->report['no_date'] += $data['expiration'] ? 0 : 1;
                $this->report['no_lot'] += $lot === self::NO_LOT ? 1 : 0;

                $batch = $existing->get($lot);

                if ($batch) {
                    if ($batch->trashed()) {
                        $batch->restore();
                    }
                    if (! $batch->expiration_date && $data['expiration']) {
                        $batch->expiration_date = $data['expiration'];
                    }
                    $this->adjust($batch, $data['quantity'], $user);

                    continue;
                }

                $newLots[$lab->id][] = [
                    'product_id' => $product->id,
                    'batch_number' => $lot,
                    'expiration_date' => $data['expiration'],
                    'quantity' => $data['quantity'],
                    'unit_price' => (float) $product->purchase_price,
                ];
                $this->report['lots_created']++;
            }

            // Lo que el sistema tiene y el Excel no: ya no está físicamente
            foreach ($existing as $lot => $batch) {
                $kept = isset($lots[$lot]) && $lots[$lot]['quantity'] > 0;

                if (! $kept && ! $batch->trashed() && $batch->current_quantity > 0) {
                    $this->adjust($batch, 0, $user);
                    $this->report['lots_zeroed']++;
                }
            }
        }

        foreach ($newLots as $labId => $details) {
            $entry = $this->entries->create([
                'laboratory_id' => $labId,
                'entry_date' => now()->toDateString(),
                'notes' => self::NOTE,
                'details' => $details,
            ]);
            $this->entries->confirm($entry);
            $this->report['entries'][] = $entry->entry_number;
        }

        foreach (Product::whereIn('sku', collect($rows)->pluck('code')->unique())->get() as $product) {
            $product->recalculateStock();
        }

        $this->report['untouched'] = Product::whereNotIn('sku', collect($rows)->pluck('code')->unique())
            ->where('current_stock', '>', 0)
            ->orderBy('name')
            ->get(['sku', 'name', 'current_stock'])
            ->map(fn ($p) => ['code' => $p->sku, 'name' => $p->name, 'stock' => $p->current_stock])
            ->all();

        $this->report['laboratories'] = collect($labs)
            ->map(fn (Laboratory $lab) => [
                'name' => $lab->name,
                'ruc' => $lab->ruc,
                'products' => $lab->products()->count(),
            ])
            ->sortByDesc('products')
            ->values()
            ->all();
    }

    /** Lleva el lote a la cantidad indicada dejando el ajuste en el kardex */
    private function adjust(Batch $batch, int $quantity, User $user): void
    {
        $before = (int) $batch->current_quantity;

        $batch->current_quantity = $quantity;
        $batch->status = $quantity > 0 ? 'active' : 'depleted';
        $batch->save();

        if ($before === $quantity) {
            return;
        }

        StockMovement::create([
            'product_id' => $batch->product_id,
            'batch_id' => $batch->id,
            'user_id' => $user->id,
            'type' => 'adjustment',
            'quantity' => $quantity - $before,
            'stock_before' => $before,
            'stock_after' => $quantity,
            'reference' => 'INVENTARIO',
            'notes' => 'Ajuste a inventario físico (Excel)',
            'moved_at' => now(),
        ]);

        if ($quantity > 0) {
            $this->report['lots_adjusted']++;
        }
    }

    private function laboratory(string $provider): Laboratory
    {
        $upper = Str::upper(Str::ascii($provider));
        $key = collect(array_keys(self::KNOWN_LABS))->first(fn ($k) => Str::contains($upper, $k));
        $known = $key ? self::KNOWN_LABS[$key] : [];

        $lab = Laboratory::withTrashed()->get()->first(function (Laboratory $l) use ($provider, $known, $key) {
            $name = Str::upper(Str::ascii($l->name));

            return $name === Str::upper(Str::ascii($provider))
                || (! empty($known['ruc']) && $l->ruc === $known['ruc'])
                || ($key && Str::contains($name, $key));
        });

        if (! $lab) {
            $lab = new Laboratory(['name' => $provider, 'is_active' => true]);
            $this->report['labs_created']++;
        }

        $lab->name = $provider;
        $lab->is_active = true;

        if (! $lab->ruc && ! empty($known['ruc']) && ! Laboratory::withTrashed()->where('ruc', $known['ruc'])->exists()) {
            $lab->ruc = $known['ruc'];
        }
        if (! $lab->address && ! empty($known['address'])) {
            $lab->address = $known['address'];
        }

        $lab->save();
        if ($lab->trashed()) {
            $lab->restore();
        }

        return $lab;
    }

    private function product(string $code, string $name, Laboratory $lab, Category $root): Product
    {
        $product = Product::withTrashed()->where('sku', $code)->first();

        if (! $product) {
            $category = Category::firstOrCreate(
                ['name' => $this->presentationFor($name), 'parent_id' => $root->id],
                ['description' => 'Presentación farmacéutica', 'is_active' => true],
            );

            $this->report['products_created']++;

            return Product::create([
                'category_id' => $category->id,
                'laboratory_id' => $lab->id,
                'name' => $name,
                'slug' => Str::slug($name.' '.$code),
                'sku' => $code,
                'purchase_price' => 0,
                'sale_price' => 0,
                'min_stock' => 0,
                'current_stock' => 0,
                'is_active' => true,
            ]);
        }

        if ($product->trashed()) {
            $product->restore();
        }

        if ($product->laboratory_id !== $lab->id) {
            $product->laboratory_id = $lab->id;
            $this->report['products_moved']++;
        }

        $product->is_active = true;
        $product->save();

        return $product;
    }

    // ─── Lectura ────────────────────────────────────────────────

    /** @return list<array{provider: string, code: string, name: string, lot: string, expiration: ?string, quantity: int}> */
    private function read(string $path): array
    {
        try {
            $reader = IOFactory::createReaderForFile($path);
            $reader->setReadDataOnly(true);
            $sheetRows = $reader->load($path)->getActiveSheet()->toArray(null, true, false, false);
        } catch (\Throwable) {
            throw new BusinessRuleException('No se pudo leer el archivo. Sube el Excel (.xlsx o .xls) tal como lo exporta el sistema del proveedor.');
        }

        $header = null;
        foreach ($sheetRows as $i => $r) {
            if (Str::upper(trim((string) ($r[1] ?? ''))) === 'PROVEEDOR') {
                $header = $i;
                break;
            }
        }

        if ($header === null) {
            throw new BusinessRuleException('No se encontró el encabezado "proveedor" en la segunda columna del Excel.');
        }

        $rows = [];
        foreach (array_slice($sheetRows, $header + 1) as $r) {
            $code = preg_replace('/\D/', '', (string) ($r[2] ?? ''));
            $provider = $this->clean($r[1] ?? null);

            if ($code === '' || $provider === null) {
                continue;
            }

            $lot = Str::upper((string) $this->clean($r[5] ?? null));

            $rows[] = [
                // El Excel trae el apóstrofo dañado: ALCIMAR?S → ALCIMAR'S
                'provider' => Str::upper(str_replace('?', "'", $provider)),
                'code' => str_pad($code, 5, '0', STR_PAD_LEFT),
                'name' => (string) $this->clean(ltrim((string) ($r[3] ?? ''), "- \t")),
                'lot' => $lot !== '' ? $lot : self::NO_LOT,
                'expiration' => $this->date($r[4] ?? null),
                'quantity' => (int) round((float) ($r[6] ?? 0)),
            ];
        }

        return $rows;
    }

    private function date(mixed $value): ?string
    {
        if (is_numeric($value) && $value > 0) {
            return Carbon::instance(ExcelDate::excelToDateTimeObject($value))->toDateString();
        }

        $text = trim((string) $value);

        foreach (['d/m/Y', 'Y-m-d', 'd-m-Y'] as $format) {
            try {
                return Carbon::createFromFormat('!'.$format, $text)->toDateString();
            } catch (\Throwable) {
                // siguiente formato
            }
        }

        return null;
    }

    private function clean(mixed $value): ?string
    {
        $v = preg_replace('/\s+/u', ' ', trim((string) $value));

        return $v === '' ? null : $v;
    }

    private function presentationFor(string $name): string
    {
        $n = ' '.Str::upper(Str::ascii($name)).' ';

        return match (true) {
            Str::contains($n, ['AGUJA', 'JERINGA', 'GUANTE', 'GASA', 'ALGODON', 'VENDA', 'ESPARADRAPO', 'SONDA', 'AEROCAMARA', 'CATETER', 'EQUIPO ', 'MASCARILLA', 'BAJALENGUA']) => 'Material médico',
            Str::contains($n, ['OVULO', 'VAGINAL']) => 'Productos ginecológicos',
            Str::contains($n, ['SUPOSITORIO', 'RECTAL', 'ENEMA']) => 'Productos rectales',
            Str::contains($n, ['INYECTABLE', ' INY', 'AMPOLLA', 'VIAL', ' AMP']) => 'Inyectables',
            Str::contains($n, ['CREMA', ' UNG', 'GEL ', 'POMADA', 'SPRAY', 'TOPICA', 'CUTANEA', 'LOCION', 'SHAMPOO', 'CHAMPU', 'PULVERIZACION']) => 'Cremas y dermatológicos',
            Str::contains($n, [' CAP', 'CAPSULA']) => 'Cápsulas',
            Str::contains($n, [' TAB', 'COMP', 'GRAGEA', 'EFERVESCENTE']) => 'Tabletas y comprimidos',
            Str::contains($n, ['JARABE', 'SUSPENSION', 'SOLUCION ORAL', 'GOTAS', 'ELIXIR', 'FRASCO', ' FCO', 'ML']) => 'Soluciones y suspensiones orales',
            default => 'Otras presentaciones',
        };
    }
}
