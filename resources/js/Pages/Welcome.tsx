import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    BedDouble,
    Building2,
    Check,
    ChevronDown,
    MapPin,
    Ruler,
    Search,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useState } from 'react';
import PublicLayout from '../Layouts/PublicLayout';
import { createWhatsAppUrl } from '../lib/whatsapp';

const services = [
    ['Rumah Subsidi FLPP', 'Informasi program rumah subsidi dan pendampingan proses pengajuan pembiayaan.'],
    ['Pendampingan Pembelian', 'Pendampingan calon pembeli dalam memahami tahapan pembelian rumah subsidi.'],
    ['Konsultasi KPR', 'Membantu memahami tahapan, dokumen, dan opsi pembiayaan rumah.'],
    ['Informasi Proyek', 'Informasi lokasi, spesifikasi, fasilitas, dan ketersediaan unit rumah subsidi.'],
];

const faqs = [
    ['Bagaimana cara mengetahui proyek yang tersedia?', 'Anda dapat melihat katalog properti atau menghubungi tim Mulia Berkah Berdaya untuk memperoleh informasi proyek dan status unit terbaru.'],
    ['Apakah Mulia Berkah Berdaya melayani rumah subsidi FLPP?', 'Ya. Tim kami dapat membantu memberikan informasi awal mengenai rumah subsidi FLPP dan tahapan pembeliannya.'],
    ['Bisakah saya berkonsultasi mengenai KPR?', 'Bisa. Kami dapat membantu menjelaskan persyaratan umum, tahapan pengajuan, dan dokumen yang perlu disiapkan.'],
    ['Bagaimana cara menjadwalkan survei lokasi?', 'Hubungi tim kami melalui tombol konsultasi untuk mengatur waktu dan lokasi survei sesuai ketersediaan proyek.'],
    ['Apakah harga dan ketersediaan unit selalu sama?', 'Harga dan ketersediaan dapat berubah. Untuk informasi terbaru, silakan konfirmasi langsung kepada tim Mulia Berkah Berdaya.'],
];

const formatPrice = (price) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(price);

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    if (image.startsWith('http://') || image.startsWith('https://')) {
        return image;
    }

    const path = image.replace(/^\/+/, '');

    return path.startsWith('storage/') ? `/${path}` : `/storage/${path}`;
};

