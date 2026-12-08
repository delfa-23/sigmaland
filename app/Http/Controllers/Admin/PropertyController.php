<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Property;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class PropertyController extends Controller
{
    public function index(): Response
    {
        $properties = Property::query()->latest('updated_at')->get();
        $inquiries = Inquiry::query()->with('property:id,title,slug')->latest()->get();

        return Inertia::render('Admin/Dashboard', [
            'properties' => $properties,
            'inquiries' => $inquiries,
            'statistics' => [
                'total' => $properties->count(),
                'tersedia' => $properties->where('status', 'Tersedia')->count(),
                'terpesan' => $properties->where('status', 'Terpesan')->count(),
                'terjual' => $properties->where('status', 'Terjual')->count(),
                'total_inquiries' => $inquiries->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());
        $storedPaths = [];

        try {
            Property::create($this->attributesFrom($validated, null, $storedPaths));
        } catch (Throwable $exception) {
            $this->deleteStoredImages($storedPaths);

            throw $exception;
        }

        return to_route('admin.dashboard')->with('success', 'Properti berhasil ditambahkan.');
    }

    public function update(Request $request, Property $property): RedirectResponse
    {
        $validated = $request->validate($this->rules($property));
        $previousPaths = $this->storedImagePaths($property);
        $storedPaths = [];

        try {
            $property->update($this->attributesFrom($validated, $property, $storedPaths));
        } catch (Throwable $exception) {
            $this->deleteStoredImages($storedPaths);

            throw $exception;
        }

        $currentPaths = $this->storedImagePaths($property);
        $this->deleteStoredImages(array_diff($previousPaths, $currentPaths));

        return to_route('admin.dashboard')->with('success', 'Properti berhasil diperbarui.');
    }

    public function destroy(Property $property): RedirectResponse
    {
        $storedPaths = $this->storedImagePaths($property);
        $property->inquiries()->update(['property_id' => null]);
        $property->delete();
        $this->deleteStoredImages($storedPaths);

        return to_route('admin.dashboard')->with('success', 'Properti berhasil dihapus.');
    }

    private function rules(?Property $property = null): array
    {
        $existingGalleryImages = $property?->gallery_images ?? [];
        $mainImageUrlRules = $property === null ? ['required_without:main_image'] : [];
        $propertyTypes = $property?->residentialBlocks()->exists()
            ? ['Hunian', 'Subsidi']
            : ['Hunian', 'Subsidi', 'Komersial', 'Kavling'];

        return [
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string', 'max:10000'],
            'type' => ['sometimes', 'required', Rule::in($propertyTypes)],
            'price' => ['sometimes', 'required', 'integer', 'min:0'],
            'status' => ['sometimes', 'required', Rule::in(['Tersedia', 'Terpesan', 'Terjual'])],
            'land_area' => ['sometimes', 'required', 'integer', 'min:0'],
            'building_area' => ['sometimes', 'required', 'integer', 'min:0'],
            'bedrooms' => ['sometimes', 'required', 'integer', 'min:0'],
            'bathrooms' => ['sometimes', 'required', 'integer', 'min:0'],
            'certificate' => ['sometimes', 'required', 'string', 'max:255'],
            'year_built' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:20000'],
            'facilities' => ['nullable', 'string', 'max:5000'],
            'main_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:20480'],
            'main_image_url' => [
                ...$mainImageUrlRules,
                'nullable',
                'url',
                'max:255',
            ],
            'gallery_images' => ['nullable', 'array', 'max:20'],
            'gallery_images.*' => ['image', 'mimes:jpg,jpeg,png,webp'],
            'gallery_images_keep' => ['nullable', 'array', 'max:20'],
            'gallery_images_keep.*' => ['string', Rule::in($existingGalleryImages)],
            'gallery_image_urls' => ['nullable', 'array', 'max:20'],
            'gallery_image_urls.*' => ['required', 'url', 'max:2048'],
            'siteplan_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp'],
            'siteplan_image_url' => ['nullable', 'url', 'max:255'],
            'siteplan_images' => ['nullable', 'array'],
            'siteplan_images.*' => ['image', 'mimes:jpg,jpeg,png,webp'],
            'siteplan_images_keep' => ['nullable', 'array'],
            'siteplan_images_keep.*' => ['string', Rule::in($this->existingSiteplanImages($property))],
            'maps_embed_url' => ['nullable', 'url', 'max:10000'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @param  array<int, string>  $storedPaths
     * @return array<string, mixed>
     */
    private function attributesFrom(array $validated, ?Property $property, array &$storedPaths): array
    {
        $title = $validated['title'];
        $slug = $this->uniqueSlug($title, $property);
        $mainImage = $this->storeImage($validated['main_image'] ?? null, $storedPaths)
            ?? ($validated['main_image_url'] ?? null)
            ?? $property?->main_image;

        if ($mainImage === null) {
            throw new RuntimeException('Properti harus memiliki gambar utama.');
        }

        $galleryImages = $validated['gallery_images_keep'] ?? $property?->gallery_images ?? [];

        foreach ($validated['gallery_image_urls'] ?? [] as $imageUrl) {
            $galleryImages[] = $imageUrl;
        }

        foreach ($validated['gallery_images'] ?? [] as $image) {
            $galleryImages[] = $this->storeImage($image, $storedPaths);
        }

        $siteplanImages = $validated['siteplan_images_keep']
            ?? $this->existingSiteplanImages($property);

        foreach ($validated['siteplan_images'] ?? [] as $image) {
            $siteplanImages[] = $this->storeImage($image, $storedPaths);
        }

        $siteplanImage = $this->storeImage($validated['siteplan_image'] ?? null, $storedPaths)
            ?? ($validated['siteplan_image_url'] ?? null);

        if ($siteplanImage !== null && ! in_array($siteplanImage, $siteplanImages, true)) {
            $siteplanImages[] = $siteplanImage;
        }

        $siteplanImages = array_values(array_unique($siteplanImages));
        $siteplanImage = $siteplanImages[0] ?? null;

        return [
            'title' => $title,
            'slug' => $slug,
            'location' => $validated['location'],
            'address' => $validated['address'],
            'type' => $validated['type'] ?? $property?->type ?? 'Subsidi',
            'price' => $validated['price'] ?? $property?->price ?? 0,
            'status' => $validated['status'] ?? $property?->status ?? 'Tersedia',
            'land_area' => $validated['land_area'] ?? $property?->land_area ?? 0,
            'building_area' => $validated['building_area'] ?? $property?->building_area ?? 0,
            'bedrooms' => $validated['bedrooms'] ?? $property?->bedrooms ?? 2,
            'bathrooms' => $validated['bathrooms'] ?? $property?->bathrooms ?? 1,
            'certificate' => $validated['certificate'] ?? $property?->certificate ?? 'SHM',
            'year_built' => $validated['year_built'] ?? $property?->year_built ?? (string) now()->year,
            'description' => $validated['description'],
            'facilities' => collect(explode(',', $validated['facilities'] ?? implode(', ', $property?->facilities ?? [])))
                ->map(fn (string $facility): string => trim($facility))
                ->filter()
                ->unique()
                ->values()
                ->all(),
            'main_image' => $mainImage,
            'gallery_images' => array_values(array_unique($galleryImages)),
            'siteplan_image' => $siteplanImage,
            'siteplan_images' => $siteplanImages,
            'maps_embed_url' => $validated['maps_embed_url'] ?? $property?->maps_embed_url,
        ];
    }

    /**
     * @return array<int, string>
     */
    private function existingSiteplanImages(?Property $property): array
    {
        return array_values(array_unique(array_filter([
            $property?->siteplan_image,
            ...($property?->siteplan_images ?? []),
        ], fn (mixed $image): bool => is_string($image) && $image !== '')));
    }

    /**
     * @param  array<int, string>  $storedPaths
     */
    private function storeImage(?UploadedFile $image, array &$storedPaths): ?string
    {
        if ($image === null) {
            return null;
        }

        $path = $image->store('properties', 'public');

        if ($path === false) {
            throw new RuntimeException('Gambar properti gagal disimpan.');
        }

        $storedPaths[] = $path;

        return $path;
    }

    private function uniqueSlug(string $title, ?Property $property): string
    {
        $baseSlug = Str::slug($title) ?: 'property';
        $slug = $baseSlug;
        $suffix = 1;

        while (
            Property::query()
                ->where('slug', $slug)
                ->when($property, fn ($query) => $query->where('id', '!=', $property->getKey()))
                ->exists()
        ) {
            $slug = $baseSlug.'-'.++$suffix;
        }

        return $slug;
    }

    /**
     * @return array<int, string>
     */
    private function storedImagePaths(Property $property): array
    {
        return collect([
            $property->main_image,
            ...($property->gallery_images ?? []),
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
                throw new RuntimeException("File properti gagal dihapus: {$path}");
            }
        }
    }
}
