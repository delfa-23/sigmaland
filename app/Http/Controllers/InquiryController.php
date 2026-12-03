<?php

namespace App\Http\Controllers;

use App\Models\Inquiry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class InquiryController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'property_id' => ['required', 'integer', 'exists:properties,id'],
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'visit_date' => ['required', 'date', 'after_or_equal:today'],
            'message' => ['nullable', 'string', 'max:5000'],
        ]);

        Inquiry::create($validated);

        return back()->with('success', 'Permintaan jadwal survei berhasil dikirim. Tim SIGMALAND akan segera menghubungi Anda.');
    }
}
