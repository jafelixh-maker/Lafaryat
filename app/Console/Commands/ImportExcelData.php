<?php

namespace App\Console\Commands;

use App\Models\Batch;
use App\Models\Category;
use App\Models\Client;
use App\Models\Departure;
use App\Models\DepartureDetail;
use App\Models\Entry;
use App\Models\EntryDetail;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\DepartureService;
use App\Services\EntryService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;
use RuntimeException;

/**
 * Importa datos reales desde los Excel del negocio:
 *  - "ventas x laboratorio": laboratorio, categorías, productos y ventas (salidas).
 *  - "CLIENTES POR ZONA": clientes con su zona.
 *  - "registro de ventas" (opcional): solo para cruzar y validar comprobantes.
 *
 * Como los Excel no traen compras ni lotes, se genera un ingreso
 * "Inventario inicial" con un lote INICIAL por producto, con la cantidad
 * exacta vendida, para que las salidas puedan descontar stock.
 */
class ImportExcelData extends Command
{
    protected $signature = 'lafaryat:importar
        {--ventas= : Ruta del Excel "ventas x laboratorio"}
        {--clientes= : Ruta del Excel "CLIENTES POR ZONA"}
        {--registro= : Ruta del Excel "registro de ventas" (solo validación)}
        {--fecha-inventario= : Fecha del ingreso de inventario inicial (por defecto, el día anterior a la primera venta)}
        {--usuario= : Usuario (o correo) que figurará como responsable (por defecto, el super admin)}
        {--reemplazar : Borra antes productos, lotes, clientes, laboratorios, categorías, ingresos, salidas y kardex}
        {--dry-run : Simula la importación y revierte todos los cambios}
        {--force : No pide confirmación al usar --reemplazar}';

    protected $description = 'Importa laboratorio, productos, clientes y ventas desde los Excel del negocio';

    public const INVENTORY_NOTE = 'Inventario inicial generado por importación de Excel. Lote y vencimiento provisionales: actualizar con datos reales.';

    public const BATCH_NUMBER = 'INICIAL';

    private array $stats = [];

    public function __construct(
        private readonly EntryService $entries,
        private readonly DepartureService $departures,
    ) {
        parent::__construct();
    }

    public function handle(): int
    {
        $ventasPath = $this->option('ventas');
        $clientesPath = $this->option('clientes');
        $registroPath = $this->option('registro');

        if (! $ventasPath && ! $clientesPath) {
            $this->error('Indica al menos --ventas o --clientes.');

            return self::FAILURE;
        }

        foreach (array_filter([$ventasPath, $clientesPath, $registroPath]) as $path) {
            if (! is_file($path)) {
                $this->error("No existe el archivo: {$path}");

                return self::FAILURE;
            }
        }

        $user = $this->option('usuario')
            ? User::where('username', $this->option('usuario'))->orWhere('email', $this->option('usuario'))->first()
            : User::role('super_admin')->orderBy('id')->first();

        if (! $user) {
            $this->error('No se encontró el usuario responsable. Ejecuta antes los seeders de roles y super admin o usa --usuario.');

            return self::FAILURE;
        }

        if ($this->option('reemplazar') && ! $this->option('dry-run') && ! $this->option('force')
            && ! $this->confirm('Se borrarán productos, lotes, clientes, laboratorios, categorías, ingresos, salidas y kardex. ¿Continuar?', false)) {
            $this->warn('Importación cancelada.');

            return self::FAILURE;
        }

        if (! $this->option('reemplazar') && Entry::where('notes', self::INVENTORY_NOTE)->exists() && $ventasPath) {
            $this->error('Ya existe un inventario inicial importado. Usa --reemplazar para volver a importar.');

            return self::FAILURE;
        }

        Auth::setUser($user);

        $this->info('Leyendo archivos...');
        $ventas = $ventasPath ? $this->readSales($ventasPath) : [];
        $clientes = $clientesPath ? $this->readClients($clientesPath) : [];
        $registro = $registroPath ? $this->readRegister($registroPath) : [];

        DB::beginTransaction();

        try {
            if ($this->option('reemplazar')) {
                $this->wipeDomainData();
            }

            if ($clientes || $ventas) {
                $this->importClients($clientes, $ventas);
            }

            if ($ventas) {
                $products = $this->importCatalog($ventas);
                $batches = $this->importInitialInventory($ventas, $products);
                $this->importSales($ventas, $products, $batches);
            }

            if ($registro && $ventas) {
                $this->crossCheckRegister($registro, $ventas);
            }

            if ($this->option('dry-run')) {
                DB::rollBack();
                $this->warn('Simulación (--dry-run): no se guardó ningún cambio.');
            } else {
                DB::commit();
            }
        } catch (\Throwable $e) {
            DB::rollBack();
            $this->error('Error, no se guardó nada: '.$e->getMessage());

            return self::FAILURE;
        }

        $this->newLine();
        $this->table(['Concepto', 'Cantidad'], collect($this->stats)->map(fn ($v, $k) => [$k, $v])->values()->all());

        return self::SUCCESS;
    }

