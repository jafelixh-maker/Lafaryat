<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; font-size: 10px; color: #1f2937; }
        .header { padding: 14px 20px 8px; border-bottom: 2px solid #004f7d; margin-bottom: 10px; }
        .header .brand { font-size: 9px; font-weight: bold; color: #004f7d; letter-spacing: 1px; }
        .header h1 { font-size: 15px; margin-top: 2px; }
        .header p { font-size: 9px; color: #6b7280; margin-top: 2px; }
        .content { padding: 0 20px; }
        .totals { margin-bottom: 10px; font-size: 10px; color: #374151; }
        .totals b { color: #111827; }
        h2 { font-size: 11px; margin: 12px 0 4px; color: #003a5c; }
        h2 span { font-weight: normal; color: #6b7280; font-size: 9px; }
        table { width: 100%; border-collapse: collapse; }
        thead th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; font-size: 9px; }
        tbody td { padding: 4px 6px; border-bottom: 1px solid #e5e7eb; }
        .num { text-align: right; }
        .low { color: #b45309; font-weight: bold; }
        .out { color: #b91c1c; font-weight: bold; }
        .footer { margin-top: 14px; padding: 8px 20px; color: #9ca3af; font-size: 8px; text-align: right; }
    </style>
</head>

<body>
    <div class="header">
        <div class="brand">LAFARYAT</div>
        <h1>{{ $groups ? 'Stock por laboratorio' : 'Stock de productos' }}</h1>
        <p>Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>

    <div class="content">
        <p class="totals">
            Productos: <b>{{ $totalProducts }}</b> &nbsp;·&nbsp;
            Unidades: <b>{{ number_format($totalUnits) }}</b> &nbsp;·&nbsp;
            Stock bajo: <b>{{ $lowStock }}</b> &nbsp;·&nbsp;
            Sin stock: <b>{{ $outOfStock }}</b>
        </p>

        @php
            $sections = $groups ?? collect(['' => collect($products)]);
            $statusClass = fn ($s) => $s === 'Sin stock' ? 'out' : ($s === 'Stock bajo' ? 'low' : '');
        @endphp

        @foreach ($sections as $lab => $rows)
            @if ($groups)
                <h2>{{ $lab }} <span>· {{ count($rows) }} productos · {{ number_format(collect($rows)->sum('current_stock')) }} unidades</span></h2>
            @endif

            @foreach (collect($rows)->chunk(120) as $chunk)
                <table>
                    <thead>
                        <tr>
                            <th style="width: 60px">Código</th>
                            <th>Producto</th>
                            @unless ($groups)<th>Laboratorio</th>@endunless
                            <th>Categoría</th>
                            <th class="num" style="width: 50px">Stock</th>
                            <th class="num" style="width: 50px">Mínimo</th>
                            <th style="width: 65px">Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($chunk as $product)
                            <tr>
                                <td>{{ $product['sku'] }}</td>
                                <td>{{ $product['name'] }}</td>
                                @unless ($groups)<td>{{ $product['laboratory'] }}</td>@endunless
                                <td>{{ $product['category'] }}</td>
                                <td class="num"><b>{{ $product['current_stock'] }}</b></td>
                                <td class="num">{{ $product['min_stock'] }}</td>
                                <td class="{{ $statusClass($product['status']) }}">{{ $product['status'] }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            @endforeach
        @endforeach
    </div>

    <div class="footer">LAFARYAT · {{ $totalProducts }} productos</div>
</body>

</html>
