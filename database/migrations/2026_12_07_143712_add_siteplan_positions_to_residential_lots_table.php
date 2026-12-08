<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('residential_lots', function (Blueprint $table) {
            $table->json('siteplan_positions')->nullable();
        });

        DB::table('residential_lots')
            ->join('residential_blocks', 'residential_blocks.id', '=', 'residential_lots.residential_block_id')
            ->join('properties', 'properties.id', '=', 'residential_blocks.property_id')
            ->whereNotNull('residential_lots.x_coordinate')
            ->whereNotNull('residential_lots.y_coordinate')
            ->whereNotNull('properties.siteplan_image')
            ->select([
                'residential_lots.id',
                'properties.siteplan_image',
                'residential_lots.x_coordinate',
                'residential_lots.y_coordinate',
                'residential_lots.rectangle_width',
                'residential_lots.rectangle_height',
            ])
            ->chunkById(100, function ($lots): void {
                foreach ($lots as $lot) {
                    DB::table('residential_lots')
                        ->where('id', $lot->id)
                        ->update([
                            'siteplan_positions' => json_encode([
                                $lot->siteplan_image => [
                                    'x_coordinate' => $lot->x_coordinate,
                                    'y_coordinate' => $lot->y_coordinate,
                                    'rectangle_width' => $lot->rectangle_width,
                                    'rectangle_height' => $lot->rectangle_height,
                                ],
                            ], JSON_THROW_ON_ERROR),
                        ]);
                }
            }, 'residential_lots.id', 'id');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('residential_lots', function (Blueprint $table) {
            $table->dropColumn('siteplan_positions');
        });
    }
};
