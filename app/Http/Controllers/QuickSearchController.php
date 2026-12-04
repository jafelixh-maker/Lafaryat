<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Búsqueda rápida (Ctrl + K): stock disponible de un producto desde cualquier pantalla.
 * Solo lectura; la ven quienes pueden consultar productos o hacer pedidos.
 */
class QuickSearchController extends Controller
{
    public function __invoke(Request $request, OrderService $orders): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->can('products.view') || $user->can('orders.view') || $user->can('batches.view'), 403);

        $term = trim((string) $request->query('q', ''));

        if (mb_strlen($term) < 2) {
            return response()->json([]);
        }

        $products = Product::query()
            ->where('is_active', true)
            ->search($term)
            ->with(['laboratory:id,name', 'activeBatches'])
            ->orderByDesc('current_stock')
            ->orderBy('name')
            ->limit(8)
            ->get();

        $reserved = $orders->reserved($products->pluck('id')->all());

        return response()->json($products->map(function (Product $p) use ($reserved) {
            $next = $p->activeBatches->first(fn ($b) => $b->current_quantity > 0);

            return [
                'id' => $p->id,
                'code' => $p->sku,
                'name' => $p->name,
                'laboratory' => $p->laboratory?->name,
                'stock' => (int) $p->current_stock,
                'available' => max(0, (int) $p->current_stock - ($reserved[$p->id] ?? 0)),
                'lots' => $p->activeBatches->where('current_quantity', '>', 0)->count(),
                'next_lot' => $next?->batch_number,
                'next_expiration' => $next?->expiration_date?->toDateString(),
            ];
        }));
    }
}
