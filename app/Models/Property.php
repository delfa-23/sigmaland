<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Property extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'location',
        'address',
        'type',
        'price',
        'status',
        'land_area',
        'building_area',
        'bedrooms',
        'bathrooms',
        'certificate',
        'year_built',
        'description',
        'facilities',
        'main_image',
        'gallery_images',
        'siteplan_image',
        'siteplan_images',
        'maps_embed_url',
        'mulia_property_id',
    ];

    protected function casts(): array
    {
        return [
            'facilities' => 'array',
            'gallery_images' => 'array',
            'siteplan_images' => 'array',
            'mulia_property_id' => 'integer',
        ];
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class);
    }

    public function residentialBlocks(): HasMany
    {
        return $this->hasMany(ResidentialBlock::class);
    }

    public function residentialLots(): HasManyThrough
    {
        return $this->hasManyThrough(ResidentialLot::class, ResidentialBlock::class);
    }

    public function nearbyPlaces(): HasMany
    {
        return $this->hasMany(PropertyNearbyPlace::class)->orderBy('sort_order')->orderBy('name');
    }

    public function isHousingDevelopment(): bool
    {
        return in_array($this->type, ['Hunian', 'Subsidi'], true);
    }
}
