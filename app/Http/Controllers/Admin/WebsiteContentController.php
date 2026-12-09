<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteContent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class WebsiteContentController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/WebsiteContent', [
            'images' => SiteContent::homepageImages(),
            'imageLabels' => $this->imageLabels(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $imageLabels = $this->imageLabels();
        $rules = [];

        foreach (array_keys($imageLabels) as $key) {
            $rules[$key] = ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:20480'];
        }

        $validated = $request->validate($rules);
        $images = SiteContent::homepageImages();
        $storedPaths = [];
        $replacedPaths = [];

        try {
            foreach (array_keys($imageLabels) as $key) {
                $image = $validated[$key] ?? null;

                if ($image === null) {
                    continue;
                }

                $path = $image->store('website', 'public');

                if (! is_string($path)) {
                    throw new RuntimeException("Gambar {$imageLabels[$key]} gagal disimpan.");
                }

                $storedPaths[] = $path;
                $previousPath = $images[$key] ?? null;

                if (is_string($previousPath) && str_starts_with($previousPath, 'website/')) {
                    $replacedPaths[] = $previousPath;
                }

                $images[$key] = $path;
            }

            SiteContent::query()->updateOrCreate(
                ['key' => 'homepage_images'],
                ['value' => $images],
            );
        } catch (Throwable $exception) {
            $this->deleteStoredImages($storedPaths);

            throw $exception;
        }

        $this->deleteStoredImages(array_diff($replacedPaths, $storedPaths));

        return to_route('admin.website-content.index')
            ->with('success', 'Gambar website berhasil diperbarui.');
    }

    /**
     * @return array<string, string>
     */
    private function imageLabels(): array
    {
        return [
            'logo' => 'Logo website',
            'hero' => 'Beranda - gambar utama',
            'about' => 'Tentang Kami - gambar',
            'catalog_one' => 'Katalog - kartu rumah subsidi',
            'catalog_two' => 'Katalog - kartu fasilitas',
            'catalog_three' => 'Katalog - kartu KPR',
        ];
    }

    /**
     * @param  array<int, string>  $paths
     */
    private function deleteStoredImages(array $paths): void
    {
        $disk = Storage::disk('public');

        foreach (array_unique($paths) as $path) {
            if ($disk->exists($path) && ! $disk->delete($path)) {
                throw new RuntimeException("Gambar website gagal dihapus: {$path}");
            }
        }
    }
}
