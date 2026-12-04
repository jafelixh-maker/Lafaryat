<?php

namespace Tests\Feature;

use App\Models\Batch;
use App\Models\Category;
use App\Models\Laboratory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Services\InventoryImportService;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class InventoryImportTest extends TestCase
{
    use RefreshDatabase;

    private Product $existing;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $category = Category::create(['name' => 'Tabletas', 'is_active' => true]);
        $lab = Laboratory::create(['name' => 'MARKOS', 'is_active' => true]);
        $this->existing = Product::create([
            'category_id' => $category->id,
            'laboratory_id' => $lab->id,
            'name' => 'Paracetamol 500',
            'sku' => '00001',
            'is_active' => true,
        ]);
        // Lote que el Excel ajusta y otro que ya no existe físicamente
        Batch::create(['product_id' => $this->existing->id, 'batch_number' => 'A1', 'expiration_date' => now()->addYear(), 'initial_quantity' => 50, 'current_quantity' => 40, 'status' => 'active']);
        Batch::create(['product_id' => $this->existing->id, 'batch_number' => 'VIEJO', 'expiration_date' => now()->addYear(), 'initial_quantity' => 5, 'current_quantity' => 5, 'status' => 'active']);
        $this->existing->recalculateStock();
    }

    private function excel(): string
    {
        $book = new Spreadsheet;
        $book->getActiveSheet()->fromArray([
            ['nitem', 'proveedor', 'producto', 'detalle', 'vence', 'Lote', 'saldos'],
            [1, 'LABORATORIOS FARMACEUTICOS MARKOS S.A', '1', '-PARACETAMOL 500', 47811, 'A1', 30],
            [2, 'LABORATORIOS FARMACEUTICOS MARKOS S.A', '1', '-PARACETAMOL 500', null, 'B2', 12],
            [3, 'ALCIMAR?S MEDIC S.A.C.', '450', 'AGUJA DESCARTABLE 23G POR 100', 47726, 'X9', -1],
            [4, 'ALCIMAR?S MEDIC S.A.C.', '450', 'AGUJA DESCARTABLE 23G POR 100', 47726, 'X9', 7],
            [5, 'ALCIMAR?S MEDIC S.A.C.', '451', 'JERINGA 5ML', 47726, 'Z1', -3],
        ]);

        $path = tempnam(sys_get_temp_dir(), 'inv').'.xlsx';
        (new Xlsx($book))->save($path);

        return $path;
    }

    /** @return array<string, mixed> */
    private function import(bool $dryRun = false): array
    {
        return app(InventoryImportService::class)->run($this->excel(), User::factory()->create(), $dryRun);
    }

    public function test_preview_does_not_save_anything(): void
    {
        $report = $this->import(dryRun: true);

        // Lote B2 del producto existente y X9 del producto nuevo; Z1 tiene saldo negativo
        $this->assertSame(2, $report['lots_created']);
        $this->assertSame(1, count($report['skipped']));

        $this->assertSame(45, $this->existing->fresh()->current_stock);
        $this->assertDatabaseMissing('products', ['sku' => '00450']);
    }

    public function test_apply_sets_stock_to_the_excel_and_keeps_history(): void
    {
        $this->import();

        // Producto existente: A1 ajustado a 30, B2 nuevo (sin fecha), VIEJO a 0
        $this->assertSame(42, $this->existing->fresh()->current_stock);
        $this->assertNull(Batch::where('batch_number', 'B2')->value('expiration_date'));
        $this->assertSame(0, Batch::where('batch_number', 'VIEJO')->value('current_quantity'));
        $this->assertSame(2, StockMovement::where('type', 'adjustment')->count());

        // Laboratorio nuevo con su RUC y producto nuevo con el lote neteado (-1 + 7)
        $alcimar = Laboratory::where('name', "ALCIMAR'S MEDIC S.A.C.")->first();
        $this->assertSame('20515631829', $alcimar->ruc);
        $this->assertSame(6, Product::where('sku', '00450')->value('current_stock'));
        $this->assertSame($alcimar->id, Product::where('sku', '00450')->value('laboratory_id'));

        // Saldo negativo: se crea el producto pero no el lote
        $this->assertSame(0, Batch::whereHas('product', fn ($q) => $q->where('sku', '00451'))->count());

        // El laboratorio existente se reconoce y toma el nombre del Excel
        $this->assertSame('20100677661', Laboratory::find($this->existing->laboratory_id)->ruc);
    }

    public function test_running_twice_changes_nothing(): void
    {
        $this->import();
        $movements = StockMovement::count();

        $this->import();

        $this->assertSame($movements, StockMovement::count());
        $this->assertSame(42, $this->existing->fresh()->current_stock);
    }
}