    // ─── Lectura de archivos ────────────────────────────────────

    /**
     * @return array<int, array<string, mixed>>
     */
    private function readSales(string $path): array
    {
        $rows = $this->sheetRows($path);
        $header = $this->findHeaderIndex($rows, 0, 'MARCA');

        $sales = [];
        foreach (array_slice($rows, $header + 1) as $i => $r) {
            $code = $this->text($r[9] ?? null);
            if ($code === '') {
                continue;
            }

            $qty = (float) ($r[11] ?? 0);
            if ($qty <= 0 || floor($qty) != $qty) {
                throw new RuntimeException('Cantidad inválida ('.($r[11] ?? '').') en la fila '.($header + $i + 2).' de ventas.');
            }

            $sales[] = [
                'marca' => $this->text($r[0]),
                'linea' => $this->text($r[1]),
                'fecha' => $this->date($r[3]),
                'doc_tipo' => $this->text($r[4]),
                'doc' => $this->text($r[5]),
                'ruc' => $this->digits($r[6]),
                'cliente' => $this->clean($r[7]),
                'vendedor' => $this->clean($r[8]),
                'codigo' => $code,
                'producto' => $this->clean(ltrim($this->text($r[10]), "- \t")),
                'cantidad' => (int) $qty,
                'precio' => round((float) $r[12], 2),
                'con_igv' => round((float) $r[15], 2),
                'tipo_venta' => $this->text($r[16]),
                'departamento' => $this->clean($r[17] ?? null),
                'provincia' => $this->clean($r[18] ?? null),
                'direccion' => $this->clean($r[19] ?? null),
            ];
        }

        return $sales;
    }

