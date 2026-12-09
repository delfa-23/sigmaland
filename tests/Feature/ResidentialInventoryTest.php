<?php

namespace Tests\Feature;

use App\Models\Property;
use App\Models\User;
use App\Services\MuliaSitePlanClient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;
use UnexpectedValueException;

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

    public function test_admin_can_map_a_residential_property_to_a_mulia_inventory_source(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans' => Http::response([
                'data' => [
                    ['id' => 42, 'name' => 'Mulia Residence', 'starting_price' => 500000000],
                ],
            ]),
        ]);
        $property = Property::factory()->create(['type' => 'Hunian']);

        $this->actingAs(User::factory()->create())
            ->get(route('admin.properties.inventory', $property))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Properties/Inventory')
                ->where('muliaProperties.0.id', 42)
                ->where('muliaProperties.0.name', 'Mulia Residence')
                ->where('siteplanFeed', null));

        $this->put(route('admin.properties.siteplan-source.update', $property), [
            'mulia_property_id' => 42,
        ])
            ->assertRedirect(route('admin.properties.inventory', $property))
            ->assertSessionHas('success', 'Sumber siteplan berhasil diperbarui.');

        $this->assertDatabaseHas('properties', [
            'id' => $property->id,
            'mulia_property_id' => 42,
        ]);
    }

    public function test_admin_cannot_map_a_property_to_an_unknown_mulia_source(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans' => Http::response([
                'data' => [
                    ['id' => 42, 'name' => 'Mulia Residence', 'starting_price' => 500000000],
                ],
            ]),
        ]);
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'mulia_property_id' => 42,
        ]);

        $this->actingAs(User::factory()->create())
            ->from(route('admin.properties.inventory', $property))
            ->put(route('admin.properties.siteplan-source.update', $property), [
                'mulia_property_id' => 999,
            ])
            ->assertSessionHasErrors([
                'mulia_property_id' => 'Pilih perumahan Mulia Property yang tersedia.',
            ]);

        $this->assertDatabaseHas('properties', [
            'id' => $property->id,
            'mulia_property_id' => 42,
        ]);
    }

    public function test_admin_can_update_mulia_lot_details_from_sigmaland(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans/42/lots/21' => Http::response([
                'data' => [
                    'id' => 21,
                    'house_price' => 600000000,
                    'land_area' => 90,
                    'building_area' => 60,
                    'bedrooms' => 3,
                    'bathrooms' => 2,
                ],
            ]),
        ]);
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'mulia_property_id' => 42,
        ]);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->from(route('admin.properties.inventory', $property))
            ->put(route('admin.properties.mulia-lots.update', [$property, 21]), [
                'house_price' => -1,
                'land_area' => -1,
                'building_area' => 60,
                'bedrooms' => 3,
                'bathrooms' => 2,
            ])
            ->assertSessionHasErrors(['house_price', 'land_area']);

        Http::assertNothingSent();

        $this->put(route('admin.properties.mulia-lots.update', [$property, 21]), [
            'house_price' => 600000000,
            'land_area' => 90,
            'building_area' => 60,
            'bedrooms' => 3,
            'bathrooms' => 2,
        ])
            ->assertRedirect(route('admin.properties.inventory', $property))
            ->assertSessionHas('success', 'Detail kavling berhasil diperbarui di Mulia Property.');

        Http::assertSent(fn (ClientRequest $request): bool => $request->url() === 'https://mulia.test/api/v1/siteplans/42/lots/21'
            && $request->method() === 'PUT'
            && $request->hasHeader('Authorization', 'Bearer siteplan-test-token')
            && $request->data() === [
                'house_price' => 600000000,
                'land_area' => 90,
                'building_area' => 60,
                'bedrooms' => 3,
                'bathrooms' => 2,
            ]);
    }

    public function test_admin_can_update_mulia_facility_details_from_sigmaland(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans/42/facilities/31' => Http::response([
                'data' => [
                    'id' => 31,
                    'name' => 'Taman Utama',
                    'description' => 'Taman bermain keluarga',
                    'budget' => 15000000,
                ],
            ]),
        ]);
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'mulia_property_id' => 42,
        ]);

        $this->actingAs(User::factory()->create())
            ->put(route('admin.properties.mulia-facilities.update', [$property, 31]), [
                'name' => 'Taman Utama',
                'description' => 'Taman bermain keluarga',
                'budget' => 15000000,
            ])
            ->assertRedirect(route('admin.properties.inventory', $property))
            ->assertSessionHas('success', 'Fasilitas umum berhasil diperbarui di Mulia Property.');

        Http::assertSent(fn (ClientRequest $request): bool => $request->url() === 'https://mulia.test/api/v1/siteplans/42/facilities/31'
            && $request->method() === 'PUT'
            && $request->data() === [
                'name' => 'Taman Utama',
                'description' => 'Taman bermain keluarga',
                'budget' => 15000000,
            ]);
    }

    public function test_mulia_inventory_edits_require_an_authenticated_sigmaland_admin(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'mulia_property_id' => 42,
        ]);

        $this->put(route('admin.properties.mulia-lots.update', [$property, 21]), [
            'house_price' => 600000000,
            'land_area' => 90,
            'building_area' => 60,
            'bedrooms' => 3,
            'bathrooms' => 2,
        ])->assertRedirect(route('login'));

        Http::assertNothingSent();
    }

    public function test_public_and_admin_pages_receive_the_mapped_mulia_inventory_and_siteplan(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans' => Http::response([
                'data' => [
                    ['id' => 42, 'name' => 'Mulia Residence', 'starting_price' => 500000000],
                ],
            ]),
            'mulia.test/api/v1/siteplans/42' => Http::response([
                'data' => [
                    'property_id' => 42,
                    'property_name' => 'Mulia Residence',
                    'blocks' => [
                        [
                            'id' => 7,
                            'name' => 'Blok A',
                            'description' => null,
                            'lots' => [
                                [
                                    'id' => 21,
                                    'lot_number' => 'A-01',
                                    'status' => 'available',
                                    'price' => 500000000,
                                    'land_area' => 72.5,
                                    'building_area' => 45,
                                    'bedrooms' => 2,
                                    'bathrooms' => 1,
                                ],
                            ],
                        ],
                    ],
                    'facilities' => [
                        [
                            'id' => 31,
                            'name' => 'Taman Kawasan',
                            'description' => 'Area bermain keluarga',
                            'budget' => 10000000,
                            'realization' => 2000000,
                            'progress' => 20,
                            'status' => 'in_progress',
                            'status_label' => 'Dalam Proses',
                        ],
                    ],
                    'siteplans' => [
                        [
                            'key' => 'site-plans/primary.png',
                            'label' => 'Siteplan 1',
                            'url' => 'https://mulia.test/storage/site-plans/primary.png',
                            'markers' => [
                                [
                                    'block_id' => 7,
                                    'lot_id' => 21,
                                    'block_name' => 'Blok A',
                                    'lot_number' => 'A-01',
                                    'status' => 'available',
                                    'x' => 10,
                                    'y' => 20,
                                    'width' => 5,
                                    'height' => 6,
                                ],
                            ],
                        ],
                    ],
                ],
            ]),
        ]);
        $property = Property::factory()->create([
            'type' => 'Hunian',
            'mulia_property_id' => 42,
            'price' => 100000000,
        ]);
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('admin.properties.inventory', $property))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Properties/Inventory')
                ->where('siteplanFeed.property_name', 'Mulia Residence')
                ->where('siteplanFeed.blocks.0.name', 'Blok A')
                ->where('siteplanFeed.blocks.0.lots.0.price', 500000000)
                ->where('siteplanFeed.blocks.0.lots.0.land_area', 72.5)
                ->where('siteplanFeed.facilities.0.budget', 10000000)
                ->where('siteplanFeed.siteplans.0.markers.0.lot_id', 21));

        $this->get(route('properties.show', $property->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Properties/Show')
                ->where('siteplanFeed.siteplans.0.url', 'https://mulia.test/storage/site-plans/primary.png')
                ->where('siteplanFeed.blocks.0.lots.0.lot_number', 'A-01')
                ->where('siteplanFeed.blocks.0.lots.0.bedrooms', 2)
                ->where('siteplanFeed.facilities.0.name', 'Taman Kawasan')
                ->where('siteplanFeed.facilities.0.description', 'Area bermain keluarga')
                ->missing('siteplanFeed.facilities.0.budget')
                ->missing('siteplanFeed.facilities.0.realization')
                ->missing('siteplanFeed.facilities.0.progress')
                ->missing('siteplanFeed.facilities.0.status')
                ->where('siteplanFeed.siteplans.0.markers.0.x', 10));

        $this->get(route('home').'?price_range=300-800')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('properties', 1)
                ->where('properties.0.starting_price', 500000000));

        $this->get(route('home').'?price_range=under-300')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('properties', 0));
    }

    public function test_sigmaland_does_not_expose_local_siteplan_block_or_lot_mutations(): void
    {
        $property = Property::factory()->create(['type' => 'Hunian']);
        $this->actingAs(User::factory()->create());

        $this->post("/admin/properties/{$property->id}/siteplan")->assertNotFound();
        $this->post("/admin/properties/{$property->id}/blocks")->assertNotFound();
        $this->put("/admin/properties/{$property->id}/blocks/1")->assertNotFound();
        $this->delete("/admin/properties/{$property->id}/blocks/1")->assertNotFound();
        $this->post("/admin/properties/{$property->id}/blocks/1/lots")->assertNotFound();
        $this->put("/admin/properties/{$property->id}/blocks/1/lots/1")->assertNotFound();
        $this->delete("/admin/properties/{$property->id}/blocks/1/lots/1")->assertNotFound();
    }

    public function test_mulia_client_rejects_lot_data_with_an_invalid_inventory_shape(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans/42' => Http::response([
                'data' => [
                    'property_id' => 42,
                    'property_name' => 'Mulia Residence',
                    'blocks' => [
                        [
                            'id' => 7,
                            'name' => 'Blok A',
                            'lots' => [
                                ['id' => 21, 'lot_number' => 'A-01', 'status' => 'available'],
                            ],
                        ],
                    ],
                    'siteplans' => [],
                ],
            ]),
        ]);

        $this->expectException(UnexpectedValueException::class);
        $this->expectExceptionMessage('Mulia siteplan API returned an invalid lot record.');

        app(MuliaSitePlanClient::class)->siteplans(42);
    }
}
