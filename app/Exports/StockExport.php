<?php

namespace App\Exports;

use App\Models\Product;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class StockExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping, WithStyles, WithTitle
{
    public function __construct(private readonly array $filters = []) {}

    public function collection()
    {
        return Product::with(['category', 'laboratory'])
            ->active()
            ->when($this->filters['category_id'] ?? null, fn ($q, $v) => $q->where('category_id', $v))
            ->when($this->filters['laboratory_id'] ?? null, fn ($q, $v) => $q->where('laboratory_id', $v))
            ->when(($this->filters['status'] ?? '') === 'low_stock', fn ($q) => $q->lowStock()->where('current_stock', '>', 0))
            ->when(($this->filters['status'] ?? '') === 'normal', fn ($q) => $q->where('current_stock', '>', 0)->whereColumn('current_stock', '>', 'min_stock'))
            ->when(($this->filters['status'] ?? '') === 'out_of_stock', fn ($q) => $q->where('current_stock', '<=', 0))
            ->orderBy('name')
            ->get()
            // Por laboratorio: agrupados por laboratorio y luego por nombre
            ->when(($this->filters['group'] ?? '') === 'laboratory', fn ($c) => $c->sortBy(fn ($p) => ($p->laboratory?->name ?? '').'|'.$p->name)->values());
    }

    public function headings(): array
    {
        return ['Laboratorio', 'Código', 'Producto', 'Categoría', 'Stock', 'Mínimo', 'Estado'];
    }

    public function map($product): array
    {
        $isOut = $product->current_stock <= 0;
        $isLow = ! $isOut && $product->min_stock > 0 && $product->current_stock <= $product->min_stock;
        $status = $isOut ? 'Sin stock' : ($isLow ? 'Stock bajo' : 'Normal');

        return [
            $product->laboratory?->name ?? '—',
            $product->sku ?? '—',
            $product->name,
            $product->category?->name ?? '—',
            $product->current_stock,
            $product->min_stock,
            $status,
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '004f7d']],
            ],
        ];
    }

    public function title(): string
    {
        return 'Stock actual';
    }
}
