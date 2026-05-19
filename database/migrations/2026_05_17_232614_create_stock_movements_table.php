<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained()
                ->restrictOnDelete();
            $table->foreignId('batch_id')
                ->constrained()
                ->restrictOnDelete();
            $table->foreignId('user_id')
                ->constrained()
                ->restrictOnDelete();

            // Relación polimórfica: apunta a entry_details o exit_details
            $table->nullableMorphs('moveable');

            $table->enum('type', [
                'entry',       // Ingreso por compra
                'exit',        // Salida por venta
                'transfer',    // Despacho/transferencia
                'loss',        // Merma
                'expired',     // Baja por vencimiento
                'adjustment',  // Ajuste manual de inventario
            ]);

            // Positivo = entrada de stock | Negativo = salida de stock
            $table->integer('quantity');
            $table->integer('stock_before');   // Stock del lote antes del movimiento
            $table->integer('stock_after');    // Stock del lote después del movimiento

            $table->string('reference')->nullable(); // ENG-00001 / SAL-00001
            $table->text('notes')->nullable();
            $table->timestamp('moved_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
    }
};
