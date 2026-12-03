<?php

/**
 * Symfony 8 usa request_parse_body(), incorporada en PHP 8.4, para solicitudes
 * PUT/PATCH/DELETE. El entorno local del proyecto todavía ejecuta PHP 8.2/8.3.
 * Esta compatibilidad mantiene operativos los formularios JSON y urlencoded
 * hasta que el entorno sea actualizado a PHP 8.4.
 */
if (! function_exists('request_parse_body')) {
    function request_parse_body(?array $options = null): array
    {
        $post = $_POST;
        $files = $_FILES;
        $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));

        if (str_starts_with($contentType, 'application/x-www-form-urlencoded')) {
            parse_str((string) file_get_contents('php://input'), $post);
        }

        return [$post, $files];
    }
}