function PropertyCard({ property }) {
    const isHousingDevelopment = ['Hunian', 'Subsidi'].includes(property.type);

    return (
        <article className="group overflow-hidden border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10">
            <Link href={`/properties/${property.slug}`} prefetch className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
                <img src={imageUrl(property.main_image)} alt={property.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </Link>
            <div className="p-5">
                <p className="flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={14} className="text-[#013f18]" />{property.location}</p>
                <h3 className="mt-3 font-serif text-2xl font-semibold text-[#013f18]">{property.title}</h3>
                <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{property.description}</p>
                {!isHousingDevelopment && (
                    <div className="mt-4 flex flex-wrap gap-4 border-b border-slate-100 pb-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5"><Ruler size={15} />LT {property.land_area} m²</span>
                        {property.building_area > 0 && <span className="inline-flex items-center gap-1.5"><Building2 size={14} />LB {property.building_area} m²</span>}
                        {property.bedrooms > 0 && <span className="inline-flex items-center gap-1.5"><BedDouble size={15} />{property.bedrooms} Kamar</span>}
                    </div>
                )}
                <div className="flex items-end justify-between gap-3 pt-4">
                    <div><span className="block text-[10px] text-slate-500">Harga mulai</span><strong className="mt-1 block text-base text-[#013f18]">{property.starting_price === null ? 'Belum tersedia' : formatPrice(property.starting_price)}</strong></div>
                    <Link href={`/properties/${property.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#013f18]">Detail <ArrowUpRight size={15} /></Link>
                </div>
            </div>
        </article>
    );
}

export default function Welcome({ properties, filters, journalPosts = [] }) {
    const [location, setLocation] = useState(filters.location);
    const [priceRange, setPriceRange] = useState(filters.price_range);
    const [openFaq, setOpenFaq] = useState(0);
    const [inquiry, setInquiry] = useState({
        name: '',
        propertyId: '',
        message: '',
        consent: false,
    });

    useLayoutEffect(() => {
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }, []);

    const submitInquiry = (event) => {
        event.preventDefault();

        const selectedProperty = properties.find((property) => String(property.id) === inquiry.propertyId);
        const message = [
            'Halo Mulia Berkah Berdaya, saya ingin berkonsultasi mengenai properti.',
            '',
            `Nama: ${inquiry.name.trim()}`,
            `Pilihan perumahan: ${selectedProperty ? `${selectedProperty.title} - ${selectedProperty.location}` : 'Belum menentukan'}`,
            `Pesan tambahan: ${inquiry.message.trim() || '-'}`,
        ].join('\n');

        window.location.href = createWhatsAppUrl(message);
    };

    useEffect(() => {
        setLocation(filters.location);
        setPriceRange(filters.price_range);
    }, [filters]);

    const searchProperties = (event) => {
        event.preventDefault();
        router.get('/', {
            location: location.trim() || undefined,
            price_range: priceRange || undefined,
        }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['properties', 'filters'],
        });
    };

    const featuredProperties = properties.filter((property) => property.status === 'Tersedia').slice(0, 3);
    const images = usePage().props.publicSiteContent?.images ?? {};

    const configuredImage = (key) => imageUrl(images[key]);
    return (
        <PublicLayout>
            <Head title="Properti Hunian & Investasi" />
            <main>
                <section id="home" className="relative isolate overflow-hidden bg-[#013f18]">
                    <div className="mx-auto grid min-h-[620px] max-w-[1440px] lg:min-h-[700px] lg:grid-cols-[52%_48%]">
                        <div className="relative z-10 flex flex-col justify-center px-5 py-16 sm:px-8 lg:px-[clamp(3rem,7vw,8rem)]">
                            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#f9f0e4]">A better place to belong</p>
                            <h1 className="mt-5 max-w-[650px] font-display text-6xl font-medium leading-[0.98] tracking-normal text-[#f9f0e4] sm:text-7xl lg:text-[88px]">
                                Ruang untuk<br className="hidden sm:block" /> Hidup yang <span className="not-italic font-medium text-[#f9f0e4]">Lebih<br className="hidden sm:block" /> Baik.</span>
                            </h1>
                            <p className="mt-7 max-w-xl text-sm leading-7 text-[#f9f0e4]/80 sm:text-base">
                                Menemukan properti bukan hanya tentang memilih bangunan. Ini tentang menemukan ruang untuk tumbuh, membangun cerita, dan merencanakan masa depan.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-6">
                                <a href="#projects" className="inline-flex min-h-12 items-center gap-3 bg-[#f9f0e4] px-6 text-sm font-semibold text-[#013f18] transition hover:opacity-90">
                                    Jelajahi Proyek <ArrowUpRight size={16} />
                                </a>
                                <a href="#contact" className="border-b border-[#f9f0e4] pb-1 text-sm font-semibold text-[#f9f0e4]">Konsultasi Properti</a>
                            </div>
                            <div className="mt-12 grid max-w-md grid-cols-2 border-t border-[#f9f0e4]/30 pt-5">
                                <div><strong className="block text-sm text-[#f9f0e4]">Hunian Pilihan</strong><span className="mt-1 block text-xs text-[#f9f0e4]/70">Untuk berbagai kebutuhan</span></div>
                                <div className="border-l border-[#f9f0e4]/30 pl-5"><strong className="block text-sm text-[#f9f0e4]">Pendampingan</strong><span className="mt-1 block text-xs text-[#f9f0e4]/70">Dalam proses pembelian</span></div>
                            </div>
                        </div>
                        <div className="relative min-h-[420px] lg:min-h-full">
                            <img src={configuredImage('hero')} alt="Arsitektur hunian modern dengan taman" className="absolute inset-0 h-full w-full object-cover" />
                            <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4 bg-white/95 p-5 text-[#013f18] sm:left-10 sm:right-10 sm:p-7">
                                <div><span className="block text-[10px] uppercase tracking-[0.16em] text-[#013f18]">Discover your next chapter</span><p className="mt-2 font-poppins text-2xl font-normal">Find a place to call home.</p></div>
                                <span className="hidden rotate-12 text-3xl text-[#013f18] sm:block">✦</span>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={searchProperties} className="relative z-20 mx-5 grid max-w-7xl gap-3 border border-slate-200 bg-white px-5 py-5 shadow-xl shadow-slate-900/10 sm:mx-8 sm:grid-cols-2 lg:mx-auto lg:mt-0 lg:mb-6 lg:w-[calc(100%-4rem)] lg:grid-cols-[1fr_1fr_auto] lg:px-6">
                        <label className="grid gap-2"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#013f18]">Lokasi pilihan</span><span className="flex h-11 items-center gap-2 border-b border-slate-300"><MapPin size={16} className="text-[#013f18]" /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Semua lokasi" className="h-full w-full border-0 p-0 text-sm focus:ring-0" /></span></label>
                        <label className="grid gap-2"><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#013f18]">Rentang harga</span><span className="relative flex h-11 items-center border-b border-slate-300"><select value={priceRange} onChange={(event) => setPriceRange(event.target.value)} className="h-full w-full appearance-none border-0 p-0 pr-8 text-sm focus:ring-0"><option value="">Semua rentang</option><option value="under-300">Di bawah Rp300 juta</option><option value="300-800">Rp300–800 juta</option><option value="over-800">Di atas Rp800 juta</option></select><ChevronDown size={15} className="pointer-events-none absolute right-0" /></span></label>
                        <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 bg-[#013f18] px-7 text-sm font-bold text-[#f9f0e4]"><Search size={16} /> Cari Properti</button>
                    </form>
                </section>


                <section id="projects" className="bg-[#f9f0e4] py-16 text-[#013f18] sm:py-20">
                    <div id="catalog" className="mx-auto max-w-7xl px-5 sm:px-8">
                        <div className="grid gap-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-end">
                            <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#013f18]">Explore our catalog</p><h2 className="mt-4 max-w-xl font-display text-5xl font-medium leading-tight sm:text-6xl">Pilihan properti untuk setiap tujuan.</h2></div>
                            <div className="lg:justify-self-end"><p className="max-w-lg text-sm leading-7 text-slate-600">Informasi kategori, spesifikasi, lokasi, dan ketersediaan ditampilkan transparan pada setiap detail properti.</p><a href="#contact" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#013f18]">Minta daftar properti <ArrowUpRight size={15} /></a></div>
                        </div>
                        {properties.length > 0 ? (
                            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{properties.map((property) => <PropertyCard key={property.id} property={property} />)}</div>
                        ) : (
                            <div className="mt-10 grid gap-5 md:grid-cols-3">
                                {[
                                    [configuredImage('catalog_one'), 'Rumah Subsidi FLPP', 'Rumah Subsidi Mulia Berkah Berdaya', 'Informasi proyek rumah subsidi, spesifikasi bangunan, lokasi, dan ketersediaan unit.'],
                                    [configuredImage('catalog_two'), 'Hunian subsidi', 'Fasilitas & Lingkungan', 'Kenali lingkungan, akses, fasilitas sekitar, serta informasi pendukung dari proyek perumahan.'],
                                    [configuredImage('catalog_three'), 'Informasi KPR', 'Proses Pengajuan KPR', 'Pahami tahapan pembelian rumah subsidi dan persiapan dokumen pengajuan KPR.'],
                                ].map(([image, label, title, description]) => (
                                    <article key={title} className="bg-white text-[#013f18]"><img src={image} alt={title} className="aspect-[16/10] w-full object-cover" /><div className="p-6"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#013f18]">{label}</p><h3 className="mt-3 font-serif text-2xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{description}</p><a href="#contact" className="mt-5 inline-flex items-center gap-2 text-xs font-bold">Pelajari <ArrowUpRight size={14} /></a></div></article>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <section id="about" className="bg-[#013f18] text-white">
                    <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16">
                        <img src={configuredImage('about')} alt="Ruang hunian dengan desain hangat" loading="lazy" className="aspect-[5/4] w-full object-cover" />
                        <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f9f0e4]">Get to know Mulia Berkah Berdaya</p><h2 className="mt-4 font-display text-5xl font-medium leading-tight text-[#f9f0e4] sm:text-6xl">Membangun ruang, menghadirkan makna.</h2><p className="mt-5 text-sm leading-7 text-slate-200">Mulia Berkah Berdaya Property hadir untuk membantu masyarakat menemukan pilihan properti yang sesuai dengan kebutuhan dan rencana hidup. Kami percaya proses memiliki properti seharusnya terasa lebih jelas, terarah, dan didampingi dengan baik.</p><p className="mt-4 text-sm leading-7 text-slate-200">Melalui informasi yang terstruktur dan komunikasi yang terbuka, kami membangun hubungan jangka panjang berlandaskan kepercayaan dan kebaikan.</p><div className="mt-7 grid grid-cols-2 gap-x-5 gap-y-4">{[['Trust', 'Kepercayaan dalam setiap proses'], ['Kindness', 'Pelayanan yang mengutamakan manusia'], ['Integrity', 'Informasi yang jelas dan bertanggung jawab'], ['Growth', 'Ruang untuk masa depan yang lebih baik']].map(([title, text]) => <div key={title}><strong className="font-serif text-lg text-[#f9f0e4]">{title}</strong><p className="mt-1 text-xs leading-5 text-slate-300">{text}</p></div>)}</div><a href="#contact" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#f9f0e4]">Kenali lebih jauh <ArrowUpRight size={15} /></a></div>
                    </div>
                </section>

                <section id="services" className="bg-[#f9f0e4] py-16 sm:py-20">
                    <div className="mx-auto max-w-7xl px-5 sm:px-8">
                        <div className="grid gap-7 lg:grid-cols-[0.75fr_1.25fr] lg:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#013f18]">How we can help</p><h2 className="mt-4 font-display text-5xl font-medium leading-tight text-[#013f18] sm:text-6xl">Layanan yang mendampingi setiap langkah Anda.</h2></div><p className="max-w-xl text-sm leading-7 text-slate-600 lg:justify-self-end">Dari mencari hunian hingga memahami pembiayaan, tim kami membantu Anda mengenali proses dan pilihan yang tersedia.</p></div>
                        <div className="mt-10 grid border-l border-t border-slate-300 md:grid-cols-2 lg:grid-cols-4">{services.map(([title, description], index) => <article key={title} className="border-b border-r border-slate-300 p-7"><span className="font-serif text-xl text-[#013f18]">0{index + 1}</span><h3 className="mt-8 font-display text-3xl font-medium text-[#013f18]">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{description}</p></article>)}</div>
                    </div>
                </section>

                <section className="bg-[#013f18] py-14 text-[#f9f0e4]"><div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 sm:px-8 md:flex-row md:items-center md:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em]">Let's make a plan</p><h2 className="mt-3 max-w-2xl font-display text-5xl font-medium leading-tight sm:text-6xl">Setiap perjalanan memiliki ruang untuk dimulai.</h2><p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200">Ceritakan kebutuhan properti Anda. Tim Mulia Berkah Berdaya siap membantu memberikan informasi awal dan mendampingi langkah berikutnya.</p></div><a href="#contact" className="inline-flex min-h-12 shrink-0 items-center gap-3 border border-[#f9f0e4] px-6 text-sm font-bold text-[#f9f0e4]">Mulai Konsultasi <ArrowUpRight size={16} /></a></div></section>

                <section id="journal" className="bg-[#f9f0e4] text-[#013f18]">
                    <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
                    <div className="grid gap-7 lg:grid-cols-[0.75fr_1.25fr] lg:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#013f18]">Property journal</p><h2 className="mt-4 font-display text-5xl font-medium text-[#013f18] sm:text-6xl">Wawasan sebelum menentukan pilihan.</h2></div><p className="max-w-xl text-sm leading-7 text-slate-600 lg:justify-self-end">Kenali hal-hal penting seputar pembelian rumah, KPR, rumah subsidi, dan perencanaan properti.</p></div>
                    {journalPosts.length > 0 ? (
                        <div className="mt-10 grid gap-6 md:grid-cols-3">
                            {journalPosts.map((post) => (
                                <article key={post.id}>
                                    <Link href={route('journal.show', post.slug)} className="group block overflow-hidden">
                                        <img src={imageUrl(post.image)} alt={post.title} loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-105" />
                                    </Link>
                                    <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#013f18]">{post.category}</p>
                                    <h3 className="mt-3 font-display text-3xl font-medium text-[#013f18]">
                                        <Link href={route('journal.show', post.slug)} className="hover:underline">{post.title}</Link>
                                    </h3>
                                    <p className="mt-3 text-sm leading-6 text-slate-600">{post.excerpt}</p>
                                    <Link href={route('journal.show', post.slug)} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#013f18]">
                                        Baca artikel <ArrowRight size={15} />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-8 text-sm text-slate-600">Artikel terbaru akan segera hadir.</p>
                    )}
                    </div>
                </section>

                <section className="bg-[#013f18] py-16 text-center text-[#f9f0e4]"><p className="text-[10px] font-bold uppercase tracking-[0.18em]">A relationship built on trust</p><blockquote className="mx-auto mt-6 max-w-4xl px-5 font-serif text-3xl leading-tight sm:text-4xl">“Kami percaya pengalaman memiliki properti yang baik dimulai dari informasi yang jelas dan pendampingan yang tulus.”</blockquote><p className="mt-7 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">Mulia Berkah Berdaya Property · Built on Trust and Kindness</p></section>

                <section className="bg-[#f9f0e4] text-[#013f18]">
                    <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.72fr_1.28fr]">
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#013f18]">Need to know</p><h2 className="mt-4 font-display text-5xl font-medium text-[#013f18] sm:text-6xl">Pertanyaan yang sering diajukan.</h2><p className="mt-4 max-w-md text-sm leading-7 text-slate-600">Informasi awal untuk membantu Anda memahami proses pencarian dan pembelian properti.</p></div>
                    <div className="border-t border-slate-300">{faqs.map(([question, answer], index) => <div key={question} className="border-b border-slate-300"><button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="flex w-full items-center justify-between gap-5 py-5 text-left text-sm font-bold text-[#013f18]"><span>{question}</span><span className="text-xl text-[#013f18]">{openFaq === index ? '−' : '+'}</span></button>{openFaq === index && <p className="pb-5 pr-10 text-sm leading-7 text-slate-600">{answer}</p>}</div>)}</div>
                    </div>
                </section>

                <section id="contact" className="border-t border-[#013f18] bg-[#013f18] text-white">
                    <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.82fr_1.18fr]">
                        <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f9f0e4]">Hubungi Kami</p><h2 className="mt-4 font-display text-5xl font-medium leading-tight text-[#f9f0e4] sm:text-6xl">Mari temukan ruang terbaik Anda.</h2><p className="mt-5 max-w-md text-sm leading-7 text-slate-200">Sampaikan kebutuhan properti Anda. Tim kami akan membantu mengarahkan informasi yang relevan.</p><div className="mt-8 grid gap-4"><div><strong className="text-sm text-[#f9f0e4]">Alamat kantor</strong><p className="mt-1 text-sm text-slate-200">Komplek Tasbi 2 Blok 5 No. 109, Medan, Sumatera Utara.</p></div><div><strong className="text-sm text-[#f9f0e4]">Email</strong><p className="mt-1 text-sm text-slate-200"><a className="hover:underline" href="mailto:muliapropertyofficial@gmail.com">muliapropertyofficial@gmail.com</a></p></div><div><strong className="text-sm text-[#f9f0e4]">Jam operasional</strong><p className="mt-1 text-sm text-slate-200">08:00 - 17:00 (Senin - Sabtu)</p></div></div></div>
                        <div className="bg-white p-6 shadow-sm sm:p-8">
                            <h3 className="font-display text-4xl font-medium text-[#013f18]">Ceritakan kebutuhan Anda</h3>
                            <form onSubmit={submitInquiry} className="mt-7 grid gap-5">
                                <label className="grid gap-2"><span className="text-xs font-bold text-[#013f18]">Nama lengkap</span><input value={inquiry.name} onChange={(event) => setInquiry((current) => ({ ...current, name: event.target.value }))} required autoComplete="name" placeholder="Nama Anda" className="h-12 border-slate-300 px-4 text-sm focus:border-[#013f18] focus:ring-[#013f18]" /></label>
                                <label className="grid gap-2"><span className="text-xs font-bold text-[#013f18]">Pilihan perumahan</span><select value={inquiry.propertyId} onChange={(event) => setInquiry((current) => ({ ...current, propertyId: event.target.value }))} required className="h-12 border-slate-300 px-4 text-sm focus:border-[#013f18] focus:ring-[#013f18]"><option value="">Pilih perumahan</option><option value="undecided">Saya belum menentukan perumahan</option>{properties.map((property) => <option key={property.id} value={String(property.id)}>{property.title} - {property.location}</option>)}</select></label>
                                <label className="grid gap-2"><span className="text-xs font-bold text-[#013f18]">Pesan / kebutuhan tambahan <span className="font-normal text-slate-500">(opsional)</span></span><textarea value={inquiry.message} onChange={(event) => setInquiry((current) => ({ ...current, message: event.target.value }))} rows="4" placeholder="Ceritakan kebutuhan Anda..." className="border-slate-300 px-4 py-3 text-sm focus:border-[#013f18] focus:ring-[#013f18]" /></label>
                                <label className="flex items-start gap-3 text-xs leading-5 text-slate-600"><input type="checkbox" checked={inquiry.consent} onChange={(event) => setInquiry((current) => ({ ...current, consent: event.target.checked }))} required className="mt-0.5 border-slate-300 text-[#013f18] focus:ring-[#013f18]" /><span>Saya setuju untuk dihubungi oleh tim Mulia Berkah Berdaya terkait permintaan ini.</span></label>
                                <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-3 bg-[#013f18] px-6 text-sm font-bold text-[#f9f0e4]">Lanjut ke WhatsApp <ArrowUpRight size={16} /></button>
                            </form>
                        </div>
                    </div>
                </section>
            </main>
        </PublicLayout>
    );
}
