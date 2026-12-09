import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import PublicLayout from '../../Layouts/PublicLayout';

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    return image.startsWith('http') ? image : `/storage/${image.replace(/^\/+/, '')}`;
};

const formatDate = (date) => new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export default function JournalShow({ post, relatedPosts }) {
    return (
        <PublicLayout>
            <Head title={`${post.title} | Property Journal`} />
            <main className="bg-[#f9f0e4] text-[#013f18]">
                <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
                    <Link href="/#journal" className="inline-flex items-center gap-2 text-sm font-semibold text-[#013f18] hover:underline">
                        <ArrowLeft size={16} />
                        Kembali ke Property Journal
                    </Link>
                    <header className="mt-8">
                        <p className="text-xs font-bold uppercase tracking-[0.16em]">{post.category}</p>
                        <h1 className="mt-4 font-display text-4xl font-medium leading-tight sm:text-6xl">{post.title}</h1>
                        {post.published_at && <p className="mt-4 text-sm text-slate-600">{formatDate(post.published_at)}</p>}
                    </header>
                    <img src={imageUrl(post.image)} alt={post.title} className="mt-8 aspect-[16/9] w-full object-cover" />
                    <p className="mt-8 border-l-2 border-[#C5A059] pl-5 text-lg leading-8 text-slate-700">{post.excerpt}</p>
                    <div className="mt-7 whitespace-pre-line text-base leading-8 text-slate-700">{post.body}</div>
                </article>

                {relatedPosts.length > 0 && (
                    <section className="border-t border-slate-200 bg-white py-12 sm:py-16">
                        <div className="mx-auto max-w-7xl px-5 sm:px-8">
                            <h2 className="font-display text-3xl font-medium sm:text-4xl">Artikel lainnya</h2>
                            <div className="mt-7 grid gap-5 md:grid-cols-3">
                                {relatedPosts.map((relatedPost) => (
                                    <article key={relatedPost.slug} className="border border-slate-200">
                                        <Link href={route('journal.show', relatedPost.slug)} className="block overflow-hidden">
                                            <img src={imageUrl(relatedPost.image)} alt={relatedPost.title} className="aspect-[16/10] w-full object-cover transition duration-500 hover:scale-105" />
                                        </Link>
                                        <div className="p-5">
                                            <p className="text-[10px] font-bold uppercase tracking-wide">{relatedPost.category}</p>
                                            <h3 className="mt-2 font-display text-2xl font-medium">
                                                <Link href={route('journal.show', relatedPost.slug)} className="hover:underline">{relatedPost.title}</Link>
                                            </h3>
                                            <p className="mt-2 text-sm leading-6 text-slate-600">{relatedPost.excerpt}</p>
                                            <Link href={route('journal.show', relatedPost.slug)} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
                                                Baca artikel <ArrowUpRight size={15} />
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
            </main>
        </PublicLayout>
    );
}
