<?php

namespace Tests\Feature;

use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_requires_authentication(): void
    {
        $this->get(route('admin.dashboard'))
            ->assertRedirect(route('login'));
    }

    public function test_admin_dashboard_displays_properties_inquiries_and_statistics(): void
    {
        $property = $this->createProperty([
            'title' => 'Rumah Tersedia',
            'slug' => 'rumah-tersedia',
            'status' => 'Tersedia',
        ]);
        $this->createProperty([
            'title' => 'Rumah Terpesan',
            'slug' => 'rumah-terpesan',
            'status' => 'Terpesan',
        ]);
        $this->createProperty([
            'title' => 'Rumah Terjual',
            'slug' => 'rumah-terjual',
            'status' => 'Terjual',
        ]);
        Inquiry::create([
            'property_id' => $property->id,
            'name' => 'Dina',
            'phone' => '081234567890',
            'visit_date' => '2026-03-10',
            'message' => 'Ingin melihat rumah.',
            'status' => 'Baru',
        ]);

        $this->actingAs(User::factory()->create())
            ->get(route('admin.dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->has('properties', 3)
                ->has('inquiries', 1)
                ->where('statistics.total', 3)
                ->where('statistics.tersedia', 1)
                ->where('statistics.terpesan', 1)
                ->where('statistics.terjual', 1)
                ->where('statistics.total_inquiries', 1));
    }

    public function test_admin_can_create_a_property_with_uploaded_images_and_unique_slug(): void
    {
        Storage::fake('public');
        $this->createProperty([
            'title' => 'Rumah Contoh',
            'slug' => 'rumah-contoh',
        ]);

        $response = $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'title' => 'Rumah Contoh',
                'main_image' => UploadedFile::fake()->image('cover.jpg'),
                'main_image_url' => '',
                'gallery_images' => [UploadedFile::fake()->image('gallery.jpg')],
                'gallery_images_keep' => [],
                'gallery_image_urls' => ['https://example.com/interior.jpg'],
                'facilities' => 'Carport, taman, Carport',
            ]));

        $response->assertRedirect(route('admin.dashboard'));
        $property = Property::query()->where('slug', 'rumah-contoh-2')->firstOrFail();

        Storage::disk('public')->assertExists($property->main_image);
        Storage::disk('public')->assertExists($property->gallery_images[1]);
        $this->assertSame('https://example.com/interior.jpg', $property->gallery_images[0]);
        $this->assertSame(['Carport', 'taman'], $property->facilities);
    }

    public function test_admin_cannot_upload_local_siteplans_to_a_property(): void
    {
        Storage::fake('public');

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'main_image' => UploadedFile::fake()->image('cover.jpg'),
                'main_image_url' => '',
                'siteplan_images' => [
                    UploadedFile::fake()->image('siteplan-one.jpg')->size(6000),
                    UploadedFile::fake()->image('siteplan-two.jpg'),
                ],
            ]))
            ->assertSessionHasErrors('siteplan_images');

        $this->assertDatabaseMissing('properties', ['title' => 'Rumah Contoh']);
        Storage::disk('public')->assertDirectoryEmpty('properties');
    }

    public function test_admin_can_upload_large_property_and_gallery_images(): void
    {
        Storage::fake('public');

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'main_image' => UploadedFile::fake()->image('cover.jpg')->size(20 * 1024),
                'main_image_url' => '',
                'gallery_images' => [UploadedFile::fake()->image('gallery.jpg')->size(6000)],
            ]))
            ->assertRedirect(route('admin.dashboard'));

        $property = Property::query()->where('title', 'Rumah Contoh')->firstOrFail();

        Storage::disk('public')->assertExists($property->main_image);
        Storage::disk('public')->assertExists($property->gallery_images[0]);
    }

    public function test_admin_can_create_a_property_using_an_image_url(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'title' => 'Kavling Hijau',
                'main_image_url' => 'https://example.com/kavling.jpg',
            ]))
            ->assertRedirect(route('admin.dashboard'));

        $this->assertDatabaseHas('properties', [
            'slug' => 'kavling-hijau',
            'main_image' => 'https://example.com/kavling.jpg',
        ]);
    }

    public function test_admin_can_create_a_housing_property_without_lot_details(): void
    {
        Storage::fake('public');

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.store'), [
                'title' => 'Perumahan Baru',
                'location' => 'Bogor',
                'address' => 'Kabupaten Bogor, Jawa Barat',
                'description' => 'Perumahan dengan lingkungan nyaman.',
                'facilities' => 'Taman, keamanan 24 jam',
                'main_image' => UploadedFile::fake()->image('cover.jpg'),
            ])
            ->assertRedirect(route('admin.dashboard'));

        $property = Property::query()->where('title', 'Perumahan Baru')->firstOrFail();

        $this->assertSame('Subsidi', $property->type);
        $this->assertSame(0, $property->price);
        $this->assertSame('Tersedia', $property->status);
        $this->assertSame(0, $property->land_area);
        $this->assertSame(0, $property->building_area);
        $this->assertSame(['Taman', 'keamanan 24 jam'], $property->facilities);
        Storage::disk('public')->assertExists($property->main_image);
    }

    public function test_admin_can_update_property_without_siteplan_fields_and_keeps_existing_siteplans(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/siteplan-main.jpg', 'main siteplan');
        Storage::disk('public')->put('properties/siteplan-detail.jpg', 'detail siteplan');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/siteplan-main.jpg',
            'siteplan_images' => [
                'properties/siteplan-main.jpg',
                'properties/siteplan-detail.jpg',
            ],
        ]);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.properties.update', $property), [
                'title' => 'Perumahan Diperbarui',
                'location' => $property->location,
                'address' => $property->address,
                'description' => $property->description,
            ])
            ->assertRedirect(route('admin.dashboard'));

        $property->refresh();

        $this->assertSame('properties/siteplan-main.jpg', $property->siteplan_image);
        $this->assertSame([
            'properties/siteplan-main.jpg',
            'properties/siteplan-detail.jpg',
        ], $property->siteplan_images);
        Storage::disk('public')->assertExists('properties/siteplan-main.jpg');
        Storage::disk('public')->assertExists('properties/siteplan-detail.jpg');
    }

    public function test_admin_can_update_a_property_without_overwriting_omitted_lot_details(): void
    {
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'price' => 275000000,
            'status' => 'Terpesan',
            'land_area' => 72,
            'building_area' => 45,
        ]);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.properties.update', $property), [
                'title' => 'Perumahan Diperbarui',
                'location' => 'Bogor',
                'address' => 'Kabupaten Bogor, Jawa Barat',
                'description' => 'Deskripsi terbaru.',
                'facilities' => 'Taman',
            ])
            ->assertRedirect(route('admin.dashboard'));

        $property->refresh();

        $this->assertSame('Hunian', $property->type);
        $this->assertSame(275000000, $property->price);
        $this->assertSame('Terpesan', $property->status);
        $this->assertSame(72, $property->land_area);
        $this->assertSame(45, $property->building_area);
    }

    public function test_invalid_image_upload_is_rejected_without_creating_a_property(): void
    {
        Storage::fake('public');

        $response = $this->actingAs(User::factory()->create())
            ->from(route('admin.dashboard'))
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'main_image' => UploadedFile::fake()->create('script.pdf', 20, 'application/pdf'),
                'main_image_url' => '',
            ]));

        $response->assertSessionHasErrors('main_image');
        $this->assertDatabaseCount('properties', 0);
        $this->assertSame([], Storage::disk('public')->allFiles('properties'));
    }

    public function test_main_image_upload_over_20_megabytes_is_rejected(): void
    {
        Storage::fake('public');

        $response = $this->actingAs(User::factory()->create())
            ->from(route('admin.dashboard'))
            ->post(route('admin.properties.store'), $this->propertyAttributes([
                'main_image' => UploadedFile::fake()->image('oversized-cover.jpg')->size((20 * 1024) + 1),
                'main_image_url' => '',
            ]));

        $response->assertSessionHasErrors('main_image');
        $this->assertDatabaseCount('properties', 0);
        $this->assertSame([], Storage::disk('public')->allFiles('properties'));
    }

    public function test_admin_can_update_property_and_removed_local_images_are_deleted(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/old-cover.jpg', 'old');
        Storage::disk('public')->put('properties/old-gallery.jpg', 'old');
        $property = $this->createProperty([
            'title' => 'Rumah Sebelum',
            'slug' => 'rumah-sebelum',
            'main_image' => 'properties/old-cover.jpg',
            'gallery_images' => ['properties/old-gallery.jpg', 'https://example.com/retained.jpg'],
        ]);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.update', $property), $this->propertyAttributes([
                'title' => 'Rumah Setelah',
                'slug' => 'not-used',
                'main_image' => UploadedFile::fake()->image('new-cover.jpg'),
                'main_image_url' => '',
                'gallery_images' => [],
                'gallery_images_keep' => ['https://example.com/retained.jpg'],
                'gallery_image_urls' => [],
                '_method' => 'put',
            ]))
            ->assertRedirect(route('admin.dashboard'));

        $property->refresh();

        $this->assertSame('rumah-setelah', $property->slug);
        $this->assertSame(['https://example.com/retained.jpg'], $property->gallery_images);
        Storage::disk('public')->assertMissing('properties/old-cover.jpg');
        Storage::disk('public')->assertMissing('properties/old-gallery.jpg');
        Storage::disk('public')->assertExists($property->main_image);
    }

    public function test_admin_can_delete_property_and_its_local_images_without_touching_external_images(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/cover.jpg', 'cover');
        Storage::disk('public')->put('properties/gallery.jpg', 'gallery');
        $property = $this->createProperty([
            'main_image' => 'properties/cover.jpg',
            'gallery_images' => ['properties/gallery.jpg', 'https://example.com/remote.jpg'],
        ]);
        $inquiry = Inquiry::create([
            'property_id' => $property->id,
            'name' => 'Maya',
            'phone' => '081234567890',
            'status' => 'Baru',
        ]);

        $this->actingAs(User::factory()->create())
            ->delete(route('admin.properties.destroy', $property))
            ->assertRedirect(route('admin.dashboard'));

        $this->assertDatabaseMissing('properties', ['id' => $property->id]);
        $this->assertDatabaseHas('inquiries', [
            'id' => $inquiry->id,
            'property_id' => null,
        ]);
        Storage::disk('public')->assertMissing('properties/cover.jpg');
        Storage::disk('public')->assertMissing('properties/gallery.jpg');
    }

    public function test_admin_can_mark_an_inquiry_as_contacted(): void
    {
        $inquiry = Inquiry::create([
            'name' => 'Rani',
            'phone' => '081234567890',
            'status' => 'Baru',
        ]);

        $this->actingAs(User::factory()->create())
            ->patch(route('admin.inquiries.update', $inquiry))
            ->assertRedirect();

        $this->assertDatabaseHas('inquiries', [
            'id' => $inquiry->id,
            'status' => 'Dihubungi',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function propertyAttributes(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Rumah Contoh',
            'slug' => 'rumah-contoh',
            'location' => 'Bogor',
            'address' => 'Kabupaten Bogor, Jawa Barat',
            'type' => 'Subsidi',
            'price' => 166000000,
            'status' => 'Tersedia',
            'land_area' => 60,
            'building_area' => 30,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'certificate' => 'SHM',
            'year_built' => '2026',
            'description' => 'Rumah nyaman untuk keluarga.',
            'facilities' => '',
            'main_image' => null,
            'main_image_url' => 'https://example.com/cover.jpg',
            'gallery_images' => [],
            'gallery_images_keep' => [],
            'gallery_image_urls' => [],
            'siteplan_image' => null,
            'siteplan_image_url' => '',
            'maps_embed_url' => '',
        ], $overrides);
    }

    private function createProperty(array $overrides = []): Property
    {
        $attributes = $this->propertyAttributes($overrides);
        unset(
            $attributes['main_image_url'],
            $attributes['gallery_images_keep'],
            $attributes['gallery_image_urls'],
            $attributes['siteplan_image_url'],
        );
        $attributes['main_image'] ??= 'https://example.com/cover.jpg';
        $attributes['facilities'] = is_array($attributes['facilities'])
            ? $attributes['facilities']
            : [];

        return Property::create($attributes);
    }
}
