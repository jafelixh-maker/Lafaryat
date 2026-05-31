<?php

namespace App\Exports;

use App\Models\Entry;
use App\Models\Laboratory;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class LaboratoryReportExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithTitle, ShouldAutoSize
{
    public function __construct(
        private readonly ?int    $laboratoryId = null,
        private readonly ?string $dateFrom     = null,
        private readonly ?string $dateTo       = null,
    ) {}

    public function collection()
    {
        return Laboratory::active()
            ->when($this->laboratoryId, fn($q) => $q->where('id', $this->laboratoryId))
            ->withCount('products')
            ->get();
    }

    public function headings(): array
    {
        return ['Laboratorio', 'RUC', 'Contacto', 'Productos', 'Ingresos en período', 'Total comprado (S/)'];
    }

    public function map($lab): array
    {
        $from = $this->dateFrom ? Carbon::parse($this->dateFrom) : Carbon::now()->startOfMonth();
        $to   = $this->dateTo   ? Carbon::parse($this->dateTo)->endOfDay() : Carbon::now()->endOfDay();

        $entries  = Entry::confirmed()->where('laboratory_id', $lab->id)->whereBetween('entry_date', [$from, $to]);

        return [
            $lab->name,
            $lab->ruc ?? '—',
            $lab->contact_name ?? '—',
            $lab->products_count,
            $entries->count(),
            number_format($entries->sum('total_amount'), 2),
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '2563eb']],
            ],
        ];
    }

    public function title(): string
    {
        return 'Laboratorios';
    }
}
