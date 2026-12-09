<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteContent extends Model
{
    protected $fillable = [
        'key',
        'value',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function homepageImages(): array
    {
        $storedImages = static::query()
            ->where('key', 'homepage_images')
            ->first()
            ?->value;

        $defaultImages = config('site-content.default_images', []);
        $allowedStoredImages = is_array($storedImages)
            ? array_intersect_key($storedImages, $defaultImages)
            : [];

        return array_merge($defaultImages, $allowedStoredImages);
    }
}
