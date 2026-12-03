<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('residential_lots', function (Blueprint $table) {
            $table->decimal('rectangle_width', 5, 2)->nullable()->after('y_coordinate');
            $table->decimal('rectangle_height', 5, 2)->nullable()->after('rectangle_width');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('residential_lots', function (Blueprint $table) {
            $table->dropColumn(['rectangle_width', 'rectangle_height']);
        });
    }
};
