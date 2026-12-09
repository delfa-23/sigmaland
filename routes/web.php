<?php

use App\Http\Controllers\Admin\InquiryController as AdminInquiryController;
use App\Http\Controllers\Admin\JournalPostController;
use App\Http\Controllers\Admin\PropertyController as AdminPropertyController;
use App\Http\Controllers\Admin\ResidentialInventoryController;
use App\Http\Controllers\Admin\WebsiteContentController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\InquiryController;
use App\Http\Controllers\JournalController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/properties/{property:slug}', [HomeController::class, 'show'])->name('properties.show');
Route::get('/journal/{journalPost}', [JournalController::class, 'show'])->name('journal.show');

Route::post('/inquiries', [InquiryController::class, 'store'])->name('inquiries.store');

Route::middleware('auth')->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminPropertyController::class, 'index'])->name('dashboard');
    Route::get('/website-content', [WebsiteContentController::class, 'index'])
        ->name('website-content.index');
    Route::put('/website-content', [WebsiteContentController::class, 'update'])
        ->name('website-content.update');
    Route::resource('journal', JournalPostController::class)
        ->except(['show'])
        ->parameters(['journal' => 'journalPost']);
    Route::resource('properties', AdminPropertyController::class)->only([
        'store',
        'update',
        'destroy',
    ]);
    Route::get('/properties/{property}/inventory', [ResidentialInventoryController::class, 'show'])
        ->name('properties.inventory');
    Route::put('/properties/{property}/siteplan-source', [ResidentialInventoryController::class, 'updateSiteplanSource'])
        ->name('properties.siteplan-source.update');
    Route::put('/properties/{property}/mulia-lots/{lot}', [ResidentialInventoryController::class, 'updateMuliaLot'])
        ->name('properties.mulia-lots.update');
    Route::put('/properties/{property}/mulia-facilities/{facility}', [ResidentialInventoryController::class, 'updateMuliaFacility'])
        ->name('properties.mulia-facilities.update');
    Route::post('/properties/{property}/nearby-places', [ResidentialInventoryController::class, 'storeNearbyPlace'])
        ->name('properties.nearby_places.store');
    Route::put('/properties/{property}/nearby-places/{nearbyPlace}', [ResidentialInventoryController::class, 'updateNearbyPlace'])
        ->name('properties.nearby_places.update');
    Route::delete('/properties/{property}/nearby-places/{nearbyPlace}', [ResidentialInventoryController::class, 'destroyNearbyPlace'])
        ->name('properties.nearby_places.destroy');
    Route::patch('/inquiries/{inquiry}', [AdminInquiryController::class, 'markContacted'])
        ->name('inquiries.update');
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
