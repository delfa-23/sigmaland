<?php

namespace App\Models;

use Database\Factories\ResidentialLotFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ResidentialLot extends Model
{
    /** @use HasFactory<ResidentialLotFactory> */
    use HasFactory;

    protected $fillable = [
        'residential_block_id',
        'lot_number',
        'status',
        'price',
        'land_area',
        'building_area',
        'bedrooms',
        'bathrooms',
        'x_coordinate',
        'y_coordinate',
        'rectangle_width',
        'rectangle_height',
        'siteplan_positions',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'land_area' => 'integer',
            'building_area' => 'integer',
            'bedrooms' => 'integer',
            'bathrooms' => 'integer',
            'x_coordinate' => 'decimal:2',
            'y_coordinate' => 'decimal:2',
            'rectangle_width' => 'decimal:2',
            'rectangle_height' => 'decimal:2',
            'siteplan_positions' => 'array',
        ];
    }

    public function residentialBlock(): BelongsTo
    {
        return $this->belongsTo(ResidentialBlock::class);
    }
}
