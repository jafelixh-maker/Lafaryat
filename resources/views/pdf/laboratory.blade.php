<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: Arial, sans-serif;
            font-size: 10px;
            color: #1f2937;
        }

        .header {
            background: #2563eb;
            color: white;
            padding: 14px 20px;
            margin-bottom: 14px;
        }

        .header h1 {
            font-size: 15px;
            font-weight: bold;
        }

        .header p {
            font-size: 9px;
            opacity: .8;
            margin-top: 2px;
        }

        .content {
            padding: 0 20px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        thead tr {
            background: #2563eb;
            color: white;
        }

        thead th {
            padding: 6px 8px;
            text-align: left;
            font-size: 9px;
            font-weight: bold;
        }

        tbody tr:nth-child(even) {
            background: #f9fafb;
        }

        tbody td {
            padding: 5px 8px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 9px;
        }

        .footer {
            margin-top: 14px;
            padding: 8px 20px;
            border-top: 1px solid #e5e7eb;
            color: #9ca3af;
            font-size: 8px;
            text-align: right;
        }
    </style>
</head>

<body>
    <div class="header">
        <h1>Reporte por Laboratorio / Proveedor</h1>
        <p>Período: {{ $from }} — {{ $to }} · Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>
    <div class="content">
        <table>
            <thead>
                <tr>
                    <th>Laboratorio</th>
                    <th>RUC</th>
                    <th>Contacto</th>
                    <th>Productos</th>
                    <th>Ingresos en período</th>
                    <th>Total comprado (S/)</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($laboratories as $lab)
                    @php
                        $dateFrom = \Carbon\Carbon::createFromFormat('d/m/Y', $from)->startOfDay();
                        $dateTo = \Carbon\Carbon::createFromFormat('d/m/Y', $to)->endOfDay();

                        $entries = \App\Models\Entry::confirmed()
                            ->where('laboratory_id', $lab->id)
                            ->whereBetween('entry_date', [$dateFrom, $dateTo]);
                    @endphp
                    <tr>
                        <td><strong>{{ $lab->name }}</strong></td>
                        <td>{{ $lab->ruc ?? '—' }}</td>
                        <td>{{ $lab->contact_name ?? '—' }}</td>
                        <td>{{ $lab->products_count ?? 0 }}</td>
                        <td>{{ $entries->count() }}</td>
                        <td><strong>S/ {{ number_format($entries->sum('total_amount'), 2) }}</strong></td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
    <div class="footer">Total: {{ $laboratories->count() }} laboratorios</div>
</body>

</html>
