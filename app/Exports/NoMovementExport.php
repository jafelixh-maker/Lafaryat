<?php

namespace App\Exports;

use App\Models\Product;
use App\Models\StockMovement;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class NoMovementExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithTitle, ShouldAutoSize
{
    public function __construct(private readonly int $days = 30) {}

    public function collection()
    {
        $cutoff    = Carbon::now()->subDays($this->days);
        $activeIds = StockMovement::where('moved_at', '>=', $cutoff)->pluck('product_id')->unique();

        return Product::with(['category', 'laboratory'])
            ->active()
            ->where('current_stock', '>', 0)
            ->whereNotIn('id', $activeIds)
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return ['Producto', 'Categoría', 'Laboratorio', 'Stock actual', 'P. Venta (S/)', 'Valor stock (S/)', 'Último movimiento'];
    }

    public function map($product): array
    {
        $lastMovement = StockMovement::where('product_id', $product->id)->latest('moved_at')->value('moved_at');

        return [
            $product->name,
            $product->category?->name ?? '—',
            $product->laboratory?->name ?? '—',
            $product->current_stock,
            number_format($product->sale_price, 2),
            number_format($product->current_stock * $product->purchase_price, 2),
            $lastMovement ? Carbon::parse($lastMovement)->format('d/m/Y') : 'Sin movimientos',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'ea580c']],
            ],
        ];
    }

    public function title(): string
    {
        return 'Sin rotación';
    }
}
