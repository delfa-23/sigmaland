<?php

namespace Tests\Feature;

use App\Models\Property;
use App\Models\ResidentialLot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PropertyCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_displays_the_seeded_property_catalog(): void
    {
        $this->seed();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('properties', 6)
            );
    }

    public function test_homepage_uses_the_mulia_starting_price_for_mapped_housing_properties(): void
    {
        config()->set('services.mulia_siteplan.url', 'https://mulia.test');
        config()->set('services.mulia_siteplan.token', 'siteplan-test-token');
        Http::preventStrayRequests();
        Http::fake([
            'mulia.test/api/v1/siteplans' => Http::response([
                'data' => [
                    ['id' => 42, 'name' => 'Mulia Residence A', 'starting_price' => 210000000],
                    ['id' => 43, 'name' => 'Mulia Residence B', 'starting_price' => 180000000],
                ],
            ]),
        ]);
        $housingProperty = Property::factory()->create([
            'type' => 'Hunian',
            'price' => 500000000,
            'mulia_property_id' => 42,
        ]);
        $firstBlock = $housingProperty->residentialBlocks()->create(['name' => 'Blok A']);
        $secondBlock = $housingProperty->residentialBlocks()->create(['name' => 'Blok B']);
        ResidentialLot::factory()->for($firstBlock, 'residentialBlock')->create(['price' => 800000000]);
        ResidentialLot::factory()->for($secondBlock, 'residentialBlock')->create(['price' => 750000000]);
        Property::factory()->create([
            'type' => 'Subsidi',
            'price' => 180000000,
            'mulia_property_id' => 43,
        ]);
        Property::factory()->create([
            'type' => 'Komersial',
            'price' => 850000000,
        ]);
        Property::factory()->create([
            'type' => 'Hunian',
            'price' => 0,
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('properties.0.starting_price', 210000000)
                ->where('properties.1.starting_price', 180000000)
                ->where('properties.2.starting_price', 850000000)
                ->where('properties.3.starting_price', null)
            );
    }

    public function test_homepage_filters_properties_by_location_type_and_price_range(): void
    {
        $this->seed();

        $this->get(route('home', [
            'location' => 'Bogor',
            'type' => 'Subsidi',
            'price_range' => 'under-300',
        ]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('filters.location', 'Bogor')
                ->where('filters.type', 'Subsidi')
                ->where('filters.price_range', 'under-300')
                ->has('properties', 1)
                ->where('properties.0.slug', 'griya-asri-bogor')
            );
    }

    public function test_price_range_filters_use_the_selected_rupiah_boundaries(): void
    {
        $this->seed();

        $this->get(route('home', ['price_range' => '300-800']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('properties', 2)
                ->where('properties.0.slug', 'cendana-residence')
                ->where('properties.1.slug', 'nawasena-garden')
            );

        $this->get(route('home', ['price_range' => 'over-800']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('properties', 1)
                ->where('properties.0.slug', 'ruko-sagara-niaga')
            );
    }

    public function test_property_detail_uses_the_slug_and_includes_three_related_properties(): void
    {
        $this->seed();

        $property = Property::query()->where('slug', 'griya-asri-bogor')->firstOrFail();

        $this->get(route('properties.show', $property->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Properties/Show')
                ->where('property.slug', 'griya-asri-bogor')
                ->has('relatedProperties', 3)
            );
    }

    public function test_database_seeder_creates_the_default_admin_and_six_properties(): void
    {
        $this->seed();
        $this->seed();

        $admin = User::query()->where('email', 'admin@sigmaland.co.id')->firstOrFail();

        $this->assertSame(6, Property::query()->count());
        $this->assertTrue(Hash::check('password', $admin->password));
    }

    public function test_buyer_can_submit_a_property_inquiry(): void
    {
        $this->seed();
        $property = Property::query()->firstOrFail();

        $this->from('/')
            ->post(route('inquiries.store'), [
                'property_id' => $property->id,
                'name' => 'Ayu Pratama',
                'phone' => '081234567890',
                'visit_date' => now()->addDays(3)->toDateString(),
                'message' => 'Saya ingin menjadwalkan survei.',
            ])
            ->assertRedirect('/')
            ->assertSessionHas('success');

        $this->assertDatabaseHas('inquiries', [
            'property_id' => $property->id,
            'name' => 'Ayu Pratama',
            'phone' => '081234567890',
            'status' => 'Baru',
        ]);
    }

    public function test_inquiry_requires_a_valid_survey_date(): void
    {
        $this->seed();
        $property = Property::query()->firstOrFail();

        $this->from('/')
            ->post(route('inquiries.store'), [
                'property_id' => $property->id,
                'name' => 'Ayu Pratama',
                'phone' => '081234567890',
            ])
            ->assertSessionHasErrors('visit_date');

        $this->assertDatabaseCount('inquiries', 0);
    }
}
