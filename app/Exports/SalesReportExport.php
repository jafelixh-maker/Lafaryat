<?php

namespace App\Exports;

use App\Models\Departure;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class SalesReportExport implements FromQuery, WithHeadings, WithMapping, WithStyles, WithTitle, ShouldAutoSize
{
    public function __construct(
        private readonly ?string $dateFrom = null,
        private readonly ?string $dateTo   = null,
    ) {}

    public function query()
    {
        $from = $this->dateFrom ? Carbon::parse($this->dateFrom) : Carbon::now()->startOfMonth();
        $to   = $this->dateTo   ? Carbon::parse($this->dateTo)->endOfDay() : Carbon::now()->endOfDay();

        return Departure::confirmed()
            ->with(['user', 'details'])
            ->whereBetween('departure_date', [$from, $to])
            ->orderBy('departure_date', 'desc');
    }

    public function headings(): array
    {
        return ['N° movimiento', 'Fecha', 'Tipo', 'Cliente', 'RUC / DNI', 'Ítems', 'Total (S/)', 'Realizado por'];
    }

    public function map($departure): array
    {
        $typeLabels = [
            'sale' => 'Salida',
            'transfer' => 'Transferencia',
            'loss' => 'Merma',
            'expired' => 'Baja por vencimiento',
        ];

        return [
            $departure->departure_number,
            Carbon::parse($departure->departure_date)->format('d/m/Y'),
            $typeLabels[$departure->departure_type] ?? $departure->departure_type,
            $departure->customer_name ?? '—',
            $departure->customer_document ?? '—',
            $departure->details->count(),
            number_format($departure->total_amount, 2),
            $departure->user?->name ?? '—',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '16a34a']],
            ],
        ];
    }

    public function title(): string
    {
        return 'Ventas';
    }
}
