<?php

namespace App\Http\Controllers;

use App\Models\JournalPost;
use App\Models\Property;
use App\Services\MuliaSitePlanClient;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(Request $request, MuliaSitePlanClient $sitePlanClient): Response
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
                'mulia_property_id',
            ])
            ->when(
                $filters['location'] !== '',
                fn ($query) => $query->where('location', 'like', '%'.$filters['location'].'%'),
            )
            ->when($filters['type'] !== '', fn ($query) => $query->where('type', $filters['type']))
            ->orderBy('id')
            ->get();

        $hasMappedHousingProperties = $properties->contains(
            fn (Property $property): bool => $property->isHousingDevelopment()
                && $property->mulia_property_id !== null,
        );
        $muliaProperties = $hasMappedHousingProperties && $sitePlanClient->isConfigured()
            ? collect($sitePlanClient->properties())->keyBy('id')
            : collect();

        $properties->each(function (Property $property) use ($muliaProperties): void {
            $startingPrice = $property->isHousingDevelopment() && $property->mulia_property_id !== null
                ? $muliaProperties->get($property->mulia_property_id)['starting_price'] ?? null
                : ($property->price > 0 ? $property->price : null);

            $property->setAttribute('starting_price', $startingPrice);
        });

        if ($filters['price_range'] !== '') {
            $properties = $properties->filter(function (Property $property) use ($filters): bool {
                if ($property->starting_price === null) {
                    return false;
                }

                return match ($filters['price_range']) {
                    'under-300' => $property->starting_price < 300_000_000,
                    '300-800' => $property->starting_price >= 300_000_000
                        && $property->starting_price <= 800_000_000,
                    'over-800' => $property->starting_price > 800_000_000,
                    default => true,
                };
            })->values();
        }

        return Inertia::render('Welcome', [
            'properties' => $properties,
            'filters' => $filters,
            'journalPosts' => JournalPost::query()
                ->where('is_published', true)
                ->whereNotNull('published_at')
                ->where('published_at', '<=', now())
                ->latest('published_at')
                ->orderByDesc('id')
                ->limit(3)
                ->get(['id', 'title', 'slug', 'category', 'excerpt', 'image', 'published_at']),
        ]);
    }

    public function show(Property $property, MuliaSitePlanClient $sitePlanClient): Response
    {
        $property->load(['nearbyPlaces']);
        $siteplanFeed = $property->isHousingDevelopment() && $property->mulia_property_id !== null
            ? $sitePlanClient->siteplans($property->mulia_property_id)
            : null;

        if ($siteplanFeed !== null) {
            $siteplanFeed['facilities'] = array_map(
                static fn (array $facility): array => [
                    'id' => $facility['id'],
                    'name' => $facility['name'],
                    'description' => $facility['description'],
                ],
                $siteplanFeed['facilities'] ?? [],
            );
        }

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
            'siteplanFeed' => $siteplanFeed,
        ]);
    }
}
