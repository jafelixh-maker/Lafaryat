<?php

namespace App\Http\Requests\Category;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('categories.edit');
    }

    public function rules(): array
    {
        $categoryId = $this->route('category')->id;

        return [
            'parent_id' => [
                'nullable',
                'exists:categories,id',
                // No puede ser su propio padre
                Rule::notIn([$categoryId]),
            ],
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('categories', 'name')->ignore($categoryId),
            ],
            'description' => ['nullable', 'string', 'max:255'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'El nombre de la categoría es obligatorio.',
            'name.unique' => 'Ya existe una categoría con ese nombre.',
            'parent_id.not_in' => 'Una categoría no puede ser su propio padre.',
        ];
    }
}
