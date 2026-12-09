import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, FilePlus2, PencilLine, Trash2 } from 'lucide-react';

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    return image.startsWith('http') ? image : `/storage/${image.replace(/^\/+/, '')}`;
};

export default function JournalIndex({ posts }) {
    const { flash } = usePage().props;

    const deletePost = (post) => {
        if (window.confirm(`Hapus artikel "${post.title}"?`)) {
            router.delete(route('admin.journal.destroy', post.id));
        }
    };

    return (
        <div className="min-h-screen bg-[#f5f6f8] text-[#0F2537]">
            <Head title="Kelola Journal" />
            <main className="mx-auto max-w-7xl space-y-6 px-5 py-7 sm:px-8 lg:px-10">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href={route('admin.dashboard')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#0F2537]">
                            <ArrowLeft size={16} />
                            Kembali ke dashboard
                        </Link>
                        <h1 className="mt-4 font-serif text-3xl font-semibold">Property Journal</h1>
                        <p className="mt-2 text-sm text-slate-600">Buat, edit, terbitkan, dan hapus artikel berita untuk halaman publik.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link href={route('admin.website-content.index')} className="border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-white">
                            Kelola gambar website
                        </Link>
                        <Link href={route('admin.journal.create')} className="inline-flex items-center gap-2 bg-[#0F2537] px-4 py-2.5 text-sm font-semibold text-white">
                            <FilePlus2 size={16} />
                            Tulis artikel
                        </Link>
                    </div>
                </header>

                {flash?.success && (
                    <div role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.success}
                    </div>
                )}

                <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                                <tr>
                                    <th className="px-5 py-4 font-semibold">Artikel</th>
                                    <th className="px-5 py-4 font-semibold">Kategori</th>
                                    <th className="px-5 py-4 font-semibold">Status</th>
                                    <th className="px-5 py-4 text-right font-semibold">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {posts.map((post) => (
                                    <tr key={post.id}>
                                        <td className="px-5 py-4">
                                            <div className="flex min-w-64 items-center gap-3">
                                                <img src={imageUrl(post.image)} alt="" className="h-14 w-20 shrink-0 object-cover" />
                                                <div className="min-w-0">
                                                    <p className="font-semibold">{post.title}</p>
                                                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{post.excerpt}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">{post.category}</td>
                                        <td className="px-5 py-4">
                                            <span className={`inline-flex px-2.5 py-1 text-xs font-semibold ${post.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                                                {post.is_published ? 'Terbit' : 'Draft'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">
                                                {post.is_published && (
                                                    <Link href={route('journal.show', post.slug)} className="border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50">
                                                        Lihat
                                                    </Link>
                                                )}
                                                <Link href={route('admin.journal.edit', post.id)} className="inline-flex items-center gap-1 border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50">
                                                    <PencilLine size={13} />
                                                    Edit
                                                </Link>
                                                <button type="button" onClick={() => deletePost(post)} className="inline-flex items-center gap-1 border border-red-200 px-3 py-2 text-xs text-red-700 hover:bg-red-50">
                                                    <Trash2 size={13} />
                                                    Hapus
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {posts.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-5 py-14 text-center text-sm text-slate-500">
                                            Belum ada artikel. Buat artikel pertama untuk ditampilkan di halaman publik.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </div>
    );
}
