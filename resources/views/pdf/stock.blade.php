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
            background: #004f7d;
            color: white;
            padding: 10px 20px;
            margin-bottom: 12px;
            border-bottom: 5px solid #7cc242;
        }

        .header .brand {
            font-size: 9px;
            font-weight: bold;
            letter-spacing: 2px;
            color: #a9dc7a;
            text-transform: uppercase;
            margin-bottom: 3px;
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

        .summary {
            display: table;
            width: 100%;
            border-spacing: 8px 0;
            margin: 0 -8px 12px;
        }

        .summary-item {
            background: #f3f9ee;
            border-left: 4px solid #7cc242;
            border-radius: 6px;
            padding: 6px 12px;
            display: table-cell;
            width: 33%;
        }

        .summary-item .label {
            font-size: 9px;
            color: #6b7280;
            text-transform: uppercase;
        }

        .summary-item .value {
            font-size: 16px;
            font-weight: bold;
            color: #004f7d;
            margin-top: 1px;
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
            padding: 8px 10px;
            text-align: left;
            font-size: 10px;
            font-weight: bold;
        }

        tbody tr:nth-child(even) {
            background: #f3f9ee;
        }

        tbody td {
            padding: 6px 10px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 10px;
        }

        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
        }

        .badge-ok {
            background: #dcfce7;
            color: #166534;
        }

        .badge-low {
            background: #fef3c7;
            color: #92400e;
        }

        .badge-out {
            background: #fee2e2;
            color: #991b1b;
        }

        .footer {
            margin-top: 20px;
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
        <div class="brand">LAFARYAT · Gestión de almacén</div>
        <h1>Reporte de Stock Actual</h1>
        <p>Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    <div class="content">
        <div class="summary">
            <div class="summary-item">
                <div class="label">Total productos</div>
                <div class="value">{{ $totalProducts }}</div>
            </div>
            <div class="summary-item">
                <div class="label">Con stock</div>
                <div class="value" style="color: #4f9a1f;">{{ $totalProducts - $outOfStock }}</div>
            </div>
            <div class="summary-item">
                <div class="label">Sin stock</div>
                <div class="value" style="color: #dc2626;">{{ $outOfStock }}</div>
            </div>
        </div>

        @foreach (collect($products)->chunk(120) as $chunk)
        <table>
            <thead>
                <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Laboratorio</th>
                    <th>Código</th>
                    <th>Stock actual</th>
                    <th>Estado</th>
                    <th>P. Venta</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($chunk as $product)
                    @php
                        $isOut = $product['current_stock'] <= 0;
                        $isLow =
                            !$isOut && $product['min_stock'] > 0 && $product['current_stock'] <= $product['min_stock'];
                        $status = $isOut
                            ? ['label' => 'Sin stock', 'class' => 'badge-out']
                            : ($isLow
                                ? ['label' => 'Stock bajo', 'class' => 'badge-low']
                                : ['label' => 'Normal', 'class' => 'badge-ok']);
                    @endphp
                    <tr>
                        <td>{{ $product['name'] }}</td>
                        <td>{{ $product['category'] }}</td>
                        <td>{{ $product['laboratory'] }}</td>
                        <td>{{ $product['sku'] }}</td>
                        <td><strong>{{ $product['current_stock'] }}</strong></td>
                        <td><span class="badge {{ $status['class'] }}">{{ $status['label'] }}</span></td>
                        <td>S/ {{ $product['sale_price'] }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        @endforeach
    </div>

    <div class="footer">
        Total: {{ $totalProducts }} productos · LAFARYAT
    </div>
</body>

</html>
