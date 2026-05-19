<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laboratory_id')
                ->constrained()
                ->restrictOnDelete();
            $table->foreignId('user_id')
                ->constrained()
                ->restrictOnDelete();
            $table->string('entry_number')->unique();    // Correlativo: ENG-00001
            $table->string('invoice_number')->nullable(); // Nro de factura del proveedor
            $table->date('entry_date');
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->enum('status', [
                'draft',      // Borrador (aún editable)
                'confirmed',  // Confirmado (stock ya actualizado)
                'cancelled',  // Anulado
            ])->default('draft');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entries');
    }
};
