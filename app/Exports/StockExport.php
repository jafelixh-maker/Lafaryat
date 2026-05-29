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

class StockExport implements
    FromCollection,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly ?int    $categoryId    = null,
        private readonly ?int    $laboratoryId  = null,
        private readonly ?string $stockStatus   = null, // 'normal' | 'low' | 'out'
    ) {}

    public function collection()
    {
        return Product::with(['category', 'laboratory'])
            ->active()
            ->when($this->categoryId,   fn($q) => $q->where('category_id',   $this->categoryId))
            ->when($this->laboratoryId, fn($q) => $q->where('laboratory_id', $this->laboratoryId))
            ->when($this->stockStatus, function ($q) {
                return match ($this->stockStatus) {
                    'out'  => $q->where('current_stock', '<=', 0),
                    'low'  => $q->whereColumn('current_stock', '<=', 'min_stock')
                               ->where('current_stock', '>', 0)
                               ->where('min_stock', '>', 0),
                    'normal' => $q->where(fn($sq) =>
                                    $sq->whereColumn('current_stock', '>', 'min_stock')
                                       ->orWhere('min_stock', 0)
                                 )->where('current_stock', '>', 0),
                    default => $q,
                };
            })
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
            'Stock mínimo',
            'Estado stock',
            'P. Compra (S/)',
            'P. Venta (S/)',
        ];
    }

    public function map($product): array
    {
        $isLow  = $product->min_stock > 0 && $product->current_stock <= $product->min_stock;
        $isOut  = $product->current_stock <= 0;
        $status = $isOut ? 'Sin stock' : ($isLow ? 'Stock bajo' : 'Normal');

        return [
            $product->name,
            $product->category?->name ?? '—',
            $product->laboratory?->name ?? '—',
            $product->sku ?? '—',
            $product->current_stock,
            $product->min_stock,
            $status,
            number_format($product->purchase_price, 2),
            number_format($product->sale_price, 2),
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '1e40af'],
                ],
            ],
        ];
    }

    public function title(): string
    {
        return 'Stock actual';
    }
}
