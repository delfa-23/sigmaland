import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ImagePlus } from 'lucide-react';

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    if (image.startsWith('http') || image.startsWith('/')) {
        return image;
    }

    return `/storage/${image.replace(/^\/+/, '')}`;
};

export default function WebsiteContent({ images, imageLabels }) {
    const form = useForm(Object.fromEntries(Object.keys(imageLabels).map((key) => [key, null])));
    const { flash } = usePage().props;

    const submit = (event) => {
        event.preventDefault();
        form.transform((data) => ({ ...data, _method: 'put' }))
            .post(route('admin.website-content.update'), {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
    };

    return (
        <div className="min-h-screen bg-[#f5f6f8] text-[#0F2537]">
            <Head title="Kelola Gambar Website" />
            <main className="mx-auto max-w-7xl space-y-6 px-5 py-7 sm:px-8 lg:px-10">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href={route('admin.dashboard')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#0F2537]">
                            <ArrowLeft size={16} />
                            Kembali ke dashboard
                        </Link>
                        <h1 className="mt-4 font-serif text-3xl font-semibold">Kelola Gambar Website</h1>
                        <p className="mt-2 text-sm text-slate-600">Atur logo, gambar beranda, katalog, dan galeri yang tampil di semua ukuran layar.</p>
                    </div>
                    <Link href={route('admin.journal.index')} className="border border-[#C5A059] px-4 py-2.5 text-sm font-medium hover:bg-amber-50">
                        Kelola Journal
                    </Link>
                </header>

                {flash?.success && (
                    <div role="status" className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.success}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-6">
                    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {Object.entries(imageLabels).map(([key, label]) => (
                            <article key={key} className="space-y-3 border border-slate-200 bg-white p-4 shadow-sm">
                                <div className="flex items-center gap-2">
                                    <ImagePlus size={17} className="text-[#94712f]" />
                                    <h2 className="text-sm font-semibold">{label}</h2>
                                </div>
                                <img
                                    src={imageUrl(images[key])}
                                    alt={`Gambar saat ini: ${label}`}
                                    className={`w-full bg-slate-100 object-cover ${key === 'logo' ? 'h-36 object-contain' : 'aspect-[16/10]'}`}
                                />
                                <label className="block text-xs font-medium text-slate-600">
                                    Ganti gambar
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(event) => form.setData(key, event.target.files?.[0] ?? null)}
                                        className="mt-2 block w-full text-xs file:mr-3 file:border-0 file:bg-[#0F2537] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                                    />
                                </label>
                                {form.data[key] && <p className="truncate text-xs text-emerald-700">Dipilih: {form.data[key].name}</p>}
                                {form.errors[key] && <p className="text-xs text-red-600">{form.errors[key]}</p>}
                            </article>
                        ))}
                    </section>

                    <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
                        <p className="text-xs text-slate-500">Format JPG, PNG, atau WEBP. Maksimum 20 MB per gambar.</p>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="bg-[#0F2537] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {form.processing ? 'Menyimpan...' : 'Simpan semua gambar'}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}
