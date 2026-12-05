<?php

namespace App\Exports;

use App\Models\StockMovement;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class KardexExport implements
    FromQuery,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly ?int    $productId = null,
        private readonly ?string $dateFrom  = null,
        private readonly ?string $dateTo    = null,
        private readonly ?string $type      = null,
    ) {}

    public function query()
    {
        return StockMovement::with(['product', 'batch', 'user'])
            ->when($this->productId, fn($q) => $q->where('product_id', $this->productId))
            ->when($this->type,      fn($q) => $q->where('type', $this->type))
            ->when($this->dateFrom,  fn($q) => $q->whereDate('moved_at', '>=', $this->dateFrom))
            ->when($this->dateTo,    fn($q) => $q->whereDate('moved_at', '<=', $this->dateTo))
            ->orderBy('moved_at', 'desc');
    }

    public function headings(): array
    {
        return [
            'Fecha',
            'Hora',
            'Tipo',
            'Producto',
            'Lote',
            'N° movimiento',
            'Cantidad',
            'Stock antes',
            'Stock después',
            'Realizado por',
            'Notas',
        ];
    }

    public function map($movement): array
    {
        $typeLabels = [
            'entry'      => 'Ingreso',
            'exit'       => 'Salida',
            'transfer'   => 'Transferencia',
            'loss'       => 'Merma',
            'expired'    => 'Baja por vencimiento',
            'adjustment' => 'Ajuste',
        ];

        return [
            \Carbon\Carbon::parse($movement->moved_at)->format('d/m/Y'),
            \Carbon\Carbon::parse($movement->moved_at)->format('H:i'),
            $typeLabels[$movement->type] ?? $movement->type,
            $movement->product?->name ?? '—',
            $movement->batch?->batch_number ?? '—',
            $movement->reference ?? '—',
            $movement->quantity,
            $movement->stock_before,
            $movement->stock_after,
            $movement->user?->name ?? '—',
            $movement->notes ?? '—',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '004f7d'],
                ],
            ],
        ];
    }

    public function title(): string
    {
        return 'Kardex';
    }
}
