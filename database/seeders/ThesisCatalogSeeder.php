<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Client;
use App\Models\Laboratory;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ThesisCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $category = Category::firstOrCreate(
            ['name' => 'Medicamentos'],
            ['description' => 'Productos farmacéuticos de uso humano', 'is_active' => true],
        );

        $tobal = Laboratory::updateOrCreate(
            ['ruc' => '20536926306'],
            [
                'name' => 'Droguería Tobal',
                'address' => 'Jr. Las Guirnaldas 302, Piso 2, Urb. Primavera, Santa Anita',
                'is_active' => true,
            ],
        );

        $markos = Laboratory::firstOrCreate(
            ['name' => 'Laboratorio Markos'],
            ['is_active' => true],
        );

        $roxfarma = Laboratory::firstOrCreate(
            ['name' => 'Laboratorio Roxfarma'],
            ['is_active' => true],
        );

        $this->seedProducts($tobal, $category, 'TOB', [
            'LUCIPRAL 40 mg Tab. gastrorr.',
            'DIVELAX 5 mg Tab. LR',
            'NEOFAST-F 2 mg Tab.',
            'VPRACOR 75 75 mg Tab. recub.',
            'NEOMYCOL 1 g/100 g Crema',
            'NEOSIL 1 g/100 g Crema',
            'NEOSIL 1 g/100 ml Sol. para pulv. cutánea',
            'NEOMYCOLPLUS 1 g/0,1 g/0,05 g/100 g Crema',
            'DEXAMETASONA FOSFATO TOBAL 4 mg/2 ml Sol. iny.',
            'NERICORT 4 mg Tab.',
            'NERICORT 4 mg Tab. recub.',
            'NERICORT 4 mg/2 ml Sol. iny.',
            'NERICORT F 8 mg/2 ml Sol. iny.',
            'NERILER 4 mg/2 ml Sol. iny.',
            'NOSIPREX 20 20 mg Tab.',
            'AZITHROBAL 200 mg/5 ml Polvo para susp. oral',
            'CEFTRIAXONA TOBAL 1 g Polvo para sol. iny.',
            'CIPROFLOXACINO TOBAL 500 mg Tab. recub.',
            'FLOXIPEN 500 mg Cáps.',
            'GENTAMICINA TOBAL 160 mg/2 ml Sol. iny.',
            'GENTAVAL 160 160 mg/2 ml Sol. iny.',
            'LIAMICIN 600 mg/2 ml Sol. iny.',
            'LIZELBAMOX 500 mg/125 mg Tab. recub.',
            'MIFLOXIN 500 mg Tab. recub.',
            'NERIMOX 500 mg Cáps.',
            'ROZIMIL 1 g Polvo y disolv. para sol. iny.',
            'XENOBIOTIC 1 g/4 ml Sol. iny.',
            'XENOFLOX 500 mg Tab. recub.',
            'XENOFLOX 750 750 mg Tab. recub.',
            'ZITHROLIN 500 mg Tab. recub.',
            'DICLOFAST 75 mg/3 ml Sol. iny.',
            'DICLOFENACO TOBAL 75 mg/3 ml Sol. iny.',
            'DOLIBREX 200 mg Cáps.',
            'DOLIBREX FORTE 400 mg Cáps.',
            'DOLO NEUROFAST FORTE Cáps.',
            'MISSTADOL 500 mg Tab. recub.',
            'NEOFENAC 75 mg/3 ml Sol. iny.',
            'NEOXICAM FORTE 15 mg Tab. recub.',
            'PRIMALGEZE 10 mg Tab. recub.',
            'VIXIFLAM 550 mg Comp. recub.',
            'ZERCOXA 120 mg Tab. recub.',
            'ZERCOXA 90 90 mg Tab. recub.',
            'ZERCOXA 90 mg Tab. recub.',
        ]);

        $this->seedProducts($markos, $category, 'MAR', [
            'MAGACID 400 mg/30 mg/5 ml Susp. oral',
            'MAGACID 800 mg/40 mg Tab.',
            'MYSTOL 200 mcg Tab.',
            'PANTOMARK 20 20 mg Tab. gastrorr.',
            'PANTOMARK 40 40 mg Tab. gastrorr.',
            'LAXOL 5 mg Tab.',
            'LAXOL 5 mg/5 ml Sol. oral',
            'LAXOVEN 16 g/6 g/100 ml Sol. rectal',
            'LIMONADA PURGANTE MARKOS - LIBRE DE CALORIAS 2,5 mg/100 mL',
            'LIMONADA PURGANTE MARKOS 2550 mg/2,5 mg/3000 mg/100 ml Sol. oral',
            'KALLOZIL 17 g/100 ml Sol. tópica',
            'KETONIL 2 g/100 ml Champú',
            'LOPROX 1 % Crema',
            'LOPROX 8 g/100 ml Barniz uñas',
            'MYCOSPOR 250 mg Comp.',
            'ADEPROST 0,4 mg Cáps. LP',
            'ADEPROST DUO 0,4 mg + 0,5 mg Cáps. LM',
            'ERGENIL 320 mg Cáps.',
            'MOTIVAL 20 mg Comp. recub.',
            'MOTIVAL 5 mg Comp. recub.',
            'PROSTAL 25 mg/80 mg Cáps.',
            'TRANQUINAL 30 mg Comp. recub.',
            'TRANQUINAL 60 mg Comp. recub.',
            'URONOR 100 mg Tab. recub.',
            'UROTAN-D 100 mg Tab. recub.',
            'UROTAN-D FORTE 200 mg Tab. recub.',
            'UROVALIDIN FORTE 200 mg Tab. recub.',
            'VENUX 100 mg Tab. recub.',
            'VENUX 50 mg Tab. recub.',
            'AMIKAZOL 1 g/4 ml Sol. iny.',
            'AMIKAZOL 500 mg/2 ml Sol. iny.',
            'BROADCEF 1 g Polvo y disolv. para sol. iny.',
            'CEFIXYL 100 mg/5 ml Polvo para susp. oral',
            'CEFIXYL 400 mg Tab. recub.',
            'CEFMARK 250 mg/5 ml Polvo para susp. oral',
            'CEFMARK 500 mg Cáps.',
            'CEFROM 100 mg/5 ml Polvo para susp. oral',
            'CEFROM 400 mg Tab. recub.',
        ]);

        $this->seedProducts($roxfarma, $category, 'ROX', [
            'CLOTRIMAZOL 1 % Sol. tópica',
            'CLOTRIMAZOL ROXFARMA 1 g/100 g Crema dérmica',
            'MICOMISIL 1 g/100 g Crema dérmica',
            'NEVERFUNGOL 1 % Crema dérmica',
            'SANISCALD 10000000 UI/20 g/100 g Ung.',
            'CLOTRIMAZOL ROXFARMA 2 g/100 g Crema vaginal',
            'GINACABA 2 g/100 g Crema vaginal',
            'MONILYA 2 g/100 g Crema vaginal',
            'NISTAFEM 100000 UI/500 mg Óvulo',
            'NISTATINA/METRONIDAZOL ROXFARMA 100000 UI/500 mg Óvulo',
            'POSULEN 90 mg Óvulo',
            'DEXAFLAM 0,5 mg/5 mL Elixir',
            'DEXAFLAM NF 2 mg/5 ml Sol. oral',
            'NISOFLAM 5 mg/5 ml Susp. oral',
            'SILAPRED 15 mg/5 ml Sol. oral',
            'SILAPRED 25 mg/5 ml Sol. oral',
            'VITAFLAM 0,5 mg/5 ml Elixir',
            'CIPROCALMEX 500 mg Comp. recub.',
            'CIPROCALMEX 500 mg Tab. recub.',
            'ROXTRIM FORTE 400 mg/80 mg/5 ml Susp. oral',
            'ROXTRIM FORTE 800 mg/160 mg Comp.',
            'ROXTRIM FORTE 800 mg/160 mg Tab. recub.',
            'ROXTRIM PEDIATRICO 200 mg/40 mg/5 ml Susp. oral',
            'URITOINA 25 mg/5 ml Susp. oral',
            'VICLORAX 100 mg Cáps.',
            'ZITOMINA 500 mg Tab. recub.',
        ]);

        $this->seedClients();

        $this->command->info('Catálogo de tesis cargado: laboratorios, medicamentos y clientes.');
    }

    private function seedProducts(Laboratory $laboratory, Category $category, string $prefix, array $names): void
    {
        foreach (array_values(array_unique($names)) as $index => $name) {
            Product::firstOrCreate(
                ['laboratory_id' => $laboratory->id, 'name' => $name],
                [
                    'category_id' => $category->id,
                    'slug' => Str::slug($laboratory->name.'-'.$name),
                    'sku' => sprintf('%s-%03d', $prefix, $index + 1),
                    'purchase_price' => 0,
                    'sale_price' => 0,
                    'min_stock' => 10,
                    'current_stock' => 0,
                    'description' => 'Medicamento del catálogo de '.$laboratory->name.'.',
                    'is_active' => true,
                ],
            );
        }
    }

    private function seedClients(): void
    {
        $clients = [
            'Cañete' => ['Botica Leofarma', 'Botica Odifarma', 'Botica Sofia', 'Botica VaneFarma', 'Botica Fatima', 'Botica Farma Lunahuaná', 'Botica Leo Midas', 'Botica FarmaPlus', 'Botica Cristel'],
            'Pisco' => ['Botica Dentis', 'Botica Independencia', 'Botica Noelia', 'Botica Choccña', 'Botica Guicela JyF', 'Botica Farmagut', 'Farmacia Angeles1', 'Farmacia Mary'],
            'Ica' => ['Botica', 'Clinica los Cairos', 'Botica Efrend', 'Botica Vicfarma', 'Botica Mailen', 'Botica Hogar y salud', 'Botica Jesus mi sanador', 'Botica la roca'],
        ];

        foreach ($clients as $province => $names) {
            foreach ($names as $name) {
                Client::updateOrCreate(
                    ['name' => $name],
                    ['province' => $province, 'is_active' => true],
                );
            }
        }
    }
}