    /**
     * @return array<int, array<string, ?string>>
     */
    private function readClients(string $path): array
    {
        $book = $this->loadBook($path);
        $clients = [];

        foreach ($book->getWorksheetIterator() as $sheet) {
            $zone = Str::of($sheet->getTitle())->upper()->replaceMatches('/\s*\(\d+\)\s*$/', '')->trim()->toString();
            $zone = $zone === 'NORTE' ? 'NORTE CHICO' : $zone;

            $rows = $sheet->toArray(null, true, false, false);
            $header = $this->findHeaderIndex($rows, 1, 'CLIENTE');

            foreach (array_slice($rows, $header + 1) as $r) {
                $name = $this->clean($r[1] ?? null);
                if ($name === null) {
                    continue;
                }

                $clients[] = [
                    'name' => $name,
                    'trade_name' => $this->clean($r[2] ?? null),
                    'document' => $this->normalizeDocument($r[3] ?? null),
                    'address' => $this->clean($r[4] ?? null),
                    'province' => $zone,
                ];
            }
        }

        return $clients;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function readRegister(string $path): array
    {
        $docs = [];
        foreach ($this->sheetRows($path) as $r) {
            if (! is_numeric($r[0] ?? null) || $this->text($r[4] ?? null) === '') {
                continue;
            }

            $doc = $this->text($r[4]).'-'.$this->text($r[5]);
            $docs[$doc] = [
                'tipo' => $this->text($r[3]),
                'total' => round((float) $r[16], 2),
            ];
        }

        return $docs;
    }

    // ─── Importación ────────────────────────────────────────────

    private function wipeDomainData(): void
    {
        StockMovement::query()->delete();
        DepartureDetail::query()->delete();
        Departure::withTrashed()->forceDelete();
        EntryDetail::query()->delete();
        Entry::withTrashed()->forceDelete();
        Batch::withTrashed()->forceDelete();
        Product::withTrashed()->forceDelete();
        Category::withTrashed()->whereNotNull('parent_id')->forceDelete();
        Category::withTrashed()->forceDelete();
        Laboratory::withTrashed()->forceDelete();
        Client::withTrashed()->forceDelete();

        $this->stats['Datos anteriores borrados'] = 'sí';
    }

    private function importClients(array $clients, array $sales): void
    {
        // Clientes de las ventas que no están en el listado por zonas
        foreach ($sales as $s) {
            if ($s['ruc'] === '' || $s['cliente'] === null) {
                continue;
            }
            $clients[] = [
                'name' => $s['cliente'],
                'trade_name' => null,
                'document' => $this->normalizeDocument($s['ruc']),
                'address' => $s['direccion'],
                'province' => $s['provincia'] ?? $s['departamento'],
            ];
        }

        // Unifica por documento (o por nombre si no tiene documento)
        $merged = [];
        foreach ($clients as $c) {
            $key = $c['document'] ?: 'N:'.Str::upper($c['name']);
            if (! isset($merged[$key])) {
                $merged[$key] = $c;

                continue;
            }
            foreach ($c as $field => $value) {
                $merged[$key][$field] ??= $value;
            }
        }

        $created = $updated = 0;
        $usedNames = Client::withTrashed()->pluck('document', 'name')->all();

        foreach ($merged as $c) {
            $existing = $c['document']
                ? Client::withTrashed()->where('document', $c['document'])->first()
                : Client::withTrashed()->where('name', $c['name'])->whereNull('document')->first();

            $name = $c['name'];
            if (! $existing && array_key_exists($name, $usedNames)) {
                $name = Str::limit($name, 240, '').' ('.($c['document'] ?? 'sin doc.').')';
            }

            $data = array_filter([
                'address' => $c['address'] ? Str::limit($c['address'], 255, '') : null,
                'province' => $c['province'] ? Str::limit($c['province'], 80, '') : null,
            ]);

            if ($existing) {
                $existing->fill(array_filter($data, fn ($v, $k) => blank($existing->{$k}), ARRAY_FILTER_USE_BOTH))->save();
                $updated++;

                continue;
            }

            Client::create($data + [
                'name' => $name,
                'document' => $c['document'],
                'is_active' => true,
            ]);
            $usedNames[$name] = $c['document'];
            $created++;
        }

        $this->stats['Clientes creados'] = $created;
        $this->stats['Clientes ya existentes (completados)'] = $updated;
    }

    /**
     * @return array<string, Product> productos por código
     */
    private function importCatalog(array $sales): array
    {
        $byCode = collect($sales)->groupBy('codigo');
        $labs = [];
        $products = [];
        $created = 0;

        $root = Category::firstOrCreate(
            ['name' => 'Medicamentos', 'parent_id' => null],
            ['description' => 'Medicamentos y productos farmacéuticos', 'is_active' => true],
        );
        $bonusCategory = Category::firstOrCreate(
            ['name' => 'Bonificaciones y obsequios', 'parent_id' => null],
            ['description' => 'Productos entregados como bonificación', 'is_active' => true],
        );

        foreach ($byCode as $code => $lines) {
            $first = $lines->first();

            $labName = $first['marca'] ?: 'SIN LABORATORIO';
            $labs[$labName] ??= Laboratory::firstOrCreate(['name' => $labName], ['is_active' => true]);

            $isBonusOnly = $lines->every(fn ($l) => Str::upper($l['linea']) === 'BONIFICACION');
            $category = $isBonusOnly
                ? $bonusCategory
                : Category::firstOrCreate(
                    ['name' => $this->presentationFor($first['producto']), 'parent_id' => $root->id],
                    ['description' => 'Presentación farmacéutica', 'is_active' => true],
                );

            $product = Product::withTrashed()->where('sku', $code)->first();
            if (! $product) {
                $product = Product::create([
                    'category_id' => $category->id,
                    'laboratory_id' => $labs[$labName]->id,
                    'name' => $first['producto'],
                    'slug' => Str::slug($first['producto'].' '.$code),
                    'sku' => $code,
                    'purchase_price' => 0,
                    'sale_price' => $this->listPrice($lines->pluck('precio')->all()),
                    'min_stock' => 0,
                    'current_stock' => 0,
                    'is_active' => true,
                ]);
                $created++;
            }

            $products[$code] = $product;
        }

        $this->stats['Laboratorios'] = count($labs);
        $this->stats['Categorías'] = Category::count();
        $this->stats['Productos creados'] = $created;

        return $products;
    }

    /**
     * @return array<string, Batch> lote INICIAL por código de producto
     */
    private function importInitialInventory(array $sales, array $products): array
    {
        $firstSale = collect($sales)->min('fecha');
        $date = $this->option('fecha-inventario')
            ? Carbon::parse($this->option('fecha-inventario'))
            : Carbon::parse($firstSale)->subDay();

        $byLab = collect($sales)->groupBy('codigo')
            ->map(fn ($lines, $code) => ['product' => $products[$code], 'qty' => $lines->sum('cantidad')])
            ->groupBy(fn ($item) => $item['product']->laboratory_id);

        $batches = [];
        foreach ($byLab as $labId => $items) {
            $entry = $this->entries->create([
                'laboratory_id' => $labId,
                'invoice_number' => null,
                'entry_date' => $date->toDateString(),
                'notes' => self::INVENTORY_NOTE,
                'details' => $items->map(fn ($item) => [
                    'product_id' => $item['product']->id,
                    'batch_number' => self::BATCH_NUMBER,
                    'expiration_date' => $date->copy()->addYears(2)->toDateString(),
                    'quantity' => $item['qty'],
                    'unit_price' => (float) $item['product']->purchase_price,
                ])->values()->all(),
            ]);
            $this->entries->confirm($entry);
            $this->stampMovements($entry->details()->pluck('id')->all(), EntryDetail::class, $date);
        }

        foreach ($products as $code => $product) {
            $batches[$code] = Batch::where('product_id', $product->id)->where('batch_number', self::BATCH_NUMBER)->firstOrFail();
        }

        $this->stats['Ingreso de inventario inicial'] = $date->toDateString();
        $this->stats['Lotes INICIAL creados'] = count($batches);

        return $batches;
    }

    private function importSales(array $sales, array $products, array $batches): void
    {
        $groups = collect($sales)
            ->groupBy(fn ($s) => $s['doc'] !== '' ? $s['doc'] : "SD|{$s['fecha']}|{$s['ruc']}|{$s['vendedor']}")
            ->sortBy(fn ($lines, $key) => $lines->first()['fecha'].'|'.$key);

        $withDoc = $withoutDoc = $lineCount = 0;
        $amount = 0.0;
        $bar = $this->output->createProgressBar($groups->count());

        foreach ($groups as $key => $lines) {
            $h = $lines->first();
            $hasDoc = $h['doc'] !== '';

            $notes = collect([
                $hasDoc ? "Comprobante {$h['doc']}" : 'Sin comprobante en el Excel',
                $h['vendedor'] ? "Vendedor: {$h['vendedor']}" : null,
                $h['tipo_venta'] ? "Venta al {$h['tipo_venta']}" : null,
                'Importado de Excel',
            ])->filter()->implode(' · ');

            $departure = $this->departures->create([
                'customer_document' => $h['ruc'] ?: null,
                'customer_name' => $h['cliente'],
                'customer_document_type' => match (strlen($h['ruc'])) {
                    11 => 'ruc',
                    8 => 'dni',
                    0 => null,
                    default => 'other',
                },
                'departure_type' => 'sale',
                'departure_date' => $h['fecha'],
                'notes' => $notes,
                'details' => $lines->map(fn ($l) => [
                    'product_id' => $products[$l['codigo']]->id,
                    'batch_id' => $batches[$l['codigo']]->id,
                    'quantity' => $l['cantidad'],
                    'unit_price' => $l['precio'],
                ])->values()->all(),
            ]);

            $this->departures->confirm($departure);
            $this->stampMovements($departure->details()->pluck('id')->all(), DepartureDetail::class, Carbon::parse($h['fecha']));

            $hasDoc ? $withDoc++ : $withoutDoc++;
            $lineCount += $lines->count();
            $amount += (float) $departure->fresh()->total_amount;
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();

        $this->stats['Salidas con comprobante'] = $withDoc;
        $this->stats['Salidas sin comprobante (agrupadas por fecha/cliente/vendedor)'] = $withoutDoc;
        $this->stats['Líneas de venta'] = $lineCount;
        $this->stats['Importe total salidas (S/ con IGV)'] = number_format($amount, 2);
        $this->stats['Importe columna CON IGV del Excel'] = number_format(collect($sales)->sum('con_igv'), 2);
    }

    private function crossCheckRegister(array $register, array $sales): void
    {
        $salesDocs = collect($sales)->pluck('doc')->filter()->unique()->flip();
        $invoices = array_filter($register, fn ($d) => $d['tipo'] === '01');
        $credits = array_filter($register, fn ($d) => $d['tipo'] === '07');

        $this->stats['Registro: facturas'] = count($invoices);
        $this->stats['Registro: facturas con productos importados'] = count(array_intersect_key($invoices, $salesDocs->all()));
        $this->stats['Registro: notas de crédito NO importadas'] = count($credits).' (S/ '.number_format(array_sum(array_column($credits, 'total')), 2).')';
        $this->stats['Ventas: comprobantes que no están en el registro'] = $salesDocs->keys()->diff(array_keys($register))->implode(', ') ?: '0';
    }

    // ─── Utilidades ─────────────────────────────────────────────

    /**
     * Los servicios registran el kardex con la fecha actual; se ajusta a la fecha del documento.
     */
    private function stampMovements(array $detailIds, string $type, Carbon $date): void
    {
        StockMovement::where('moveable_type', $type)
            ->whereIn('moveable_id', $detailIds)
            ->update(['moved_at' => $date->copy()->setTime(12, 0)]);
    }

    /**
     * Precio de lista: el precio más frecuente excluyendo bonificaciones (≤ S/ 0.10).
     */
    private function listPrice(array $prices): float
    {
        $real = array_filter($prices, fn ($p) => $p > 0.10);
        if (! $real) {
            return round((float) max($prices ?: [0]), 2);
        }

        $counts = array_count_values(array_map(fn ($p) => number_format($p, 2, '.', ''), $real));
        arsort($counts);

        return (float) array_key_first($counts);
    }

    private function presentationFor(string $name): string
    {
        $n = ' '.Str::upper(Str::ascii($name)).' ';

        return match (true) {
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

    private function normalizeDocument(mixed $value): ?string
    {
        $digits = $this->digits($value);

        if ($digits === '') {
            return null;
        }

        // Algunas celdas traen dos RUC pegados: se toma el primero.
        return strlen($digits) > 11 ? substr($digits, 0, 11) : $digits;
    }

    private function sheetRows(string $path): array
    {
        return $this->loadBook($path)->getActiveSheet()->toArray(null, true, false, false);
    }

    private function loadBook(string $path)
    {
        $reader = IOFactory::createReaderForFile($path);
        $reader->setReadDataOnly(true);

        return $reader->load($path);
    }

    private function findHeaderIndex(array $rows, int $column, string $label): int
    {
        foreach ($rows as $i => $r) {
            if (Str::upper($this->text($r[$column] ?? null)) === $label) {
                return $i;
            }
        }

        throw new RuntimeException("No se encontró la fila de encabezado \"{$label}\".");
    }

    private function date(mixed $value): string
    {
        if (is_numeric($value)) {
            return Carbon::instance(ExcelDate::excelToDateTimeObject($value))->toDateString();
        }

        return Carbon::createFromFormat('d/m/Y', $this->text($value))->toDateString();
    }

    private function text(mixed $value): string
    {
        return trim((string) $value);
    }

    private function clean(mixed $value): ?string
    {
        $v = preg_replace('/\s+/u', ' ', $this->text($value));

        return $v === '' ? null : $v;
    }

    private function digits(mixed $value): string
    {
        return preg_replace('/\D/', '', $this->text($value));
    }
}
