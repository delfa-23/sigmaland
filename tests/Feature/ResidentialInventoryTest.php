<?php

namespace Tests\Feature;

use App\Models\Property;
use App\Models\ResidentialBlock;
use App\Models\ResidentialLot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ResidentialInventoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_manage_nearby_places_for_a_residential_property(): void
    {
        $property = Property::factory()->create(['type' => 'Hunian']);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->post(route('admin.properties.nearby_places.store', $property), [
                'name' => 'Rumah Sakit Bogor',
                'category' => 'Kesehatan',
                'distance' => '5 menit',
                'maps_url' => 'https://www.google.com/maps/search/rumah+sakit+bogor',
                'sort_order' => 1,
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $place = $property->nearbyPlaces()->firstOrFail();

        $this->assertDatabaseHas('property_nearby_places', [
            'id' => $place->id,
            'property_id' => $property->id,
            'name' => 'Rumah Sakit Bogor',
            'category' => 'Kesehatan',
            'distance' => '5 menit',
        ]);

        $this->actingAs($admin)
            ->put(route('admin.properties.nearby_places.update', [$property, $place]), [
                'name' => 'RS Sentra Medika',
                'category' => 'Kesehatan',
                'distance' => '7 menit',
                'maps_url' => 'https://www.google.com/maps/search/rs+sentra+medika',
                'sort_order' => 2,
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $this->get(route('properties.show', $property->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Properties/Show')
                ->where('property.nearby_places.0.name', 'RS Sentra Medika')
                ->where('property.nearby_places.0.distance', '7 menit'));

        $this->actingAs($admin)
            ->delete(route('admin.properties.nearby_places.destroy', [$property, $place]))
            ->assertRedirect(route('admin.properties.inventory', $property));

        $this->assertDatabaseMissing('property_nearby_places', ['id' => $place->id]);
    }

    public function test_admin_can_upload_siteplan_and_manage_lot_details_and_public_detail_displays_them(): void
    {
        Storage::fake('public');
        $property = Property::factory()->create([
            'title' => 'Griya Asri Bogor',
            'slug' => 'griya-asri-bogor',
            'type' => 'Subsidi',
            'address' => 'Bogor, Jawa Barat',
            'price' => 166000000,
            'land_area' => 60,
            'building_area' => 30,
        ]);
        $originalPropertyInformation = $property->only([
            'title',
            'slug',
            'type',
            'address',
            'price',
            'land_area',
            'building_area',
        ]);

        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('admin.properties.inventory', $property))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Properties/Inventory')
                ->where('property.title', 'Griya Asri Bogor')
                ->has('property.residential_blocks', 0));

        $this->post(route('admin.properties.siteplan.update', $property), [
            'siteplan_image' => UploadedFile::fake()->image('siteplan.png'),
        ])->assertRedirect(route('admin.properties.inventory', $property));

        $property->refresh();
        $oldSiteplanPath = $property->siteplan_image;
        Storage::disk('public')->assertExists($oldSiteplanPath);

        $this->post(route('admin.properties.blocks.store', $property), [
            'name' => 'Blok A',
        ])->assertRedirect(route('admin.properties.inventory', $property));

        $block = ResidentialBlock::query()->where('property_id', $property->id)->firstOrFail();

        $this->post(route('admin.properties.blocks.lots.store', [$property, $block]), [
            'lot_number' => 'A-01',
            'status' => 'Tersedia',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
        ])->assertRedirect(route('admin.properties.inventory', $property));

        $lot = ResidentialLot::query()->where('residential_block_id', $block->id)->firstOrFail();
        $this->assertDatabaseHas('residential_lots', [
            'id' => $lot->id,
            'lot_number' => 'A-01',
            'status' => 'Tersedia',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
        ]);

        $this->put(route('admin.properties.blocks.lots.update', [$property, $block, $lot]), [
            'lot_number' => 'A-01',
            'status' => 'Terpesan',
            'price' => 260000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '40.00',
            'y_coordinate' => '60.00',
            'rectangle_width' => '5.00',
            'rectangle_height' => '3.00',
        ])->assertRedirect(route('admin.properties.inventory', $property));

        $this->get(route('properties.show', $property->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Properties/Show')
                ->where('property.slug', 'griya-asri-bogor')
                ->has('property.residential_blocks', 1)
                ->where('property.residential_blocks.0.name', 'Blok A')
                ->where('property.residential_blocks.0.residential_lots.0.lot_number', 'A-01')
                ->where('property.residential_blocks.0.residential_lots.0.status', 'Terpesan')
                ->where('property.residential_blocks.0.residential_lots.0.x_coordinate', '40.00')
                ->where('property.residential_blocks.0.residential_lots.0.rectangle_width', '5.00')
                ->where('property.residential_blocks.0.residential_lots.0.rectangle_height', '3.00'));

        $this->post(route('admin.properties.siteplan.update', $property), [
            'siteplan_image' => UploadedFile::fake()->image('replacement.png'),
        ])->assertRedirect(route('admin.properties.inventory', $property));

        $property->refresh();
        Storage::disk('public')->assertMissing($oldSiteplanPath);
        Storage::disk('public')->assertExists($property->siteplan_image);
        $this->assertSame(
            $originalPropertyInformation,
            $property->only(array_keys($originalPropertyInformation)),
        );
    }

    public function test_admin_can_append_multiple_large_siteplan_images(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/existing-siteplan.jpg', 'existing');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/existing-siteplan.jpg',
            'siteplan_images' => ['properties/existing-siteplan.jpg'],
        ]);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.siteplan.update', $property), [
                'siteplan_images' => [
                    UploadedFile::fake()->image('siteplan-one.jpg')->size(6000),
                    UploadedFile::fake()->image('siteplan-two.jpg'),
                ],
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $property->refresh();

        $this->assertCount(3, $property->siteplan_images);
        $this->assertSame('properties/existing-siteplan.jpg', $property->siteplan_image);
        Storage::disk('public')->assertExists($property->siteplan_images[0]);
        Storage::disk('public')->assertExists($property->siteplan_images[1]);
        Storage::disk('public')->assertExists($property->siteplan_images[2]);
    }

    public function test_admin_can_delete_one_siteplan_and_keep_other_lot_positions(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/siteplan-one.png', 'first image');
        Storage::disk('public')->put('properties/siteplan-two.png', 'second image');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/siteplan-one.png',
            'siteplan_images' => [
                'properties/siteplan-one.png',
                'properties/siteplan-two.png',
            ],
        ]);
        $block = $property->residentialBlocks()->create(['name' => 'Blok A']);
        $lot = $block->residentialLots()->create([
            'lot_number' => 'A-01',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
            'siteplan_positions' => [
                'properties/siteplan-one.png' => [
                    'x_coordinate' => '31.25',
                    'y_coordinate' => '57.50',
                    'rectangle_width' => '4.50',
                    'rectangle_height' => '2.25',
                ],
                'properties/siteplan-two.png' => [
                    'x_coordinate' => '70.00',
                    'y_coordinate' => '40.00',
                    'rectangle_width' => '5.00',
                    'rectangle_height' => '4.00',
                ],
            ],
        ]);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.siteplan.update', $property), [
                'remove_siteplan_images' => ['properties/siteplan-one.png'],
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $property->refresh();
        $lot->refresh();

        $this->assertSame(['properties/siteplan-two.png'], $property->siteplan_images);
        $this->assertSame('properties/siteplan-two.png', $property->siteplan_image);
        $this->assertSame([
            'properties/siteplan-two.png' => [
                'x_coordinate' => '70.00',
                'y_coordinate' => '40.00',
                'rectangle_width' => '5.00',
                'rectangle_height' => '4.00',
            ],
        ], $lot->siteplan_positions);
        $this->assertSame('70.00', $lot->x_coordinate);
        $this->assertSame('40.00', $lot->y_coordinate);
        Storage::disk('public')->assertMissing('properties/siteplan-one.png');
        Storage::disk('public')->assertExists('properties/siteplan-two.png');
    }

    public function test_upload_without_a_received_file_does_not_report_success_or_remove_existing_siteplan(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/existing-siteplan.png', 'existing image');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/existing-siteplan.png',
            'siteplan_images' => ['properties/existing-siteplan.png'],
        ]);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->from(route('admin.properties.inventory', $property))
            ->post(route('admin.properties.siteplan.update', $property))
            ->assertSessionHasErrors([
                'siteplan_images' => 'Pilih file siteplan atau tandai gambar yang ingin dihapus.',
            ]);

        $property->refresh();

        $this->assertSame('properties/existing-siteplan.png', $property->siteplan_image);
        Storage::disk('public')->assertExists('properties/existing-siteplan.png');
    }

    public function test_replacing_siteplan_removes_lot_positions_for_the_deleted_image(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/old-siteplan.jpg', 'old image');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/old-siteplan.jpg',
            'siteplan_images' => ['properties/old-siteplan.jpg'],
        ]);
        $block = $property->residentialBlocks()->create(['name' => 'Blok A']);
        $lot = $block->residentialLots()->create([
            'lot_number' => 'A-01',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
            'siteplan_positions' => [
                'properties/old-siteplan.jpg' => [
                    'x_coordinate' => '31.25',
                    'y_coordinate' => '57.50',
                    'rectangle_width' => '4.50',
                    'rectangle_height' => '2.25',
                ],
            ],
        ]);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.siteplan.update', $property), [
                'remove_siteplan' => true,
                'siteplan_images' => [UploadedFile::fake()->image('new-siteplan.jpg')],
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $property->refresh();
        $lot->refresh();

        $this->assertSame(1, count($property->siteplan_images));
        $this->assertNull($lot->siteplan_positions);
        $this->assertNull($lot->x_coordinate);
        $this->assertNull($lot->y_coordinate);
        $this->assertNull($lot->rectangle_width);
        $this->assertNull($lot->rectangle_height);
        Storage::disk('public')->assertMissing('properties/old-siteplan.jpg');
        Storage::disk('public')->assertExists($property->siteplan_image);
    }

    public function test_admin_can_save_lot_positions_for_each_siteplan_without_overwriting_other_positions(): void
    {
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/siteplan-one.png',
            'siteplan_images' => [
                'properties/siteplan-one.png',
                'properties/siteplan-two.png',
            ],
        ]);
        $block = $property->residentialBlocks()->create(['name' => 'Blok A']);
        $lot = $block->residentialLots()->create([
            'lot_number' => 'A-01',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
        ]);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.properties.blocks.lots.update', [$property, $block, $lot]), [
                'lot_number' => 'A-01',
                'status' => 'Tersedia',
                'price' => 250000000,
                'land_area' => 72,
                'building_area' => 45,
                'bedrooms' => 2,
                'bathrooms' => 1,
                'x_coordinate' => '70.00',
                'y_coordinate' => '40.00',
                'rectangle_width' => '5.00',
                'rectangle_height' => '4.00',
                'siteplan_image_key' => 'properties/siteplan-two.png',
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $lot->refresh();

        $this->assertSame('31.25', $lot->x_coordinate);
        $this->assertSame('57.50', $lot->y_coordinate);
        $this->assertSame([
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
            'rectangle_width' => '4.50',
            'rectangle_height' => '2.25',
        ], $lot->siteplan_positions['properties/siteplan-one.png']);
        $this->assertSame([
            'x_coordinate' => '70.00',
            'y_coordinate' => '40.00',
            'rectangle_width' => '5.00',
            'rectangle_height' => '4.00',
        ], $lot->siteplan_positions['properties/siteplan-two.png']);

        $this->get(route('properties.show', $property->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where(
                    'property.residential_blocks.0.residential_lots.0.siteplan_positions',
                    [
                        'properties/siteplan-one.png' => [
                            'x_coordinate' => '31.25',
                            'y_coordinate' => '57.50',
                            'rectangle_width' => '4.50',
                            'rectangle_height' => '2.25',
                        ],
                        'properties/siteplan-two.png' => [
                            'x_coordinate' => '70.00',
                            'y_coordinate' => '40.00',
                            'rectangle_width' => '5.00',
                            'rectangle_height' => '4.00',
                        ],
                    ],
                ));
    }

    public function test_admin_cannot_save_a_lot_position_for_another_properties_siteplan(): void
    {
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/siteplan-one.png',
            'siteplan_images' => ['properties/siteplan-one.png'],
        ]);
        $block = $property->residentialBlocks()->create(['name' => 'Blok A']);
        $lot = $block->residentialLots()->create([
            'lot_number' => 'A-01',
            'price' => 250000000,
            'land_area' => 72,
            'building_area' => 45,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '31.25',
            'y_coordinate' => '57.50',
        ]);

        $this->actingAs(User::factory()->create())
            ->from(route('admin.properties.inventory', $property))
            ->put(route('admin.properties.blocks.lots.update', [$property, $block, $lot]), [
                'lot_number' => 'A-01',
                'status' => 'Tersedia',
                'price' => 250000000,
                'land_area' => 72,
                'building_area' => 45,
                'bedrooms' => 2,
                'bathrooms' => 1,
                'siteplan_image_key' => 'properties/another-siteplan.png',
            ])
            ->assertSessionHasErrors('siteplan_image_key');

        $this->assertSame('31.25', $lot->refresh()->x_coordinate);
        $this->assertNull($lot->siteplan_positions);
    }

    public function test_invalid_marker_coordinates_and_partial_coordinate_pairs_are_rejected(): void
    {
        $property = Property::factory()->create();
        $block = $property->residentialBlocks()->create(['name' => 'Blok B']);
        $admin = User::factory()->create();
        $validLotAttributes = [
            'lot_number' => 'B-01',
            'status' => 'Tersedia',
            'price' => 200000000,
            'land_area' => 60,
            'building_area' => 36,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '101',
            'y_coordinate' => '50',
        ];

        $this->actingAs($admin)
            ->from(route('admin.properties.inventory', $property))
            ->post(route('admin.properties.blocks.lots.store', [$property, $block]), $validLotAttributes)
            ->assertSessionHasErrors('x_coordinate');

        $validLotAttributes['x_coordinate'] = '40';
        $validLotAttributes['y_coordinate'] = '';

        $this->from(route('admin.properties.inventory', $property))
            ->post(route('admin.properties.blocks.lots.store', [$property, $block]), $validLotAttributes)
            ->assertSessionHasErrors('y_coordinate');

        $validLotAttributes['y_coordinate'] = '50';
        $validLotAttributes['rectangle_width'] = '101';
        $validLotAttributes['rectangle_height'] = '5';

        $this->from(route('admin.properties.inventory', $property))
            ->post(route('admin.properties.blocks.lots.store', [$property, $block]), $validLotAttributes)
            ->assertSessionHasErrors('rectangle_width');

        $this->assertDatabaseCount('residential_lots', 0);
    }

    public function test_inventory_endpoints_are_authenticated_and_scoped_to_residential_properties(): void
    {
        $housingProperty = Property::factory()->create();
        $commercialProperty = Property::factory()->create(['type' => 'Komersial']);

        $this->get(route('admin.properties.inventory', $housingProperty))
            ->assertRedirect(route('login'));

        $otherBlock = $commercialProperty->residentialBlocks()->create(['name' => 'Blok X']);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('admin.properties.inventory', $commercialProperty))
            ->assertNotFound();

        $this->post(route('admin.properties.blocks.lots.store', [$housingProperty, $otherBlock]), [
            'lot_number' => 'X-01',
            'status' => 'Tersedia',
            'price' => 200000000,
            'land_area' => 60,
            'building_area' => 36,
            'bedrooms' => 2,
            'bathrooms' => 1,
            'x_coordinate' => '50',
            'y_coordinate' => '50',
        ])->assertNotFound();

        $this->assertDatabaseCount('residential_lots', 0);
    }

    public function test_deleting_a_block_removes_its_lots(): void
    {
        $property = Property::factory()->create();
        $block = ResidentialBlock::factory()->for($property)->create(['name' => 'Blok C']);
        $lot = ResidentialLot::factory()->for($block, 'residentialBlock')->create([
            'lot_number' => 'C-01',
        ]);

        $this->actingAs(User::factory()->create())
            ->delete(route('admin.properties.blocks.destroy', [$property, $block]))
            ->assertRedirect(route('admin.properties.inventory', $property));

        $this->assertDatabaseMissing('residential_blocks', ['id' => $block->id]);
        $this->assertDatabaseMissing('residential_lots', ['id' => $lot->id]);
    }

    public function test_admin_can_remove_the_siteplan_and_its_local_file(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('properties/siteplan.png', 'image');
        $property = Property::factory()->create([
            'siteplan_image' => 'properties/siteplan.png',
        ]);

        $this->actingAs(User::factory()->create())
            ->post(route('admin.properties.siteplan.update', $property), [
                'remove_siteplan' => true,
            ])
            ->assertRedirect(route('admin.properties.inventory', $property));

        $this->assertNull($property->refresh()->siteplan_image);
        Storage::disk('public')->assertMissing('properties/siteplan.png');
    }

    public function test_property_with_inventory_cannot_be_changed_to_a_non_residential_type(): void
    {
        $property = Property::factory()->create(['type' => 'Hunian']);
        $property->residentialBlocks()->create(['name' => 'Blok D']);
        $attributes = [
            'title' => $property->title,
            'location' => $property->location,
            'address' => $property->address,
            'type' => 'Komersial',
            'price' => $property->price,
            'status' => $property->status,
            'land_area' => $property->land_area,
            'building_area' => $property->building_area,
            'bedrooms' => $property->bedrooms,
            'bathrooms' => $property->bathrooms,
            'certificate' => $property->certificate,
            'year_built' => $property->year_built,
            'description' => $property->description,
            'facilities' => '',
            'gallery_images_keep' => [],
            'gallery_image_urls' => [],
        ];

        $this->actingAs(User::factory()->create())
            ->from(route('admin.dashboard'))
            ->put(route('admin.properties.update', $property), $attributes)
            ->assertSessionHasErrors('type');

        $this->assertDatabaseHas('properties', [
            'id' => $property->id,
            'type' => 'Hunian',
        ]);
    }

    public function test_commercial_and_land_property_details_remain_unchanged(): void
    {
        foreach (['Komersial', 'Kavling'] as $type) {
            $property = Property::factory()->create([
                'type' => $type,
                'siteplan_image' => 'https://example.com/siteplan.jpg',
            ]);

            $this->get(route('properties.show', $property->slug))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Properties/Show')
                    ->where('property.type', $type)
                    ->where('property.siteplan_image', 'https://example.com/siteplan.jpg'));
        }
    }
}
