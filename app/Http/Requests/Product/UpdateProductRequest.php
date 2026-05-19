<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('products.edit');
    }

    public function rules(): array
    {
        $productId = $this->route('product')->id;

        return [
            'category_id' => ['required', 'exists:categories,id'],
            'laboratory_id' => ['required', 'exists:laboratories,id'],
            'name' => ['required', 'string', 'max:200'],
            'sku' => ['nullable', 'string', 'max:50', Rule::unique('products', 'sku')->ignore($productId)],
            'barcode' => ['nullable', 'string', 'max:50', Rule::unique('products', 'barcode')->ignore($productId)],
            'active_ingredient' => ['nullable', 'string', 'max:200'],
            'presentation' => ['nullable', 'string', 'max:100'],
            'concentration' => ['nullable', 'string', 'max:50'],
            'unit_measure' => ['required', 'string', 'max:50'],
            'purchase_price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['required', 'numeric', 'min:0'],
            'min_stock' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string'],
            'requires_prescription' => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'category_id.required' => 'La categoría es obligatoria.',
            'laboratory_id.required' => 'El laboratorio/proveedor es obligatorio.',
            'name.required' => 'El nombre del producto es obligatorio.',
            'sku.unique' => 'Ya existe un producto con ese SKU.',
            'barcode.unique' => 'Ya existe un producto con ese código de barras.',
            'unit_measure.required' => 'La unidad de medida es obligatoria.',
            'purchase_price.required' => 'El precio de compra es obligatorio.',
            'sale_price.required' => 'El precio de venta es obligatorio.',
            'min_stock.required' => 'El stock mínimo es obligatorio.',
        ];
    }
}
