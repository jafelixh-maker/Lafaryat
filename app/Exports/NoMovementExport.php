<?php

namespace App\Exports;

use App\Models\Product;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

/**
 * Productos sin ningún movimiento de stock en el período indicado.
 * Por defecto, los últimos 90 días.
 */
class NoMovementExport implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly int     $days          = 90,
        private readonly ?int    $categoryId    = null,
        private readonly ?int    $laboratoryId  = null,
    ) {}

    public function collection()
    {
        $since = \Carbon\Carbon::today()->subDays($this->days);

        // IDs de productos que SÍ tuvieron movimiento en el período
        $activeIds = \App\Models\StockMovement::where('moved_at', '>=', $since)
            ->pluck('product_id')
            ->unique();

        return Product::with(['category', 'laboratory'])
            ->active()
            ->whereNotIn('id', $activeIds)
            ->when($this->categoryId,   fn($q) => $q->where('category_id',   $this->categoryId))
            ->when($this->laboratoryId, fn($q) => $q->where('laboratory_id', $this->laboratoryId))
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return [
            'Producto',
            'Categoría',
            'Laboratorio',
            'SKU',
            'Stock actual',
            'P. Compra (S/)',
            'P. Venta (S/)',
            'Valor en stock (S/)',
        ];
    }

    public function map($product): array
    {
        return [
            $product->name,
            $product->category?->name  ?? '—',
            $product->laboratory?->name ?? '—',
            $product->sku ?? '—',
            $product->current_stock,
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
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '92400e'],
                ],
            ],
        ];
    }

    public function title(): string
    {
        return "Sin movimiento ({$this->days}d)";
    }
}
