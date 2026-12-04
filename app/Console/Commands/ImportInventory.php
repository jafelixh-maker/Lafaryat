<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\InventoryImportService;
use Illuminate\Console\Command;

class ImportInventory extends Command
{
    protected $signature = 'lafaryat:inventario
        {archivo : Ruta del Excel "stock x laboratorio"}
        {--usuario= : Usuario responsable (por defecto, el super admin)}
        {--dry-run : Muestra lo que haría sin guardar nada}';

    protected $description = 'Carga el inventario físico (stock por lote) desde el Excel "stock x laboratorio"';

    public function handle(InventoryImportService $service): int
    {
        $path = $this->argument('archivo');

        if (! is_file($path)) {
            $this->error("No existe el archivo: {$path}");

            return self::FAILURE;
        }

        $user = $this->option('usuario')
            ? User::where('username', $this->option('usuario'))->first()
            : User::role('super_admin')->orderBy('id')->first();

        if (! $user) {
            $this->error('No se encontró el usuario responsable.');

            return self::FAILURE;
        }

        $r = $service->run($path, $user, (bool) $this->option('dry-run'));

        $this->table(['Concepto', 'Cantidad'], [
            ['Filas leídas', $r['rows']],
            ['Laboratorios', count($r['laboratories']).' ('.$r['labs_created'].' nuevos)'],
            ['Productos nuevos', $r['products_created']],
            ['Productos cambiados de laboratorio', $r['products_moved']],
            ['Lotes nuevos', $r['lots_created']],
            ['Lotes ajustados', $r['lots_adjusted']],
            ['Lotes llevados a 0', $r['lots_zeroed']],
            ['Unidades en stock', $r['units']],
            ['Lotes sin fecha de vencimiento', $r['no_date']],
            ['Filas sin lote (S/L)', $r['no_lot']],
            ['Ingresos generados', implode(', ', $r['entries']) ?: '—'],
            ['Lotes omitidos (saldo 0 o negativo)', count($r['skipped'])],
            ['Productos con stock que no están en el Excel', count($r['untouched'])],
        ]);

        if ($r['dry_run']) {
            $this->warn('Simulación: no se guardó ningún cambio.');
        }

        return self::SUCCESS;
    }
}
