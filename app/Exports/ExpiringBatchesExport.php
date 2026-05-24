<?php

namespace App\Exports;

use App\Models\Batch;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class ExpiringBatchesExport implements
    FromQuery,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(private readonly int $days = 90) {}

    public function query()
    {
        return Batch::with(['product.laboratory', 'product.category'])
            ->active()
            ->expiringWithin($this->days)
            ->orderBy('expiration_date');
    }

    public function headings(): array
    {
        return [
            'Producto',
            'Categoría',
            'Laboratorio',
            'Nº Lote',
            'F. Vencimiento',
            'Días restantes',
            'Stock actual',
        ];
    }

    public function map($batch): array
    {
        $days = (int) \Carbon\Carbon::today()->diffInDays($batch->expiration_date, false);

        return [
            $batch->product?->name ?? '—',
            $batch->product?->category?->name ?? '—',
            $batch->product?->laboratory?->name ?? '—',
            $batch->batch_number,
            \Carbon\Carbon::parse($batch->expiration_date)->format('d/m/Y'),
            $days,
            $batch->current_quantity,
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
        return 'Lotes por vencer';
    }
}
