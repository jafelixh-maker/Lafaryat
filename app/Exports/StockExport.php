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

class StockExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithTitle, ShouldAutoSize
{
    public function __construct(private readonly array $filters = []) {}

    public function collection()
    {
        return Product::with(['category', 'laboratory'])
            ->active()
            ->when($this->filters['category_id']   ?? null, fn($q, $v) => $q->where('category_id',   $v))
            ->when($this->filters['laboratory_id'] ?? null, fn($q, $v) => $q->where('laboratory_id', $v))
            ->when(($this->filters['status'] ?? '') === 'low_stock',    fn($q) => $q->lowStock())
            ->when(($this->filters['status'] ?? '') === 'out_of_stock', fn($q) => $q->where('current_stock', '<=', 0))
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return ['Producto', 'Categoría', 'Laboratorio', 'SKU', 'Stock actual', 'Stock mínimo', 'Estado', 'P. Compra (S/)', 'P. Venta (S/)'];
    }

    public function map($product): array
    {
        $isOut  = $product->current_stock <= 0;
        $isLow  = !$isOut && $product->min_stock > 0 && $product->current_stock <= $product->min_stock;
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
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1e40af']],
            ],
        ];
    }

    public function title(): string
    {
        return 'Stock actual';
    }
}
