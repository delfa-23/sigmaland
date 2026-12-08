<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Property;
use App\Models\PropertyNearbyPlace;
use App\Models\ResidentialBlock;
use App\Models\ResidentialLot;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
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
            'siteplan_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp'],
            'siteplan_images' => ['nullable', 'array'],
            'siteplan_images.*' => ['image', 'mimes:jpg,jpeg,png,webp'],
            'remove_siteplan_images' => ['nullable', 'array'],
            'remove_siteplan_images.*' => [
                'required',
                'string',
                Rule::in($this->siteplanImages($property)),
            ],
            'remove_siteplan' => ['nullable', 'boolean'],
        ]);

        $uploadedSiteplan = $validated['siteplan_image'] ?? null;
        $uploadedSiteplans = $validated['siteplan_images'] ?? [];
        $hasRemovalRequest = ($validated['remove_siteplan'] ?? false)
            || ($validated['remove_siteplan_images'] ?? []) !== [];

        if ($uploadedSiteplan === null && $uploadedSiteplans === [] && ! $hasRemovalRequest) {
            return back()->withErrors([
                'siteplan_images' => 'Pilih file siteplan atau tandai gambar yang ingin dihapus.',
            ]);
        }

        $previousSiteplanImages = $this->siteplanImages($property);
        $previousPrimaryImage = $previousSiteplanImages[0] ?? null;
        $previousPaths = $this->storedSiteplanPaths($property);
        $storedPaths = [];

        try {
            $siteplanImages = ($validated['remove_siteplan'] ?? false)
                ? []
                : array_values(array_diff(
                    $previousSiteplanImages,
                    $validated['remove_siteplan_images'] ?? [],
                ));

            if ($uploadedSiteplan instanceof UploadedFile) {
                $siteplanImages = [
                    $this->storeSiteplanImage($uploadedSiteplan, $storedPaths),
                ];
            } else {
                foreach ($uploadedSiteplans as $image) {
                    $siteplanImages[] = $this->storeSiteplanImage($image, $storedPaths);
                }
            }

            $siteplanImages = array_values(array_unique($siteplanImages));
            $removedSiteplanImages = array_values(array_diff($previousSiteplanImages, $siteplanImages));

            DB::transaction(function () use (
                $property,
                $siteplanImages,
                $removedSiteplanImages,
                $previousPrimaryImage,
            ): void {
                $property->update([
                    'siteplan_image' => $siteplanImages[0] ?? null,
                    'siteplan_images' => $siteplanImages,
                ]);

                $this->removeDeletedSiteplanPositions(
                    $property,
                    $removedSiteplanImages,
                    $previousPrimaryImage,
                    $siteplanImages[0] ?? null,
                );
            });
        } catch (Throwable $exception) {
            $this->deleteStoredImages($storedPaths);

            throw $exception;
        }

        $this->deleteStoredImages(array_diff($previousPaths, $this->storedSiteplanPaths($property)));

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

        $validated = $request->validate($this->lotRules($property, $residentialBlock));
        $validated = $this->prepareLotPosition($validated, $property);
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

        $validated = $request->validate($this->lotRules($property, $residentialBlock, $residentialLot));
        $validated = $this->prepareLotPosition($validated, $property, $residentialLot);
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
     * @param  array<int, string>  $removedImages
     */
    private function removeDeletedSiteplanPositions(
        Property $property,
        array $removedImages,
        ?string $previousPrimaryImage,
        ?string $currentPrimaryImage,
    ): void {
        if ($removedImages === []) {
            return;
        }

        $primaryImageWasRemoved = $previousPrimaryImage !== null
            && $previousPrimaryImage !== $currentPrimaryImage
            && in_array($previousPrimaryImage, $removedImages, true);

        foreach ($property->residentialLots()->get() as $lot) {
            $positions = $lot->siteplan_positions ?? [];
            $remainingPositions = array_diff_key($positions, array_flip($removedImages));
            $lotPositionsWereRemoved = count($remainingPositions) !== count($positions);

            if (! $lotPositionsWereRemoved && ! $primaryImageWasRemoved) {
                continue;
            }

            $lot->siteplan_positions = $remainingPositions === [] ? null : $remainingPositions;

            if ($primaryImageWasRemoved) {
                $primaryPosition = $currentPrimaryImage !== null
                    ? ($remainingPositions[$currentPrimaryImage] ?? null)
                    : null;

                $lot->x_coordinate = $primaryPosition['x_coordinate'] ?? null;
                $lot->y_coordinate = $primaryPosition['y_coordinate'] ?? null;
                $lot->rectangle_width = $primaryPosition['rectangle_width'] ?? null;
                $lot->rectangle_height = $primaryPosition['rectangle_height'] ?? null;
            }

            $lot->save();
        }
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
    private function lotRules(
        Property $property,
        ResidentialBlock $block,
        ?ResidentialLot $lot = null,
    ): array {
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
            'siteplan_image_key' => ['nullable', 'string', Rule::in($this->siteplanImages($property))],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function prepareLotPosition(
        array $validated,
        Property $property,
        ?ResidentialLot $lot = null,
    ): array {
        $image = $validated['siteplan_image_key'] ?? null;
        unset($validated['siteplan_image_key']);

        if ($image === null) {
            return $validated;
        }

        $positions = $lot?->siteplan_positions ?? [];
        $primaryImage = $this->siteplanImages($property)[0] ?? null;

        if (
            $lot !== null
            && $primaryImage !== null
            && ! array_key_exists($primaryImage, $positions)
            && $lot->x_coordinate !== null
            && $lot->y_coordinate !== null
        ) {
            $positions[$primaryImage] = [
                'x_coordinate' => $lot->x_coordinate,
                'y_coordinate' => $lot->y_coordinate,
                'rectangle_width' => $lot->rectangle_width,
                'rectangle_height' => $lot->rectangle_height,
            ];
        }

        $position = [
            'x_coordinate' => $validated['x_coordinate'] ?? null,
            'y_coordinate' => $validated['y_coordinate'] ?? null,
            'rectangle_width' => $validated['rectangle_width'] ?? null,
            'rectangle_height' => $validated['rectangle_height'] ?? null,
        ];

        if ($position['x_coordinate'] !== null && $position['y_coordinate'] !== null) {
            $positions[$image] = $position;
        } else {
            unset($positions[$image]);
        }

        $validated['siteplan_positions'] = $positions;

        if ($image !== $primaryImage) {
            unset(
                $validated['x_coordinate'],
                $validated['y_coordinate'],
                $validated['rectangle_width'],
                $validated['rectangle_height'],
            );
        }

        return $validated;
    }

    /**
     * @return array<int, string>
     */
    private function siteplanImages(Property $property): array
    {
        return collect([
            $property->siteplan_image,
            ...($property->siteplan_images ?? []),
        ])
            ->filter(fn (mixed $image): bool => is_string($image) && $image !== '')
            ->unique()
            ->values()
            ->all();
    }

    private function ensureHousingDevelopment(Property $property): void
    {
        abort_unless($property->isHousingDevelopment(), 404);
    }

    private function ensureBlockBelongsToProperty(Property $property, ResidentialBlock $block): void
    {
        abort_unless($block->property_id === $property->id, 404);
    }

    private function storeSiteplanImage(UploadedFile $image, array &$storedPaths): string
    {
        $path = $image->store('properties', 'public');

        if ($path === false) {
            throw new RuntimeException('Gambar siteplan gagal disimpan.');
        }

        $storedPaths[] = $path;

        return $path;
    }

    /**
     * @return array<int, string>
     */
    private function storedSiteplanPaths(Property $property): array
    {
        return collect([
            $property->siteplan_image,
            ...($property->siteplan_images ?? []),
        ])
            ->filter(fn (?string $path): bool => is_string($path) && str_starts_with($path, 'properties/'))
            ->unique()
            ->values()
            ->all();
    }

    /**
     * @param  array<int, string>  $paths
     */
    private function deleteStoredImages(array $paths): void
    {
        $disk = Storage::disk('public');

        foreach (array_unique($paths) as $path) {
            if (str_starts_with($path, 'properties/') && $disk->exists($path) && ! $disk->delete($path)) {
                throw new RuntimeException("File siteplan gagal dihapus: {$path}");
            }
        }
    }
}
