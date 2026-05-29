<?php

namespace App\Exports;

use App\Models\StockMovement;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use Illuminate\Support\Collection;

/**
 * Reporte de ventas (movimientos tipo 'exit') por período.
 * Hoja 1: detalle línea a línea.
 * Hoja 2: resumen por producto (total unidades y total S/).
 */
class SalesExport implements WithMultipleSheets
{
    public function __construct(
        private readonly ?string $dateFrom   = null,
        private readonly ?string $dateTo     = null,
        private readonly ?int    $productId  = null,
        private readonly ?int    $categoryId = null,
    ) {}

    public function sheets(): array
    {
        return [
            new SalesDetailSheet(
                dateFrom:   $this->dateFrom,
                dateTo:     $this->dateTo,
                productId:  $this->productId,
                categoryId: $this->categoryId,
            ),
            new SalesSummarySheet(
                dateFrom:   $this->dateFrom,
                dateTo:     $this->dateTo,
                productId:  $this->productId,
                categoryId: $this->categoryId,
            ),
        ];
    }
}

// ── Hoja de detalle ────────────────────────────────────────────────────────

class SalesDetailSheet implements
    FromQuery,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly ?string $dateFrom   = null,
        private readonly ?string $dateTo     = null,
        private readonly ?int    $productId  = null,
        private readonly ?int    $categoryId = null,
    ) {}

    public function query()
    {
        return StockMovement::with(['product.category', 'batch', 'user'])
            ->where('type', 'exit')
            ->when($this->productId,  fn($q) => $q->where('product_id', $this->productId))
            ->when($this->categoryId, fn($q) => $q->whereHas('product', fn($p) =>
                $p->where('category_id', $this->categoryId)
            ))
            ->when($this->dateFrom,   fn($q) => $q->whereDate('moved_at', '>=', $this->dateFrom))
            ->when($this->dateTo,     fn($q) => $q->whereDate('moved_at', '<=', $this->dateTo))
            ->orderBy('moved_at', 'desc');
    }

    public function headings(): array
    {
        return [
            'Fecha',
            'Hora',
            'Producto',
            'Categoría',
            'Lote',
            'Referencia',
            'Cantidad vendida',
            'P. Venta unit. (S/)',
            'Total (S/)',
            'Stock antes',
            'Stock después',
            'Usuario',
        ];
    }

    public function map($movement): array
    {
        $unitPrice = $movement->product?->sale_price ?? 0;
        $total     = $unitPrice * abs($movement->quantity);

        return [
            \Carbon\Carbon::parse($movement->moved_at)->format('d/m/Y'),
            \Carbon\Carbon::parse($movement->moved_at)->format('H:i'),
            $movement->product?->name ?? '—',
            $movement->product?->category?->name ?? '—',
            $movement->batch?->batch_number ?? '—',
            $movement->reference ?? '—',
            abs($movement->quantity),
            number_format($unitPrice, 2),
            number_format($total, 2),
            $movement->stock_before,
            $movement->stock_after,
            $movement->user?->name ?? '—',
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

    public function title(): string { return 'Detalle de ventas'; }
}

// ── Hoja de resumen por producto ───────────────────────────────────────────

class SalesSummarySheet implements
    FromQuery,
    WithHeadings,
    WithMapping,
    WithStyles,
    WithTitle,
    ShouldAutoSize
{
    public function __construct(
        private readonly ?string $dateFrom   = null,
        private readonly ?string $dateTo     = null,
        private readonly ?int    $productId  = null,
        private readonly ?int    $categoryId = null,
    ) {}

    public function query()
    {
        return StockMovement::with(['product.category'])
            ->selectRaw('product_id, SUM(ABS(quantity)) as total_qty, COUNT(*) as total_txn')
            ->where('type', 'exit')
            ->when($this->productId,  fn($q) => $q->where('product_id', $this->productId))
            ->when($this->categoryId, fn($q) => $q->whereHas('product', fn($p) =>
                $p->where('category_id', $this->categoryId)
            ))
            ->when($this->dateFrom,   fn($q) => $q->whereDate('moved_at', '>=', $this->dateFrom))
            ->when($this->dateTo,     fn($q) => $q->whereDate('moved_at', '<=', $this->dateTo))
            ->groupBy('product_id')
            ->orderByDesc('total_qty');
    }

    public function headings(): array
    {
        return [
            'Producto',
            'Categoría',
            'Unidades vendidas',
            'Nº transacciones',
            'P. Venta unit. (S/)',
            'Total ingresos (S/)',
        ];
    }

    public function map($row): array
    {
        $unitPrice = $row->product?->sale_price ?? 0;
        $total     = $unitPrice * $row->total_qty;

        return [
            $row->product?->name ?? '—',
            $row->product?->category?->name ?? '—',
            $row->total_qty,
            $row->total_txn,
            number_format($unitPrice, 2),
            number_format($total, 2),
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '166534']],
            ],
        ];
    }

    public function title(): string { return 'Resumen por producto'; }
}
