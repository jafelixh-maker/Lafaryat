<?php

namespace Tests\Feature;

use App\Models\Batch;
use App\Models\Category;
use App\Models\Client;
use App\Models\Laboratory;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrdersTest extends TestCase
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
            'sku' => '00001',
            'sale_price' => 2.5,
            'is_active' => true,
        ]);
        Batch::create(['product_id' => $this->product->id, 'batch_number' => 'L1', 'expiration_date' => now()->addYear(), 'initial_quantity' => 10, 'current_quantity' => 10, 'status' => 'active']);
        $this->product->recalculateStock();

        $this->client = Client::create(['name' => 'Botica Central', 'is_active' => true]);
    }

    private function user(string $role): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    public function test_sales_rep_creates_an_order_within_referential_stock(): void
    {
        $rep = $this->user('sales_rep');

        $this->actingAs($rep)->post(route('orders.store'), [
            'client_id' => $this->client->id,
            'items' => [['product_id' => $this->product->id, 'quantity' => 8]],
        ])->assertSessionHasNoErrors()->assertSessionHas('success');

        $this->assertSame('pending', Order::first()->status);

        // Solo quedan 2 de referencia: un segundo pedido de 3 se bloquea
        $this->actingAs($this->user('sales_rep'))->post(route('orders.store'), [
            'client_id' => $this->client->id,
            'items' => [['product_id' => $this->product->id, 'quantity' => 3]],
        ])->assertSessionHas('error');

        $this->assertSame(1, Order::count());
    }

    public function test_warehouse_takes_and_confirms_an_order_partially(): void
    {
        $rep = $this->user('sales_rep');
        $this->actingAs($rep)->post(route('orders.store'), [
            'client_id' => $this->client->id,
            'items' => [['product_id' => $this->product->id, 'quantity' => 6]],
        ]);
        $order = Order::first();

        $warehouse = $this->user('employee');
        $this->actingAs($warehouse)->patch(route('orders.take', $order))->assertSessionHas('success');
        $this->assertSame('taken', $order->fresh()->status);

        // El representante ya no puede anularlo
        $this->actingAs($rep)->patch(route('orders.cancel', $order))->assertSessionHas('error');

        $item = $order->items()->first();
        $this->actingAs($warehouse)->patch(route('orders.confirm', $order), [
            'items' => [$item->id => 4],
        ])->assertSessionHas('success');

        $order->refresh();
        $this->assertSame('partial', $order->status);
        $this->assertNotNull($order->departure_id);
        $this->assertSame(6, $this->product->fresh()->current_stock);
    }

    public function test_sales_rep_cannot_open_warehouse_screen(): void
    {
        $this->actingAs($this->user('sales_rep'))
            ->get(route('orders.processing'))
            ->assertForbidden();
    }

    public function test_deleting_a_category_with_products_shows_a_message_instead_of_an_error(): void
    {
        $admin = $this->user('super_admin');

        $this->actingAs($admin)
            ->from(route('categories.index'))
            ->delete(route('categories.destroy', $this->product->category_id))
            ->assertRedirect(route('categories.index'))
            ->assertSessionHas('error');

        $this->assertNotSoftDeleted('categories', ['id' => $this->product->category_id]);
    }

    public function test_super_admin_profile_cannot_be_changed(): void
    {
        $root = $this->user('super_admin');

        $this->actingAs($root)->put(route('users.update', $root), [
            'name' => $root->name,
            'username' => 'root.user',
            'role' => 'employee',
            'is_active' => false,
        ]);

        $root->refresh();
        $this->assertTrue($root->hasRole('super_admin'));
        $this->assertTrue($root->is_active);
    }
}
