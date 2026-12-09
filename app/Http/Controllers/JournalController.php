<?php

namespace App\Http\Controllers;

use App\Models\JournalPost;
use Inertia\Inertia;
use Inertia\Response;

class JournalController extends Controller
{
    public function show(string $journalPost): Response
    {
        $post = JournalPost::query()
            ->where('slug', $journalPost)
            ->where('is_published', true)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->firstOrFail();

        $relatedPosts = JournalPost::query()
            ->where('is_published', true)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now())
            ->whereKeyNot($post->getKey())
            ->latest('published_at')
            ->orderByDesc('id')
            ->limit(3)
            ->get(['title', 'slug', 'category', 'excerpt', 'image', 'published_at']);

        return Inertia::render('Journal/Show', [
            'post' => $post,
            'relatedPosts' => $relatedPosts,
        ]);
    }
}
