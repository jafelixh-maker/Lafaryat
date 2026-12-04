<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pedidos de los representantes de ventas.
 * Estados: pending → taken → confirmed / partial / rejected; cancelled si el representante lo anula.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number')->unique();          // PED-00001
            $table->foreignId('client_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();   // representante
            $table->string('status', 20)->default('pending')->index();
            $table->text('notes')->nullable();                 // nota del representante
            $table->foreignId('taken_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('taken_at')->nullable();
            $table->timestamp('processed_at')->nullable();     // confirmado o rechazado
            $table->text('warehouse_notes')->nullable();       // nota o motivo de almacén
            $table->foreignId('departure_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('quantity');               // pedido
            $table->unsignedInteger('confirmed_quantity')->nullable(); // atendido por almacén
            $table->decimal('unit_price', 10, 2)->default(0);
            $table->timestamps();

            $table->index(['product_id', 'order_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
