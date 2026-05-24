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
            font-size: 11px;
            color: #1f2937;
        }

        .header {
            background: #dc2626;
            color: white;
            padding: 16px 20px;
            margin-bottom: 16px;
        }

        .header h1 {
            font-size: 16px;
            font-weight: bold;
        }

        .header p {
            font-size: 10px;
            opacity: 0.8;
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
            background: #dc2626;
            color: white;
        }

        thead th {
            padding: 8px 10px;
            text-align: left;
            font-size: 10px;
            font-weight: bold;
        }

        tbody tr:nth-child(even) {
            background: #f9fafb;
        }

        tbody td {
            padding: 6px 10px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 10px;
        }

        .urgent {
            color: #dc2626;
            font-weight: bold;
        }

        .warning {
            color: #d97706;
            font-weight: bold;
        }

        .mono {
            font-family: monospace;
        }

        .footer {
            margin-top: 16px;
            padding: 10px 20px;
            border-top: 1px solid #e5e7eb;
            color: #9ca3af;
            font-size: 9px;
            text-align: right;
        }
    </style>
</head>

<body>
    <div class="header">
        <h1>Lotes Próximos a Vencer — {{ $days }} días</h1>
        <p>Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    <div class="content">
        <table>
            <thead>
                <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Laboratorio</th>
                    <th>Nº Lote</th>
                    <th>F. Vencimiento</th>
                    <th>Días restantes</th>
                    <th>Stock actual</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($batches as $batch)
                    @php
                        $days = (int) \Carbon\Carbon::today()->diffInDays($batch->expiration_date, false);
                        $class = $days <= 7 ? 'urgent' : 'warning';
                    @endphp
                    <tr>
                        <td>{{ $batch->product?->name ?? '—' }}</td>
                        <td>{{ $batch->product?->category?->name ?? '—' }}</td>
                        <td>{{ $batch->product?->laboratory?->name ?? '—' }}</td>
                        <td class="mono">{{ $batch->batch_number }}</td>
                        <td>{{ \Carbon\Carbon::parse($batch->expiration_date)->format('d/m/Y') }}</td>
                        <td class="{{ $class }}">{{ $days }}d</td>
                        <td>{{ $batch->current_quantity }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="footer">
        Total: {{ $batches->count() }} lotes
    </div>
</body>

</html>
