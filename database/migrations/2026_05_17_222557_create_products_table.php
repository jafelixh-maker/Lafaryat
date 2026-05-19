<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')
                ->constrained()
                ->restrictOnDelete();
            $table->foreignId('laboratory_id')
                ->constrained()
                ->restrictOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('sku')->unique()->nullable();
            $table->string('barcode')->unique()->nullable();
            $table->string('active_ingredient')->nullable();  // Principio activo
            $table->string('presentation')->nullable();       // Tabletas, jarabe, cápsulas, etc.
            $table->string('concentration')->nullable();      // Ej: 500mg, 250ml
            $table->string('unit_measure');                   // Unidad de medida: unidad, caja, frasco
            $table->decimal('purchase_price', 10, 2)->default(0);
            $table->decimal('sale_price', 10, 2)->default(0);
            $table->integer('min_stock')->default(0);         // Stock mínimo para alertas
            $table->integer('current_stock')->default(0);     // Stock desnormalizado (suma de lotes activos)
            $table->text('description')->nullable();
            $table->boolean('requires_prescription')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
