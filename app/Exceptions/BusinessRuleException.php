<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Regla de negocio no cumplida (ej. borrar una categoría con productos).
 * Se muestra al usuario como aviso, no como error del servidor.
 */
class BusinessRuleException extends RuntimeException
{
}
