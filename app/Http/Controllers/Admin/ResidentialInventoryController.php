<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyNearbyPlace;
use App\Services\MuliaSitePlanClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ResidentialInventoryController extends Controller
{
    public function show(Property $property, MuliaSitePlanClient $sitePlanClient): Response
    {
        $this->ensureHousingDevelopment($property);
        $property->load('nearbyPlaces');

        return Inertia::render('Admin/Properties/Inventory', [
            'property' => $property,
            'muliaProperties' => $sitePlanClient->isConfigured()
                ? $sitePlanClient->properties()
                : [],
            'siteplanFeed' => $property->mulia_property_id !== null
                ? $sitePlanClient->siteplans($property->mulia_property_id)
                : null,
            'siteplanConnectionConfigured' => $sitePlanClient->isConfigured(),
        ]);
    }

    public function updateSiteplanSource(
        Request $request,
        Property $property,
        MuliaSitePlanClient $sitePlanClient,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);

        $validated = $request->validate([
            'mulia_property_id' => ['nullable', 'integer', 'min:1'],
        ]);
        $sourcePropertyId = $validated['mulia_property_id'] ?? null;

        if ($sourcePropertyId !== null) {
            $sourceExists = collect($sitePlanClient->properties())
                ->contains(fn (array $source): bool => $source['id'] === (int) $sourcePropertyId);

            if (! $sourceExists) {
                throw ValidationException::withMessages([
                    'mulia_property_id' => 'Pilih perumahan Mulia Property yang tersedia.',
                ]);
            }
        }

        $property->update(['mulia_property_id' => $sourcePropertyId]);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Sumber siteplan berhasil diperbarui.');
    }

    public function updateMuliaLot(
        Request $request,
        Property $property,
        int $lot,
        MuliaSitePlanClient $sitePlanClient,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        abort_if($property->mulia_property_id === null, 404);

        $validated = $request->validate([
            'house_price' => ['required', 'numeric', 'min:0'],
            'land_area' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'building_area' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:255'],
            'bathrooms' => ['nullable', 'integer', 'min:0', 'max:255'],
        ]);

        $sitePlanClient->updateLot($property->mulia_property_id, $lot, $validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Detail kavling berhasil diperbarui di Mulia Property.');
    }

    public function updateMuliaFacility(
        Request $request,
        Property $property,
        int $facility,
        MuliaSitePlanClient $sitePlanClient,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        abort_if($property->mulia_property_id === null, 404);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'budget' => ['required', 'numeric', 'min:0'],
        ]);

        $sitePlanClient->updateFacility($property->mulia_property_id, $facility, $validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Fasilitas umum berhasil diperbarui di Mulia Property.');
    }

    public function storeNearbyPlace(Request $request, Property $property): RedirectResponse
    {
        $this->ensureHousingDevelopment($property);
        $property->nearbyPlaces()->create($request->validate($this->nearbyPlaceRules()));

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Fasilitas terdekat berhasil ditambahkan.');
    }

    public function updateNearbyPlace(
        Request $request,
        Property $property,
        PropertyNearbyPlace $nearbyPlace,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        abort_unless($nearbyPlace->property_id === $property->id, 404);
        $nearbyPlace->update($request->validate($this->nearbyPlaceRules()));

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Fasilitas terdekat berhasil diperbarui.');
    }

    public function destroyNearbyPlace(
        Property $property,
        PropertyNearbyPlace $nearbyPlace,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        abort_unless($nearbyPlace->property_id === $property->id, 404);
        $nearbyPlace->delete();

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Fasilitas terdekat berhasil dihapus.');
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function nearbyPlaceRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:80'],
            'distance' => ['nullable', 'string', 'max:80'],
            'maps_url' => ['nullable', 'url', 'max:10000'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    private function ensureHousingDevelopment(Property $property): void
    {
        abort_unless($property->isHousingDevelopment(), 404);
    }
}
