<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\JournalPost;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class JournalPostController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Journal/Index', [
            'posts' => JournalPost::query()
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->get(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Journal/Form', [
            'post' => null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules(true));
        $storedImage = $this->storeImage($validated['image']);
        $isPublished = (bool) ($validated['is_published'] ?? false);

        try {
            JournalPost::create([
                'title' => $validated['title'],
                'slug' => $this->uniqueSlug($validated['title']),
                'category' => $validated['category'],
                'excerpt' => $validated['excerpt'],
                'body' => $validated['body'],
                'image' => $storedImage,
                'is_published' => $isPublished,
                'published_at' => $isPublished ? now() : null,
            ]);
        } catch (Throwable $exception) {
            $this->deleteImage($storedImage);

            throw $exception;
        }

        return to_route('admin.journal.index')
            ->with('success', 'Artikel journal berhasil dibuat.');
    }

    public function edit(JournalPost $journalPost): Response
    {
        return Inertia::render('Admin/Journal/Form', [
            'post' => $journalPost,
        ]);
    }

    public function update(Request $request, JournalPost $journalPost): RedirectResponse
    {
        $validated = $request->validate($this->rules());
        $previousImage = $journalPost->image;
        $newImage = isset($validated['image']) ? $this->storeImage($validated['image']) : null;
        $isPublished = (bool) ($validated['is_published'] ?? false);

        try {
            $journalPost->update([
                'title' => $validated['title'],
                'slug' => $this->uniqueSlug($validated['title'], $journalPost),
                'category' => $validated['category'],
                'excerpt' => $validated['excerpt'],
                'body' => $validated['body'],
                'image' => $newImage ?? $previousImage,
                'is_published' => $isPublished,
                'published_at' => $isPublished
                    ? ($journalPost->published_at ?? now())
                    : null,
            ]);
        } catch (Throwable $exception) {
            if ($newImage !== null) {
                $this->deleteImage($newImage);
            }

            throw $exception;
        }

        if ($newImage !== null && $newImage !== $previousImage) {
            $this->deleteImage($previousImage);
        }

        return to_route('admin.journal.index')
            ->with('success', 'Artikel journal berhasil diperbarui.');
    }

    public function destroy(JournalPost $journalPost): RedirectResponse
    {
        $image = $journalPost->image;
        $journalPost->delete();
        $this->deleteImage($image);

        return to_route('admin.journal.index')
            ->with('success', 'Artikel journal berhasil dihapus.');
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function rules(bool $imageRequired = false): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:120'],
            'excerpt' => ['required', 'string', 'max:500'],
            'body' => ['required', 'string', 'max:50000'],
            'image' => [
                $imageRequired ? 'required' : 'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:20480',
            ],
            'is_published' => ['nullable', 'boolean'],
        ];
    }

    private function uniqueSlug(string $title, ?JournalPost $journalPost = null): string
    {
        $baseSlug = Str::slug($title) ?: 'journal';
        $slug = $baseSlug;
        $suffix = 1;

        while (
            JournalPost::query()
                ->where('slug', $slug)
                ->when($journalPost, fn ($query) => $query->whereKeyNot($journalPost->getKey()))
                ->exists()
        ) {
            $slug = $baseSlug.'-'.++$suffix;
        }

        return $slug;
    }

    private function storeImage(UploadedFile $image): string
    {
        $path = $image->store('journal', 'public');

        if (! is_string($path)) {
            throw new RuntimeException('Gambar artikel gagal disimpan.');
        }

        return $path;
    }

    private function deleteImage(string $image): void
    {
        if (str_starts_with($image, 'journal/') && Storage::disk('public')->exists($image)
            && ! Storage::disk('public')->delete($image)) {
            throw new RuntimeException("Gambar artikel gagal dihapus: {$image}");
        }
    }
}
