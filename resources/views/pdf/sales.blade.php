<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:Arial,sans-serif; font-size:10px; color:#1f2937; }
        .header { background:#16a34a; color:white; padding:14px 20px; margin-bottom:14px; }
        .header h1 { font-size:15px; font-weight:bold; }
        .header p  { font-size:9px; opacity:.8; margin-top:2px; }
        .summary { display:table; width:100%; border-spacing:8px 0; padding:0 12px 12px; }
        .summary-item { display:table-cell; background:#f3f4f6; border-radius:6px; padding:8px 12px; }
        .summary-item .label { font-size:8px; color:#6b7280; text-transform:uppercase; }
        .summary-item .value { font-size:16px; font-weight:bold; color:#1f2937; margin-top:1px; }
        .content { padding:0 20px; }
        table { width:100%; border-collapse:collapse; }
        thead tr { background:#16a34a; color:white; }
        thead th { padding:6px 8px; text-align:left; font-size:9px; font-weight:bold; }
        tbody tr:nth-child(even) { background:#f9fafb; }
        tbody td { padding:5px 8px; border-bottom:1px solid #e5e7eb; font-size:9px; }
        .badge { display:inline-block; padding:1px 5px; border-radius:3px; font-size:8px; font-weight:bold; }
        .badge-sale { background:#dcfce7; color:#166534; }
        .badge-other { background:#f3f4f6; color:#374151; }
        .footer { margin-top:14px; padding:8px 20px; border-top:1px solid #e5e7eb; color:#9ca3af; font-size:8px; text-align:right; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Reporte de Ventas</h1>
        <p>Período: {{ $from }} — {{ $to }} · Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    <div class="summary">
        <div class="summary-item">
            <div class="label">Total salidas</div>
            <div class="value">{{ $departures->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="label">Total S/</div>
            <div class="value">{{ number_format($total, 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="label">Solo ventas</div>
            <div class="value">{{ number_format($departures->where('departure_type', 'sale')->sum('total_amount'), 2) }}</div>
        </div>
    </div>

    <div class="content">
        <table>
            <thead>
                <tr>
                    <th>N° movimiento</th><th>Fecha</th><th>Tipo</th>
                    <th>Cliente</th><th>RUC / DNI</th><th>Total</th><th>Realizado por</th>
                </tr>
            </thead>
            <tbody>
                @foreach($departures as $d)
                    @php
                        $typeLabels = ['sale'=>'Salida','transfer'=>'Transferencia','loss'=>'Merma','expired'=>'Baja'];
                    @endphp
                    <tr>
                        <td><strong>{{ $d->departure_number }}</strong></td>
                        <td>{{ \Carbon\Carbon::parse($d->departure_date)->format('d/m/Y') }}</td>
                        <td>
                            <span class="badge {{ $d->departure_type === 'sale' ? 'badge-sale' : 'badge-other' }}">
                                {{ $typeLabels[$d->departure_type] ?? $d->departure_type }}
                            </span>
                        </td>
                        <td>{{ $d->customer_name ?? '—' }}</td>
                        <td>{{ $d->customer_document ?? '—' }}</td>
                        <td><strong>S/ {{ number_format($d->total_amount, 2) }}</strong></td>
                        <td>{{ $d->user?->name ?? '—' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="footer">Total: {{ $departures->count() }} registros · S/ {{ number_format($total, 2) }}</div>
</body>
</html>
