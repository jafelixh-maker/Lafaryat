<?php

namespace App\Services;

use App\Models\Laboratory;

class LaboratoryService
{
    public function create(array $data): Laboratory
    {
        return Laboratory::create($data);
    }

    public function update(Laboratory $laboratory, array $data): Laboratory
    {
        $laboratory->update($data);

        return $laboratory->fresh();
    }

    public function delete(Laboratory $laboratory): void
    {
        if ($laboratory->products()->exists()) {
            throw new \App\Exceptions\BusinessRuleException('No se puede eliminar el laboratorio porque tiene productos asignados.');
        }

        $laboratory->delete();
    }
}
