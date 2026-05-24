<?php

namespace App\Console\Commands;

use App\Services\BatchService;
use Illuminate\Console\Command;

class MarkExpiredBatches extends Command
{
    protected $signature   = 'batches:mark-expired';
    protected $description = 'Marca como vencidos los lotes cuya fecha de vencimiento ya pasó';

    public function __construct(private readonly BatchService $service)
    {
        parent::__construct();
    }

    public function handle(): int
    {
        $this->info('Verificando lotes vencidos...');

        $count = $this->service->markExpiredBatches();

        if ($count === 0) {
            $this->info('✓ No hay lotes vencidos nuevos.');
        } else {
            $this->warn("⚠ Se marcaron {$count} lote(s) como vencidos.");
        }

        return Command::SUCCESS;
    }
}
