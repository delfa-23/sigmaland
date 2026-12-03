<?php

namespace App\Http\Controllers;

use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'location' => ['nullable', 'string', 'max:255'],
            'type' => ['nullable', Rule::in(['Subsidi', 'Hunian', 'Komersial', 'Kavling'])],
            'price_range' => ['nullable', Rule::in(['under-300', '300-800', 'over-800'])],
        ]);

        $filters = [
            'location' => trim($filters['location'] ?? ''),
            'type' => $filters['type'] ?? '',
            'price_range' => $filters['price_range'] ?? '',
        ];

        $properties = Property::query()
            ->select([
                'id',
                'slug',
                'title',
                'location',
                'type',
                'price',
                'status',
                'land_area',
                'building_area',
                'bedrooms',
                'bathrooms',
                'description',
                'main_image',
            ])
            ->withMin('residentialLots as starting_price', 'price')
            ->when(
                $filters['location'] !== '',
                fn ($query) => $query->where('location', 'like', '%'.$filters['location'].'%'),
            )
            ->when($filters['type'] !== '', fn ($query) => $query->where('type', $filters['type']))
            ->when(
                $filters['price_range'] === 'under-300',
                fn ($query) => $query->where('price', '<', 300_000_000),
            )
            ->when(
                $filters['price_range'] === '300-800',
                fn ($query) => $query->whereBetween('price', [300_000_000, 800_000_000]),
            )
            ->when(
                $filters['price_range'] === 'over-800',
                fn ($query) => $query->where('price', '>', 800_000_000),
            )
            ->orderBy('id')
            ->get();

        $properties->each(function (Property $property): void {
            if (
                ! $property->isHousingDevelopment()
                || ($property->starting_price === null && $property->price > 0)
            ) {
                $property->setAttribute('starting_price', $property->price);
            }
        });

        return Inertia::render('Welcome', [
            'properties' => $properties,
            'filters' => $filters,
        ]);
    }

    public function show(Property $property): Response
    {
        if ($property->isHousingDevelopment()) {
            $property->load([
                'residentialBlocks' => fn ($query) => $query->orderBy('name'),
                'residentialBlocks.residentialLots' => fn ($query) => $query->orderBy('lot_number'),
            ]);
        }
        $property->load(['nearbyPlaces']);

        $relatedProperties = Property::query()
            ->where('type', $property->type)
            ->whereKeyNot($property->getKey())
            ->orderBy('id')
            ->limit(3)
            ->get([
                'id',
                'slug',
                'title',
                'location',
                'type',
                'price',
                'status',
                'main_image',
            ]);

        if ($relatedProperties->count() < 3) {
            $relatedProperties = $relatedProperties->concat(
                Property::query()
                    ->whereKeyNot($property->getKey())
                    ->whereNotIn('id', $relatedProperties->modelKeys())
                    ->orderBy('id')
                    ->limit(3 - $relatedProperties->count())
                    ->get([
                        'id',
                        'slug',
                        'title',
                        'location',
                        'type',
                        'price',
                        'status',
                        'main_image',
                    ]),
            );
        }

        return Inertia::render('Properties/Show', [
            'property' => $property,
            'relatedProperties' => $relatedProperties,
        ]);
    }
}
