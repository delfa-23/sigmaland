import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    return image.startsWith('http') ? image : `/storage/${image.replace(/^\/+/, '')}`;
};

export default function JournalForm({ post }) {
    const form = useForm({
        title: post?.title ?? '',
        category: post?.category ?? '',
        excerpt: post?.excerpt ?? '',
        body: post?.body ?? '',
        image: null,
        is_published: post?.is_published ?? false,
    });

    const submit = (event) => {
        event.preventDefault();
        const url = post
            ? route('admin.journal.update', post.id)
            : route('admin.journal.store');
        const data = post
            ? { ...form.data, _method: 'put' }
            : form.data;

        form.transform(() => data).post(url, {
            forceFormData: true,
        });
    };

    return (
        <div className="min-h-screen bg-[#f5f6f8] text-[#0F2537]">
            <Head title={post ? 'Edit Artikel Journal' : 'Tulis Artikel Journal'} />
            <main className="mx-auto max-w-4xl space-y-6 px-5 py-7 sm:px-8 lg:px-10">
                <header>
                    <Link href={route('admin.journal.index')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#0F2537]">
                        <ArrowLeft size={16} />
                        Kembali ke Journal
                    </Link>
                    <h1 className="mt-4 font-serif text-3xl font-semibold">{post ? 'Edit Artikel' : 'Tulis Artikel Baru'}</h1>
                    <p className="mt-2 text-sm text-slate-600">Artikel yang diterbitkan akan tampil di Property Journal pada halaman publik.</p>
                </header>

                <form onSubmit={submit} className="space-y-5 border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    <label className="block text-sm font-medium">
                        Judul artikel
                        <input
                            type="text"
                            value={form.data.title}
                            onChange={(event) => form.setData('title', event.target.value)}
                            maxLength={255}
                            required
                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2.5 text-sm focus:border-[#C5A059] focus:outline-none"
                        />
                        {form.errors.title && <span className="mt-1 block text-xs text-red-600">{form.errors.title}</span>}
                    </label>

                    <label className="block text-sm font-medium">
                        Kategori
                        <input
                            type="text"
                            value={form.data.category}
                            onChange={(event) => form.setData('category', event.target.value)}
                            maxLength={120}
                            placeholder="Contoh: Panduan KPR"
                            required
                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2.5 text-sm focus:border-[#C5A059] focus:outline-none"
                        />
                        {form.errors.category && <span className="mt-1 block text-xs text-red-600">{form.errors.category}</span>}
                    </label>

                    <label className="block text-sm font-medium">
                        Ringkasan
                        <textarea
                            rows={3}
                            value={form.data.excerpt}
                            onChange={(event) => form.setData('excerpt', event.target.value)}
                            maxLength={500}
                            required
                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2.5 text-sm focus:border-[#C5A059] focus:outline-none"
                        />
                        {form.errors.excerpt && <span className="mt-1 block text-xs text-red-600">{form.errors.excerpt}</span>}
                    </label>

                    <label className="block text-sm font-medium">
                        Isi artikel
                        <textarea
                            rows={12}
                            value={form.data.body}
                            onChange={(event) => form.setData('body', event.target.value)}
                            required
                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2.5 text-sm leading-7 focus:border-[#C5A059] focus:outline-none"
                        />
                        {form.errors.body && <span className="mt-1 block text-xs text-red-600">{form.errors.body}</span>}
                    </label>

                    <div className="space-y-3">
                        {post?.image && (
                            <div>
                                <span className="mb-2 block text-sm font-medium">Gambar saat ini</span>
                                <img src={imageUrl(post.image)} alt={post.title} className="aspect-[16/9] max-h-72 w-full object-cover sm:w-2/3" />
                            </div>
                        )}
                        <label className="block text-sm font-medium">
                            {post ? 'Ganti gambar artikel' : 'Gambar artikel'}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(event) => form.setData('image', event.target.files?.[0] ?? null)}
                                required={!post}
                                className="mt-1.5 block w-full text-sm file:mr-3 file:border-0 file:bg-[#0F2537] file:px-3 file:py-2.5 file:font-semibold file:text-white"
                            />
                            <span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, atau WEBP, maksimal 20 MB.</span>
                            {form.errors.image && <span className="mt-1 block text-xs text-red-600">{form.errors.image}</span>}
                        </label>
                    </div>

                    <label className="flex items-start gap-3 border-t border-slate-100 pt-4 text-sm">
                        <input
                            type="checkbox"
                            checked={form.data.is_published}
                            onChange={(event) => form.setData('is_published', event.target.checked)}
                            className="mt-0.5 border-slate-300 text-[#0F2537] focus:ring-[#C5A059]"
                        />
                        <span>
                            <span className="block font-semibold">Terbitkan artikel</span>
                            <span className="mt-1 block text-xs text-slate-500">Jika tidak dicentang, artikel disimpan sebagai draft dan tidak terlihat publik.</span>
                        </span>
                    </label>
                    {form.errors.is_published && <p className="text-xs text-red-600">{form.errors.is_published}</p>}

                    <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link href={route('admin.journal.index')} className="border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50">
                            Batal
                        </Link>
                        <button type="submit" disabled={form.processing} className="bg-[#0F2537] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                            {form.processing ? 'Menyimpan...' : post ? 'Simpan perubahan' : 'Simpan artikel'}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}
