<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:Arial,sans-serif; font-size:10px; color:#1f2937; }
        .header { background:#ea580c; color:white; padding:14px 20px; margin-bottom:14px; }
        .header h1 { font-size:15px; font-weight:bold; }
        .header p  { font-size:9px; opacity:.8; margin-top:2px; }
        .content { padding:0 20px; }
        table { width:100%; border-collapse:collapse; }
        thead tr { background:#ea580c; color:white; }
        thead th { padding:6px 8px; text-align:left; font-size:9px; font-weight:bold; }
        tbody tr:nth-child(even) { background:#f9fafb; }
        tbody td { padding:5px 8px; border-bottom:1px solid #e5e7eb; font-size:9px; }
        .footer { margin-top:14px; padding:8px 20px; border-top:1px solid #e5e7eb; color:#9ca3af; font-size:8px; text-align:right; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Productos Sin Rotación — {{ $days }} días</h1>
        <p>Generado el {{ now()->format('d/m/Y H:i') }}</p>
    </div>
    <div class="content">
        <table>
            <thead>
                <tr>
                    <th>Producto</th><th>Categoría</th><th>Laboratorio</th>
                    <th>Stock</th><th>P. Venta</th><th>Valor stock</th><th>Último movimiento</th>
                </tr>
            </thead>
            <tbody>
                @foreach($products as $p)
                    @php
                        $lastMov = \App\Models\StockMovement::where('product_id',$p->id)->latest('moved_at')->value('moved_at');
                    @endphp
                    <tr>
                        <td><strong>{{ $p->name }}</strong></td>
                        <td>{{ $p->category?->name ?? '—' }}</td>
                        <td>{{ $p->laboratory?->name ?? '—' }}</td>
                        <td>{{ $p->current_stock }}</td>
                        <td>S/ {{ number_format($p->sale_price,2) }}</td>
                        <td>S/ {{ number_format($p->current_stock * $p->purchase_price, 2) }}</td>
                        <td>{{ $lastMov ? \Carbon\Carbon::parse($lastMov)->format('d/m/Y') : 'Sin movimientos' }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
    <div class="footer">Total: {{ $products->count() }} productos sin rotación</div>
</body>
</html>
