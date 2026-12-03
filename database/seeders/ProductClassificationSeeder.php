<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductClassificationSeeder extends Seeder
{
    public function run(): void
    {
        $root = Category::firstOrCreate(
            ['name' => 'Medicamentos'],
            ['description' => 'Productos farmacéuticos de uso humano', 'is_active' => true],
        );

        $categories = collect([
            'Tabletas y comprimidos',
            'Cápsulas',
            'Inyectables',
            'Cremas y dermatológicos',
            'Soluciones y suspensiones orales',
            'Productos ginecológicos',
            'Productos rectales',
            'Otras presentaciones',
        ])->mapWithKeys(function (string $name) use ($root) {
            $category = Category::firstOrCreate(
                ['parent_id' => $root->id, 'name' => $name],
                ['description' => "Presentación farmacéutica: {$name}", 'is_active' => true],
            );

            return [$name => $category];
        });

        Product::whereHas('laboratory', fn ($query) => $query->whereIn('name', [
            'Droguería Tobal',
            'Laboratorio Markos',
            'Laboratorio Roxfarma',
        ]))->get()->each(function (Product $product) use ($categories) {
            $product->update([
                'category_id' => $categories[$this->categoryFor($product->name)]->id,
            ]);
        });

        $this->command->info('Productos clasificados por presentación farmacéutica.');
    }

    private function categoryFor(string $name): string
    {
        $value = Str::lower($name);

        return match (true) {
            Str::contains($value, ['óvulo', 'crema vaginal']) => 'Productos ginecológicos',
            Str::contains($value, ['sol. iny.', 'polvo y disolv. para sol. iny.', 'polvo para sol. iny.']) => 'Inyectables',
            Str::contains($value, ['cáps.', 'caps.']) => 'Cápsulas',
            Str::contains($value, ['tab.', 'comp.']) => 'Tabletas y comprimidos',
            Str::contains($value, ['susp. oral', 'sol. oral', 'elixir', 'polvo para susp. oral']) => 'Soluciones y suspensiones orales',
            Str::contains($value, ['sol. rectal']) => 'Productos rectales',
            Str::contains($value, ['crema', 'ung.', 'sol. tópica', 'champú', 'barniz uñas', 'pulv. cutánea']) => 'Cremas y dermatológicos',
            default => 'Otras presentaciones',
        };
    }
}
