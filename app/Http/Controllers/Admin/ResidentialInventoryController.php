<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\ResidentialBlock;
use App\Models\ResidentialLot;
use App\Models\PropertyNearbyPlace;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class ResidentialInventoryController extends Controller
{
    public function show(Property $property): Response
    {
        $this->ensureHousingDevelopment($property);

        $property->load([
            'residentialBlocks' => fn ($query) => $query->orderBy('name'),
            'residentialBlocks.residentialLots' => fn ($query) => $query->orderBy('lot_number'),
            'nearbyPlaces',
        ]);

        return Inertia::render('Admin/Properties/Inventory', [
            'property' => $property,
        ]);
    }

    public function updateSiteplan(Request $request, Property $property): RedirectResponse
    {
        $this->ensureHousingDevelopment($property);

        $validated = $request->validate([
            'siteplan_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'remove_siteplan' => ['nullable', 'boolean'],
        ]);

        $previousPath = $property->siteplan_image;
        $storedPath = null;

        try {
            if ($request->hasFile('siteplan_image')) {
                $storedPath = $request->file('siteplan_image')->store('properties', 'public');

                if ($storedPath === false) {
                    $storedPath = null;

                    throw new RuntimeException('Gambar siteplan gagal disimpan.');
                }

                $property->update(['siteplan_image' => $storedPath]);
            } elseif ($validated['remove_siteplan'] ?? false) {
                $property->update(['siteplan_image' => null]);
            }
        } catch (Throwable $exception) {
            $this->deleteStoredImage($storedPath);

            throw $exception;
        }

        if ($previousPath !== $property->siteplan_image) {
            $this->deleteStoredImage($previousPath);
        }

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Siteplan berhasil diperbarui.');
    }

    public function storeBlock(Request $request, Property $property): RedirectResponse
    {
        $this->ensureHousingDevelopment($property);

        $validated = $request->validate($this->blockRules($property));
        $property->residentialBlocks()->create($validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Blok berhasil ditambahkan.');
    }

    public function updateBlock(
        Request $request,
        Property $property,
        ResidentialBlock $residentialBlock,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        $this->ensureBlockBelongsToProperty($property, $residentialBlock);

        $validated = $request->validate($this->blockRules($property, $residentialBlock));
        $residentialBlock->update($validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Blok berhasil diperbarui.');
    }

    public function destroyBlock(Property $property, ResidentialBlock $residentialBlock): RedirectResponse
    {
        $this->ensureHousingDevelopment($property);
        $this->ensureBlockBelongsToProperty($property, $residentialBlock);
        $residentialBlock->delete();

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Blok dan seluruh lot di dalamnya berhasil dihapus.');
    }

    public function storeLot(
        Request $request,
        Property $property,
        ResidentialBlock $residentialBlock,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        $this->ensureBlockBelongsToProperty($property, $residentialBlock);

        $validated = $request->validate($this->lotRules($residentialBlock));
        $residentialBlock->residentialLots()->create($validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Lot berhasil ditambahkan.');
    }

    public function updateLot(
        Request $request,
        Property $property,
        ResidentialBlock $residentialBlock,
        ResidentialLot $residentialLot,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        $this->ensureBlockBelongsToProperty($property, $residentialBlock);
        abort_unless($residentialLot->residential_block_id === $residentialBlock->id, 404);

        $validated = $request->validate($this->lotRules($residentialBlock, $residentialLot));
        $residentialLot->update($validated);

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Lot berhasil diperbarui.');
    }

    public function destroyLot(
        Property $property,
        ResidentialBlock $residentialBlock,
        ResidentialLot $residentialLot,
    ): RedirectResponse {
        $this->ensureHousingDevelopment($property);
        $this->ensureBlockBelongsToProperty($property, $residentialBlock);
        abort_unless($residentialLot->residential_block_id === $residentialBlock->id, 404);
        $residentialLot->delete();

        return to_route('admin.properties.inventory', $property)
            ->with('success', 'Lot berhasil dihapus.');
    }

    public function storeNearbyPlace(Request $request, Property $property): RedirectResponse
    {
        $this->ensureHousingDevelopment($property);
        $validated = $request->validate($this->nearbyPlaceRules());
        $property->nearbyPlaces()->create($validated);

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

    /**
     * @return array<string, array<int, mixed>>
     */
    private function blockRules(Property $property, ?ResidentialBlock $block = null): array
    {
        $nameRule = Rule::unique('residential_blocks', 'name')
            ->where('property_id', $property->id);

        if ($block !== null) {
            $nameRule->ignore($block->id);
        }

        return [
            'name' => ['required', 'string', 'max:80', $nameRule],
        ];
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function lotRules(ResidentialBlock $block, ?ResidentialLot $lot = null): array
    {
        $lotNumberRule = Rule::unique('residential_lots', 'lot_number')
            ->where('residential_block_id', $block->id);

        if ($lot !== null) {
            $lotNumberRule->ignore($lot->id);
        }

        return [
            'lot_number' => ['required', 'string', 'max:40', $lotNumberRule],
            'status' => ['required', Rule::in(['Tersedia', 'Terpesan', 'Terjual'])],
            'price' => ['required', 'integer', 'min:0'],
            'land_area' => ['required', 'integer', 'min:0'],
            'building_area' => ['required', 'integer', 'min:0'],
            'bedrooms' => ['required', 'integer', 'min:0'],
            'bathrooms' => ['required', 'integer', 'min:0'],
            'x_coordinate' => ['nullable', 'numeric', 'between:0,100', 'required_with:y_coordinate'],
            'y_coordinate' => ['nullable', 'numeric', 'between:0,100', 'required_with:x_coordinate'],
            'rectangle_width' => ['nullable', 'numeric', 'gt:0', 'max:100'],
            'rectangle_height' => ['nullable', 'numeric', 'gt:0', 'max:100'],
        ];
    }

    private function ensureHousingDevelopment(Property $property): void
    {
        abort_unless($property->isHousingDevelopment(), 404);
    }

    private function ensureBlockBelongsToProperty(Property $property, ResidentialBlock $block): void
    {
        abort_unless($block->property_id === $property->id, 404);
    }

    private function deleteStoredImage(?string $path): void
    {
        if (! is_string($path) || ! str_starts_with($path, 'properties/')) {
            return;
        }

        $disk = Storage::disk('public');

        if ($disk->exists($path) && ! $disk->delete($path)) {
            throw new RuntimeException("File siteplan gagal dihapus: {$path}");
        }
    }
}
