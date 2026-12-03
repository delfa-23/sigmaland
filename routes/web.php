<?php

use App\Http\Controllers\Admin\InquiryController as AdminInquiryController;
use App\Http\Controllers\Admin\PropertyController as AdminPropertyController;
use App\Http\Controllers\Admin\ResidentialInventoryController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\InquiryController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/properties/{property:slug}', [HomeController::class, 'show'])->name('properties.show');

Route::post('/inquiries', [InquiryController::class, 'store'])->name('inquiries.store');

Route::middleware('auth')->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [AdminPropertyController::class, 'index'])->name('dashboard');
    Route::resource('properties', AdminPropertyController::class)->only([
        'store',
        'update',
        'destroy',
    ]);
    Route::get('/properties/{property}/inventory', [ResidentialInventoryController::class, 'show'])
        ->name('properties.inventory');
    Route::post('/properties/{property}/siteplan', [ResidentialInventoryController::class, 'updateSiteplan'])
        ->name('properties.siteplan.update');
    Route::post('/properties/{property}/blocks', [ResidentialInventoryController::class, 'storeBlock'])
        ->name('properties.blocks.store');
    Route::put('/properties/{property}/blocks/{residentialBlock}', [ResidentialInventoryController::class, 'updateBlock'])
        ->name('properties.blocks.update');
    Route::delete('/properties/{property}/blocks/{residentialBlock}', [ResidentialInventoryController::class, 'destroyBlock'])
        ->name('properties.blocks.destroy');
    Route::post('/properties/{property}/blocks/{residentialBlock}/lots', [ResidentialInventoryController::class, 'storeLot'])
        ->name('properties.blocks.lots.store');
    Route::put('/properties/{property}/blocks/{residentialBlock}/lots/{residentialLot}', [ResidentialInventoryController::class, 'updateLot'])
        ->name('properties.blocks.lots.update');
    Route::delete('/properties/{property}/blocks/{residentialBlock}/lots/{residentialLot}', [ResidentialInventoryController::class, 'destroyLot'])
        ->name('properties.blocks.lots.destroy');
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
