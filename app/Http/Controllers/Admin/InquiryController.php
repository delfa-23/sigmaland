<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Http\RedirectResponse;

class InquiryController extends Controller
{
    public function markContacted(Inquiry $inquiry): RedirectResponse
    {
        $inquiry->update(['status' => 'Dihubungi']);

        return back()->with('success', 'Jadwal survei ditandai sudah dihubungi.');
    }
}
