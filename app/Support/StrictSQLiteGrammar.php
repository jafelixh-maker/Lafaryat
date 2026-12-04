<?php

namespace App\Support;

use Illuminate\Database\Query\Grammars\SQLiteGrammar;

/**
 * SQLite (local y pruebas) con identificadores entre `acentos graves`.
 *
 * Con comillas dobles, SQLite convierte una columna que no existe en un texto
 * y la consulta "funciona"; en MySQL (producción) esa misma consulta falla.
 * Con acentos graves SQLite también falla, igual que MySQL.
 */
class StrictSQLiteGrammar extends SQLiteGrammar
{
    protected function wrapValue($value)
    {
        if ($value === '*') {
            return $value;
        }

        return '`'.str_replace('`', '``', $value).'`';
    }
}
