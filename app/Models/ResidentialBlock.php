<?php

namespace App\Models;

use Database\Factories\ResidentialBlockFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ResidentialBlock extends Model
{
    /** @use HasFactory<ResidentialBlockFactory> */
    use HasFactory;

    protected $fillable = [
        'property_id',
        'name',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function residentialLots(): HasMany
    {
        return $this->hasMany(ResidentialLot::class);
    }
}
