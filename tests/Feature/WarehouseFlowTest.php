<?php

namespace Tests\Feature;

use App\Models\Batch;
use App\Models\Category;
use App\Models\Client;
use App\Models\Departure;
use App\Models\Entry;
use App\Models\Laboratory;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\Barcode;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Códigos de barras, salidas e ingresos confirmados al guardar y la pantalla de "Atender pedidos".
 */
class WarehouseFlowTest extends TestCase
{
    use RefreshDatabase;

    private Product $product;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);

        $category = Category::create(['name' => 'Tabletas', 'is_active' => true]);
        $lab = Laboratory::create(['name' => 'Lab Uno', 'ruc' => '20123456789', 'phone' => '999', 'is_active' => true]);
        $this->product = Product::create([
            'category_id' => $category->id,
            'laboratory_id' => $lab->id,
            'name' => 'Paracetamol 500',
            'sku' => '00107',
            'sale_price' => 2.5,
            'is_active' => true,
        ]);

        // Dos lotes: el que vence antes debe salir primero (FEFO)
        Batch::create(['product_id' => $this->product->id, 'batch_number' => 'TARDE', 'expiration_date' => now()->addYears(2), 'initial_quantity' => 10, 'current_quantity' => 10, 'status' => 'active']);
        Batch::create(['product_id' => $this->product->id, 'batch_number' => 'PRONTO', 'expiration_date' => now()->addMonths(6), 'initial_quantity' => 5, 'current_quantity' => 5, 'status' => 'active']);
        $this->product->recalculateStock();

        $this->client = Client::create(['name' => 'Botica Central', 'is_active' => true]);
    }

    private function user(string $role): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    public function test_new_products_get_a_valid_internal_ean13_barcode(): void
    {
        $code = $this->product->fresh()->barcode;

        $this->assertSame('2000000001074', $code); // "20" + código 00107 + dígito verificador
        $this->assertSame((int) substr($code, -1), Barcode::checkDigit(substr($code, 0, 12)));

        $withoutNumericCode = Product::create([
            'category_id' => $this->product->category_id,
            'laboratory_id' => $this->product->laboratory_id,
            'name' => 'Producto sin código numérico',
            'sku' => 'ABC-1',
            'is_active' => true,
        ]);

        $this->assertStringStartsWith('29', $withoutNumericCode->fresh()->barcode);
        $this->assertSame(13, strlen($withoutNumericCode->fresh()->barcode));
    }

    public function test_a_departure_can_discount_stock_when_saved(): void
    {
        $chief = $this->user('warehouse_chief');
        $soon = Batch::where('batch_number', 'PRONTO')->first();

        $this->actingAs($chief)->post(route('departures.store'), [
            'client_id' => $this->client->id,
            'departure_date' => now()->toDateString(),
            'auto_confirm' => true,
            'details' => [['product_id' => $this->product->id, 'batch_id' => $soon->id, 'quantity' => 3, 'unit_price' => 2.5]],
        ])->assertSessionHasNoErrors()->assertSessionHas('success');

        $this->assertSame('confirmed', Departure::first()->status);
        $this->assertSame(2, $soon->fresh()->current_quantity);
        $this->assertSame(12, $this->product->fresh()->current_stock);
    }

    public function test_a_departure_without_auto_confirm_stays_as_draft(): void
    {
        $this->actingAs($this->user('warehouse_chief'))->post(route('departures.store'), [
            'client_id' => $this->client->id,
            'departure_date' => now()->toDateString(),
            'details' => [['product_id' => $this->product->id, 'batch_id' => Batch::first()->id, 'quantity' => 1, 'unit_price' => 2.5]],
        ])->assertSessionHasNoErrors();

        $this->assertSame('draft', Departure::first()->status);
        $this->assertSame(15, $this->product->fresh()->current_stock);
    }

    public function test_an_entry_can_add_stock_when_saved(): void
    {
        $this->actingAs($this->user('warehouse_chief'))->post(route('entries.store'), [
            'document_type' => 'factura',
            'invoice_number' => 'F001-123',
            'entry_date' => now()->toDateString(),
            'auto_confirm' => true,
            'details' => [[
                'product_id' => $this->product->id,
                'batch_id' => null,
                'batch_number' => 'NUEVO1',
                'expiration_date' => now()->addYear()->toDateString(),
                'quantity' => 20,
                'unit_price' => 1.2,
            ]],
        ])->assertSessionHasNoErrors()->assertSessionHas('success');

        $this->assertSame('confirmed', Entry::first()->status);
        $this->assertSame(35, $this->product->fresh()->current_stock);
        $this->assertSame(20, Batch::where('batch_number', 'NUEVO1')->first()->current_quantity);
    }

    public function test_warehouse_screen_shows_barcode_and_fefo_lots_for_open_orders(): void
    {
        $this->actingAs($this->user('sales_rep'))->post(route('orders.store'), [
            'client_id' => $this->client->id,
            'items' => [['product_id' => $this->product->id, 'quantity' => 7]],
        ])->assertSessionHas('success');

        $this->actingAs($this->user('employee'))
            ->get(route('orders.processing'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Departures/orders')
                ->where('open.0.items.0.barcode', '2000000001074')
                ->where('open.0.items.0.code', '00107')
                ->where('open.0.items.0.stock', 15)
                ->where('open.0.items.0.lots.0.number', 'PRONTO')
                ->where('open.0.items.0.lots.1.number', 'TARDE')
            );
    }

    public function test_confirming_an_order_takes_units_from_the_lot_that_expires_first(): void
    {
        $this->actingAs($this->user('sales_rep'))->post(route('orders.store'), [
            'client_id' => $this->client->id,
            'items' => [['product_id' => $this->product->id, 'quantity' => 7]],
        ]);
        $order = Order::first();
        $warehouse = $this->user('employee');

        $this->actingAs($warehouse)->patch(route('orders.take', $order));
        $this->actingAs($warehouse)->patch(route('orders.confirm', $order), [
            'items' => [$order->items()->first()->id => 7],
        ])->assertSessionHas('success');

        $this->assertSame('confirmed', $order->fresh()->status);
        $this->assertSame(0, Batch::where('batch_number', 'PRONTO')->first()->current_quantity);
        $this->assertSame(8, Batch::where('batch_number', 'TARDE')->first()->current_quantity);
    }
}
