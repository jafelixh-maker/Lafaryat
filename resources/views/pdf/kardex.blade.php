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
            background: #004f7d;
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

        .filters {
            padding: 0 20px 12px;
            font-size: 10px;
            color: #6b7280;
        }

        .content {
            padding: 0 20px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        thead tr {
            background: #004f7d;
            color: white;
        }

        thead th {
            padding: 7px 8px;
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

        .positive {
            color: #16a34a;
            font-weight: bold;
        }

        .negative {
            color: #dc2626;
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
        <h1>Kardex — Historial de Movimientos</h1>
        <p>Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    @if ($filters)
        <div class="filters">
            Filtros aplicados:
            @if ($filters['product'])
                Producto: <strong>{{ $filters['product'] }}</strong>
            @endif
            @if ($filters['date_from'])
                · Desde: <strong>{{ $filters['date_from'] }}</strong>
            @endif
            @if ($filters['date_to'])
                · Hasta: <strong>{{ $filters['date_to'] }}</strong>
            @endif
            @if ($filters['type'])
                · Tipo: <strong>{{ $filters['type'] }}</strong>
            @endif
        </div>
    @endif

    <div class="content">
        @foreach ($movements->chunk(120) as $chunk)
        <table>
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Producto</th>
                    <th>Lote</th>
                    <th>N° movimiento</th>
                    <th>Cantidad</th>
                    <th>Antes</th>
                    <th>Después</th>
                    <th>Realizado por</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($chunk as $m)
                    @php
                        $typeLabels = [
                            'entry' => 'Ingreso',
                            'exit' => 'Salida',
                            'transfer' => 'Transferencia',
                            'loss' => 'Merma',
                            'expired' => 'Baja venc.',
                            'adjustment' => 'Ajuste',
                        ];
                    @endphp
                    <tr>
                        <td>{{ $m['date'] }}</td>
                        <td>{{ $typeLabels[$m['type']] ?? $m['type'] }}</td>
                        <td>{{ $m['product'] }}</td>
                        <td class="mono">{{ $m['batch'] }}</td>
                        <td class="mono">{{ $m['reference'] }}</td>
                        <td class="{{ $m['quantity'] > 0 ? 'positive' : 'negative' }}">
                            {{ $m['quantity'] > 0 ? '+' : '' }}{{ $m['quantity'] }}
                        </td>
                        <td>{{ $m['stock_before'] }}</td>
                        <td><strong>{{ $m['stock_after'] }}</strong></td>
                        <td>{{ $m['user'] }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        @endforeach
    </div>

    <div class="footer">
        Total: {{ $movements->count() }} movimientos
        @if (!empty($truncated))
            · Se muestran los {{ $movements->count() }} más recientes de {{ $truncated }}. Filtra por fechas o producto para ver el resto.
        @endif
    </div>
</body>

</html>
