<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')
                ->constrained()
                ->restrictOnDelete();
            $table->string('batch_number');           // Número de lote del fabricante
            $table->date('manufacturing_date')->nullable();
            $table->date('expiration_date');
            $table->integer('initial_quantity');      // Cantidad con la que ingresó el lote
            $table->integer('current_quantity');      // Stock actual de este lote
            $table->enum('status', [
                'active',    // Disponible
                'expired',   // Vencido
                'depleted',  // Agotado
                'recalled',  // Retirado del mercado
            ])->default('active');
            $table->timestamps();
            $table->softDeletes();

            // Un producto no puede tener dos lotes con el mismo número
            $table->unique(['product_id', 'batch_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('batches');
    }
};
