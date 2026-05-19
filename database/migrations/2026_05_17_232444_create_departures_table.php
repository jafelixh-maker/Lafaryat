<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained()
                ->restrictOnDelete();
            $table->string('departure_number')->unique();      // Correlativo: SAL-00001
            $table->string('customer_document')->nullable();   // DNI o RUC
            $table->string('customer_name')->nullable();
            $table->enum('customer_document_type', [
                'dni',
                'ruc',
                'ce',
                'passport',
                'other',
            ])->nullable();
            $table->enum('departure_type', [
                'sale',      // Venta directa
                'transfer',  // Despacho/transferencia
                'loss',      // Merma
                'expired',   // Baja por vencimiento
            ])->default('sale');
            $table->date('departure_date');
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->enum('status', [
                'draft',      // Borrador (carrito aún no confirmado)
                'confirmed',  // Confirmado (stock ya descontado)
                'cancelled',  // Anulado (stock revertido)
            ])->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('departures');
    }
};
