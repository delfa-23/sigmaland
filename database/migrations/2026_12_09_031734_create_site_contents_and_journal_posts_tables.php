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
        Schema::create('site_contents', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->json('value');
            $table->timestamps();
        });

        Schema::create('journal_posts', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('category', 120);
            $table->string('excerpt', 500);
            $table->longText('body');
            $table->string('image');
            $table->boolean('is_published')->default(false);
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
        });

        DB::table('journal_posts')->insert([
            [
                'title' => 'Langkah awal membeli rumah pertama',
                'slug' => 'langkah-awal-membeli-rumah-pertama',
                'category' => 'Home buying guide',
                'excerpt' => 'Pahami kebutuhan, siapkan dokumen, dan kenali proses pembelian sebelum menentukan pilihan.',
                'body' => 'Memiliki rumah pertama dimulai dengan memahami kebutuhan keluarga, menyiapkan dokumen, dan mempelajari tahapan pembelian. Pastikan pilihan lokasi dan anggaran sesuai dengan rencana jangka panjang.',
                'image' => 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=85',
                'is_published' => true,
                'published_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'Mengenal proses pengajuan KPR',
                'slug' => 'mengenal-proses-pengajuan-kpr',
                'category' => 'Financing',
                'excerpt' => 'Pelajari tahapan umum pengajuan pembiayaan dan hal yang perlu dipersiapkan.',
                'body' => 'Pengajuan KPR umumnya mencakup pemeriksaan kemampuan finansial, pengumpulan dokumen, penilaian properti, dan proses persetujuan bank. Persiapan yang baik membantu calon pembeli memahami setiap tahapan.',
                'image' => 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=85',
                'is_published' => true,
                'published_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'title' => 'Memilih hunian yang sesuai kebutuhan',
                'slug' => 'memilih-hunian-yang-sesuai-kebutuhan',
                'category' => 'Property insight',
                'excerpt' => 'Pertimbangkan lokasi, akses, lingkungan, spesifikasi, serta rencana jangka panjang.',
                'body' => 'Hunian yang tepat mempertimbangkan lebih dari tampilan bangunan. Perhatikan akses, lingkungan, spesifikasi rumah, dan kebutuhan keluarga saat ini maupun di masa mendatang.',
                'image' => 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=85',
                'is_published' => true,
                'published_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('journal_posts');
        Schema::dropIfExists('site_contents');
    }
};
