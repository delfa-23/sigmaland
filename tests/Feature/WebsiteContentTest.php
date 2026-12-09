<?php

namespace Tests\Feature;

use App\Models\JournalPost;
use App\Models\SiteContent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WebsiteContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_website_content_and_journal_admin_screens_require_authentication(): void
    {
        $this->get(route('admin.website-content.index'))
            ->assertRedirect(route('login'));

        $this->get(route('admin.journal.index'))
            ->assertRedirect(route('login'));
    }

    public function test_admin_can_replace_a_public_website_image_and_the_old_file_is_removed(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('website/old-hero.jpg', 'old image');
        $images = config('site-content.default_images');
        $images['hero'] = 'website/old-hero.jpg';
        $images['gallery_one'] = 'website/obsolete-gallery.jpg';
        SiteContent::create([
            'key' => 'homepage_images',
            'value' => $images,
        ]);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('admin.website-content.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/WebsiteContent')
                ->where('images.hero', 'website/old-hero.jpg')
                ->missing('images.gallery_one')
                ->missing('imageLabels.gallery_one')
                ->missing('imageLabels.gallery_two')
                ->missing('imageLabels.gallery_three'));

        $this->post(route('admin.website-content.update'), [
            '_method' => 'put',
            'hero' => UploadedFile::fake()->image('hero.webp'),
        ])
            ->assertRedirect(route('admin.website-content.index'))
            ->assertSessionHas('success', 'Gambar website berhasil diperbarui.');

        $savedImages = SiteContent::query()
            ->where('key', 'homepage_images')
            ->firstOrFail()
            ->value;

        $this->assertNotSame('website/old-hero.jpg', $savedImages['hero']);
        $this->assertSame('/sigmaland-logo.png', $savedImages['logo']);
        Storage::disk('public')->assertExists($savedImages['hero']);
        Storage::disk('public')->assertMissing('website/old-hero.jpg');
    }

    public function test_admin_cannot_save_an_invalid_public_website_image(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->from(route('admin.website-content.index'))
            ->post(route('admin.website-content.update'), [
                '_method' => 'put',
                'hero' => UploadedFile::fake()->create('not-an-image.pdf', 20, 'application/pdf'),
            ])
            ->assertSessionHasErrors('hero');

        $this->assertDatabaseMissing('site_contents', ['key' => 'homepage_images']);
        Storage::disk('public')->assertDirectoryEmpty('website');
    }

    public function test_admin_can_create_update_publish_and_delete_a_journal_article(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post(route('admin.journal.store'), [
                'title' => 'Panduan Memilih Rumah',
                'category' => 'Panduan',
                'excerpt' => 'Hal penting sebelum membeli.',
                'body' => "Tentukan kebutuhan keluarga.\nPeriksa lokasi dan dokumen.",
                'image' => UploadedFile::fake()->image('article.jpg'),
                'is_published' => '1',
            ])
            ->assertRedirect(route('admin.journal.index'))
            ->assertSessionHas('success', 'Artikel journal berhasil dibuat.');

        $post = JournalPost::query()
            ->where('slug', 'panduan-memilih-rumah')
            ->firstOrFail();
        $originalImage = $post->image;
        Storage::disk('public')->assertExists($originalImage);
        $this->assertModelExists($post);

        $this->get(route('home'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('journalPosts', 3)
                ->where('journalPosts.0.slug', 'panduan-memilih-rumah')
                ->where('publicSiteContent.images.hero', config('site-content.default_images.hero')));

        $this->get(route('journal.show', $post->slug))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Journal/Show')
                ->where('post.title', 'Panduan Memilih Rumah')
                ->where('post.body', "Tentukan kebutuhan keluarga.\nPeriksa lokasi dan dokumen."));

        $this->post(route('admin.journal.update', $post), [
            '_method' => 'put',
            'title' => 'Panduan Memilih Rumah Pertama',
            'category' => 'Perencanaan Hunian',
            'excerpt' => 'Periksa beberapa hal sebelum membeli.',
            'body' => 'Tentukan kebutuhan dan kemampuan finansial.',
            'image' => UploadedFile::fake()->image('updated-article.jpg'),
            'is_published' => '0',
        ])
            ->assertRedirect(route('admin.journal.index'))
            ->assertSessionHas('success', 'Artikel journal berhasil diperbarui.');

        $post->refresh();
        $this->assertSame('panduan-memilih-rumah-pertama', $post->slug);
        $this->assertFalse($post->is_published);
        Storage::disk('public')->assertMissing($originalImage);
        Storage::disk('public')->assertExists($post->image);

        $this->get(route('journal.show', $post->slug))->assertNotFound();

        $updatedImage = $post->image;
        $this->delete(route('admin.journal.destroy', $post))
            ->assertRedirect(route('admin.journal.index'))
            ->assertSessionHas('success', 'Artikel journal berhasil dihapus.');

        $this->assertDatabaseMissing('journal_posts', ['id' => $post->id]);
        Storage::disk('public')->assertMissing($updatedImage);
    }

    public function test_draft_journal_articles_are_not_available_on_the_public_page(): void
    {
        $post = JournalPost::create([
            'title' => 'Draft Rahasia',
            'slug' => 'draft-rahasia',
            'category' => 'Draft',
            'excerpt' => 'Belum diterbitkan.',
            'body' => 'Isi draft.',
            'image' => 'https://example.com/draft.jpg',
            'is_published' => false,
        ]);

        $this->get(route('journal.show', $post->slug))
            ->assertNotFound();
    }
}
