<?php

namespace App\Exports;

use App\Models\Laboratory;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

/**
 * Reporte por laboratorio/proveedor.
 * Hoja 1: resumen por laboratorio (productos, stock total, valor).
 * Hoja 2: detalle de todos los productos agrupados por laboratorio.
 */
class LaboratoryExport implements WithMultipleSheets
{
    public function __construct(
        private readonly ?int    $laboratoryId = null,
        private readonly ?string $dateFrom     = null,
        private readonly ?string $dateTo       = null,
    ) {}

    public function sheets(): array
    {
        return [
            new LaboratorySummarySheet($this->laboratoryId),
            new LaboratoryDetailSheet($this->laboratoryId, $this->dateFrom, $this->dateTo),
        ];
    }
}

// ── Hoja de resumen por laboratorio ───────────────────────────────────────

class LaboratorySummarySheet implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(private readonly ?int $laboratoryId = null) {}

    public function collection()
    {
        return Laboratory::withCount(['products as product_count' => fn($q) => $q->active()])
            ->with(['products' => fn($q) => $q->active()->select('id', 'laboratory_id', 'current_stock', 'purchase_price', 'sale_price', 'min_stock')])
            ->when($this->laboratoryId, fn($q) => $q->where('id', $this->laboratoryId))
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return [
            'Laboratorio',
            'Nº productos activos',
            'Unidades totales en stock',
            'Valor de compra total (S/)',
            'Valor de venta total (S/)',
            'Productos con stock bajo',
            'Productos sin stock',
        ];
    }

    public function map($lab): array
    {
        $products     = $lab->products;
        $totalStock   = $products->sum('current_stock');
        $valuePurchase = $products->sum(fn($p) => $p->purchase_price * $p->current_stock);
        $valueSale     = $products->sum(fn($p) => $p->sale_price    * $p->current_stock);
        $lowStock      = $products->filter(fn($p) => $p->min_stock > 0 && $p->current_stock <= $p->min_stock)->count();
        $outOfStock    = $products->where('current_stock', '<=', 0)->count();

        return [
            $lab->name,
            $lab->product_count,
            $totalStock,
            number_format($valuePurchase, 2),
            number_format($valueSale, 2),
            $lowStock,
            $outOfStock,
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1e40af']],
            ],
        ];
    }

    public function title(): string { return 'Resumen por laboratorio'; }
}

// ── Hoja de detalle de productos por laboratorio ───────────────────────────

class LaboratoryDetailSheet implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly ?int    $laboratoryId = null,
        private readonly ?string $dateFrom     = null,
        private readonly ?string $dateTo       = null,
    ) {}

    public function collection()
    {
        return \App\Models\Product::with(['category', 'laboratory'])
            ->active()
            ->when($this->laboratoryId, fn($q) => $q->where('laboratory_id', $this->laboratoryId))
            ->withCount(['stockMovements as sales_qty' => function ($q) {
                $q->where('type', 'exit')
                  ->when($this->dateFrom, fn($sq) => $sq->whereDate('moved_at', '>=', $this->dateFrom))
                  ->when($this->dateTo,   fn($sq) => $sq->whereDate('moved_at', '<=', $this->dateTo));
            }])
            ->orderBy('laboratory_id')
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return [
            'Laboratorio',
            'Producto',
            'Categoría',
            'SKU',
            'Stock actual',
            'Stock mínimo',
            'Estado stock',
            'Unidades vendidas (período)',
            'P. Compra (S/)',
            'P. Venta (S/)',
            'Valor en stock (S/)',
        ];
    }

    public function map($product): array
    {
        $isLow  = $product->min_stock > 0 && $product->current_stock <= $product->min_stock;
        $isOut  = $product->current_stock <= 0;
        $status = $isOut ? 'Sin stock' : ($isLow ? 'Stock bajo' : 'Normal');

        return [
            $product->laboratory?->name ?? '—',
            $product->name,
            $product->category?->name ?? '—',
            $product->sku ?? '—',
            $product->current_stock,
            $product->min_stock,
            $status,
            $product->sales_qty ?? 0,
            number_format($product->purchase_price, 2),
            number_format($product->sale_price, 2),
            number_format($product->purchase_price * $product->current_stock, 2),
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '4c1d95']],
            ],
        ];
    }

    public function title(): string { return 'Detalle por laboratorio'; }
}
