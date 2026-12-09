import { Head, Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowLeft,
    ArrowUpRight,
    Bath,
    BedDouble,
    Building2,
    CalendarDays,
    Check,
    FileCheck2,
    MapPin,
    Ruler,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../Components/ui/Badge';
import { Button } from '../../Components/ui/Button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '../../Components/ui/Card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../../Components/ui/Dialog';
import { Input } from '../../Components/ui/Input';
import { Label } from '../../Components/ui/Label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../Components/ui/Tabs';
import PublicLayout from '../../Layouts/PublicLayout';
import { createWhatsAppUrl } from '../../lib/whatsapp';

const statusVariants = {
    Tersedia: 'success',
    Terpesan: 'warning',
    Terjual: 'muted',
    available: 'success',
    booked: 'warning',
    booking: 'warning',
    blocked: 'warning',
    process: 'warning',
    sp3: 'warning',
    akad: 'muted',
    finish: 'muted',
    cancelled: 'muted',
};

const lotStatusLabels = {
    available: 'Tersedia',
    booked: 'Terpesan',
    booking: 'Proses pemesanan',
    blocked: 'Diblokir',
    process: 'Dalam proses',
    sp3: 'SP3',
    akad: 'Akad',
    finish: 'Selesai',
    cancelled: 'Dibatalkan',
};

const lotStatusClasses = {
    Tersedia: 'bg-emerald-100 text-emerald-800',
    available: 'bg-emerald-100 text-emerald-800',
    Terpesan: 'bg-amber-100 text-amber-800',
    booked: 'bg-amber-100 text-amber-800',
    booking: 'bg-amber-100 text-amber-800',
    blocked: 'bg-amber-100 text-amber-800',
    process: 'bg-amber-100 text-amber-800',
    sp3: 'bg-amber-100 text-amber-800',
    Terjual: 'bg-slate-200 text-slate-700',
    akad: 'bg-slate-200 text-slate-700',
    finish: 'bg-slate-200 text-slate-700',
    cancelled: 'bg-slate-200 text-slate-700',
};

const formatPrice = (price) => {
    if (price === null || price === undefined) {
        return 'Belum tersedia';
    }

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(price));
};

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

function getLocalDate() {
    const date = new Date();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
}

export default function Show({ property, relatedProperties, siteplanFeed = null }) {
    const galleryImages = [property.main_image, ...(property.gallery_images ?? [])].filter(Boolean);
    const siteplanPlans = siteplanFeed?.siteplans ?? [];
    const siteplanImages = siteplanPlans.map((plan) => plan.key);
    const [selectedSiteplanImage, setSelectedSiteplanImage] = useState(siteplanImages[0] ?? null);
    const displayedSiteplanImage = siteplanImages.includes(selectedSiteplanImage)
        ? selectedSiteplanImage
        : siteplanImages[0];
    const displayedSiteplanPlan = siteplanPlans.find((plan) => plan.key === displayedSiteplanImage);
    const [activeImage, setActiveImage] = useState(galleryImages[0] ?? property.main_image);
    const [selectedLotId, setSelectedLotId] = useState(null);
    const [inquiry, setInquiry] = useState({
        name: '',
        visitDate: '',
        message: '',
    });
    const residentialBlocks = siteplanFeed?.blocks ?? [];
    const muliaFacilities = siteplanFeed?.facilities ?? [];
    const residentialLots = residentialBlocks.flatMap((block) => block.lots.map((lot) => ({
        blockName: block.name,
        lot,
    })));
    const siteplanMarkers = siteplanFeed
        ? (displayedSiteplanPlan?.markers ?? []).map((marker) => {
            const lot = residentialLots.find((candidate) =>
                candidate.lot.id === marker.lot_id
                || (candidate.lot.lot_number === marker.lot_number && candidate.blockName === marker.block_name),
            )?.lot ?? null;

            return {
                lot,
                marker,
                position: {
                    x_coordinate: Number(marker.x) + Number(marker.width) / 2,
                    y_coordinate: Number(marker.y) + Number(marker.height) / 2,
                    rectangle_width: marker.width,
                    rectangle_height: marker.height,
                },
            };
        })
        : [];
    const isHousingDevelopment = ['Hunian', 'Subsidi'].includes(property.type);
    const selectedLot = residentialBlocks
        .flatMap((block) => block.lots)
        .find((lot) => lot.id === selectedLotId);
    const selectedBlock = residentialBlocks.find((block) =>
        block.lots.some((lot) => lot.id === selectedLotId),
    );
    const startingPrice = residentialLots.length > 0
        ? Math.min(...residentialLots.map(({ lot }) => Number(lot.price)))
        : null;
    const displayedPrice = selectedLot?.price
        ?? (isHousingDevelopment && siteplanFeed ? startingPrice : property.price);
    const specifications = [
        ...(!isHousingDevelopment || selectedLot
            ? [
                { label: 'Luas Tanah', value: selectedLot ? `${selectedLot.land_area ?? 'Belum diisi'} m²` : `${property.land_area} m²`, icon: Ruler },
                { label: 'Luas Bangunan', value: selectedLot ? `${selectedLot.building_area ?? 'Belum diisi'} m²` : `${property.building_area} m²`, icon: Building2 },
                { label: 'Kamar Tidur', value: selectedLot ? selectedLot.bedrooms ?? 'Belum diisi' : property.bedrooms, icon: BedDouble },
                { label: 'Kamar Mandi', value: selectedLot ? selectedLot.bathrooms ?? 'Belum diisi' : property.bathrooms, icon: Bath },
            ]
            : []),
        { label: 'Sertifikat', value: property.certificate, icon: FileCheck2 },
        { label: 'Tahun Bangun', value: property.year_built, icon: CalendarDays },
    ];
    const submitInquiry = (event) => {
        event.preventDefault();

        const message = [
            `Halo PT. Mulia Berkah Berdaya, saya ingin berkonsultasi mengenai ${property.title}.`,
            '',
            `Nama: ${inquiry.name.trim()}`,
            `Rencana survei: ${inquiry.visitDate}`,
            `Catatan: ${inquiry.message.trim() || '-'}`,
        ].join('\n');

        window.location.href = createWhatsAppUrl(message);
    };

    const mapsEmbedUrl =
        property.maps_embed_url ||
        `https://www.google.com/maps?q=${encodeURIComponent(property.address)}&output=embed`;
    const siteplanContent = (
        <>
            {siteplanImages.length > 1 && (
                <div role="group" aria-label="Pilih siteplan" className="mb-4 flex flex-wrap gap-2">
                    {siteplanPlans.map((plan, index) => (
                        <button
                            key={plan.key}
                            type="button"
                            aria-pressed={displayedSiteplanImage === plan.key}
                            onClick={() => setSelectedSiteplanImage(plan.key)}
                            className={`border px-4 py-2 text-sm font-medium transition ${displayedSiteplanImage === plan.key ? 'border-[#013f18] bg-[#013f18] text-white' : 'border-slate-300 text-slate-700 hover:border-[#013f18]'}`}
                        >
                            {plan.label ?? `Siteplan ${index + 1}`}
                        </button>
                    ))}
                </div>
            )}
            {displayedSiteplanImage ? (
                isHousingDevelopment ? (
                    <div className="relative mx-auto w-fit max-w-full border border-slate-200 bg-slate-50">
                        <img
                            src={displayedSiteplanPlan?.url}
                            alt={`Denah atau siteplan ${property.title}, gambar ${siteplanImages.indexOf(displayedSiteplanImage) + 1}`}
                            className="mx-auto block max-h-[75vh] max-w-full object-contain"
                            loading="lazy"
                        />
                        {siteplanMarkers.map(({ lot, marker, position }, index) => {
                            const lotNumber = lot?.lot_number ?? marker?.lot_number;
                            const lotStatus = marker?.status ?? lot?.status;
                            const remoteStatusClass = marker?.status === 'available'
                                ? 'bg-emerald-600/75'
                                : ['blocked', 'booked', 'booking', 'process', 'sp3'].includes(marker?.status)
                                    ? 'bg-amber-500/75'
                                    : 'bg-slate-600/75';

                            return (
                                <button
                                    key={lot?.id ?? `${marker?.block_name}/${marker?.lot_number}/${index}`}
                                    type="button"
                                    disabled={Boolean(siteplanFeed && !lot)}
                                    aria-label={`Lot ${lotNumber}, status ${lotStatusLabels[lotStatus] ?? lotStatus}`}
                                    aria-pressed={lot ? selectedLotId === lot.id : false}
                                    onClick={() => {
                                        if (lot) {
                                            setSelectedLotId(lot.id);
                                        }
                                    }}
                                    title={`${marker?.block_name ? `${marker.block_name}/` : ''}${lotNumber} · ${lotStatusLabels[lotStatus] ?? lotStatus}`}
                                    style={{
                                        left: `${Number(position.x_coordinate) - (Number(position.rectangle_width) || 1.8) / 2}%`,
                                        top: `${Number(position.y_coordinate) - (Number(position.rectangle_height) || 1.8) / 2}%`,
                                        width: `${Number(position.rectangle_width) || 1.8}%`,
                                        height: `${Number(position.rectangle_height) || 1.8}%`,
                                    }}
                                    className={`absolute grid place-items-center border border-white text-[7px] font-bold text-white shadow ${marker ? remoteStatusClass : lot ? (statusVariants[lot.status] === 'success' ? 'bg-emerald-600/75' : statusVariants[lot.status] === 'warning' ? 'bg-amber-500/75' : 'bg-slate-600/75') : 'bg-slate-600/75'} ${lot && selectedLotId === lot.id ? 'ring-2 ring-[#013f18]' : ''}`}
                                >
                                    {lotNumber}
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="mx-auto w-fit max-w-full border border-slate-200 bg-slate-50">
                        <img
                            src={displayedSiteplanPlan?.url}
                            alt={`Denah atau siteplan ${property.title}, gambar ${siteplanImages.indexOf(displayedSiteplanImage) + 1}`}
                            className="block max-h-[520px] max-w-full object-contain"
                            loading="lazy"
                        />
                    </div>
                )
            ) : (
                <div className="border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
                    <Building2 size={26} className="mx-auto text-[#013f18]" />
                    <p className="mt-3 text-sm text-slate-600">Denah atau siteplan belum tersedia.</p>
                    <p className="mt-1 text-xs text-slate-500">Hubungi tim kami untuk informasi lebih lanjut.</p>
                </div>
            )}
            {isHousingDevelopment && residentialBlocks.length > 0 && (
                <div className="mt-6 space-y-5">
                    {selectedLot && (
                        <div className="border border-[#013f18] bg-amber-50 px-4 py-3 text-sm text-[#013f18]">
                            <strong>Lot {selectedLot.lot_number}</strong>
                            <span className="mx-2 text-slate-400">·</span>
                            {lotStatusLabels[selectedLot.status] ?? selectedLot.status}
                            <span className="mx-2 text-slate-400">·</span>
                            {formatPrice(selectedLot.price)}
                            <p className="mt-1 text-xs text-slate-600">
                                LT {selectedLot.land_area ?? 'Belum diisi'} m² · LB {selectedLot.building_area ?? 'Belum diisi'} m² · {selectedLot.bedrooms ?? 'Belum diisi'} kamar tidur · {selectedLot.bathrooms ?? 'Belum diisi'} kamar mandi
                            </p>
                        </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {residentialBlocks.map((block) => (
                            <section key={block.id} className="border border-slate-200">
                                <h3 className="border-b border-slate-200 bg-slate-50 px-4 py-3 font-display font-medium text-[#013f18]">
                                    {block.name}
                                </h3>
                                {block.lots.length > 0 ? (
                                    <ul className="divide-y divide-slate-100">
                                        {block.lots.map((lot) => (
                                            <li key={lot.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedLotId(lot.id)}
                                                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${selectedLotId === lot.id ? 'bg-amber-50' : ''}`}
                                                >
                                                    <span className="min-w-0">
                                                        <span className="block font-medium text-[#013f18]">Lot {lot.lot_number}</span>
                                                        <span className="mt-1 block text-xs text-slate-500">
                                                            LT {lot.land_area ?? 'Belum diisi'} m² · LB {lot.building_area ?? 'Belum diisi'} m² · {lot.bedrooms ?? 'Belum diisi'} KT · {lot.bathrooms ?? 'Belum diisi'} KM
                                                        </span>
                                                        <span className="mt-1 block text-xs font-semibold text-slate-700">{formatPrice(lot.price)}</span>
                                                    </span>
                                                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${lotStatusClasses[lot.status] ?? 'bg-slate-200 text-slate-700'}`}>
                                                        {lotStatusLabels[lot.status] ?? lot.status}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="px-4 py-4 text-sm text-slate-500">Belum ada lot pada blok ini.</p>
                                )}
                            </section>
                        ))}
                    </div>
                </div>
            )}
        </>
    );

    return (
        <PublicLayout>
            <Head title={property.title} />
            <main className="bg-white">
                <div className="mx-auto max-w-7xl px-5 pt-7 sm:px-8">
                    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <Link href="/" className="transition hover:text-[#013f18]">Home</Link>
                        <span aria-hidden="true">/</span>
                        <Link href="/#catalog" className="transition hover:text-[#013f18]">Katalog Properti</Link>
                        <span aria-hidden="true">/</span>
                        <span aria-current="page" className="font-medium text-[#013f18]">{property.title}</span>
                    </nav>

                    <section className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_112px]">
                        <div className="relative min-h-[300px] overflow-hidden bg-slate-100 sm:min-h-[440px] lg:min-h-[510px]">
                            <img
                                src={imageUrl(activeImage)}
                                alt={property.title}
                                className="absolute inset-0 h-full w-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 bg-gradient-to-t from-[#013f18]/80 to-transparent px-5 pb-5 pt-16 sm:px-7 sm:pb-7">
                                <div className="flex flex-wrap gap-2">
                                    <Badge variant={statusVariants[property.status] ?? 'muted'}>
                                        {property.status}
                                    </Badge>
                                </div>
                                <span className="text-xs font-medium text-white">
                                    {galleryImages.length} foto properti
                                </span>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
                            {galleryImages.map((image, index) => (
                                <button
                                    key={`${image}-${index}`}
                                    type="button"
                                    aria-label={`Tampilkan foto ${index + 1} dari ${property.title}`}
                                    aria-pressed={activeImage === image}
                                    onClick={() => setActiveImage(image)}
                                    className={`relative aspect-[4/3] overflow-hidden bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#013f18] lg:aspect-auto lg:min-h-0 ${activeImage === image ? 'ring-2 ring-inset ring-[#013f18]' : ''}`}
                                >
                                    <img
                                        src={imageUrl(image)}
                                        alt=""
                                        loading="lazy"
                                        className="h-full w-full object-cover transition duration-300 hover:scale-105"
                                    />
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className="grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14 lg:py-14">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={statusVariants[property.status] ?? 'muted'}>
                                    {property.status}
                                </Badge>
                            </div>
                            <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight text-[#013f18] sm:text-5xl">
                                {property.title}
                            </h1>
                            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-600">
                                <MapPin size={17} className="mt-0.5 shrink-0 text-[#013f18]" />
                                <span>{property.address}</span>
                            </p>
                            {selectedLot && (
                                <p className="mt-4 inline-flex items-center gap-2 bg-amber-50 px-3 py-1.5 text-sm font-medium text-[#013f18]">
                                    Lot {selectedLot.lot_number} dipilih
                                    <span className="text-slate-400">·</span>
                                    {lotStatusLabels[selectedLot.status] ?? selectedLot.status}
                                </p>
                            )}
                            <div className="mt-5">
                                <span className="block text-xs font-medium text-slate-500">
                                    {selectedLot
                                        ? `Harga lot ${selectedLot.lot_number}`
                                        : isHousingDevelopment
                                            ? 'Harga mulai'
                                            : 'Harga properti'}
                                </span>
                                <p className="mt-1 text-3xl font-bold tracking-tight text-[#013f18] sm:text-4xl">
                                    {formatPrice(displayedPrice)}
                                </p>
                            </div>
                            {isHousingDevelopment && (
                                <a
                                    href="#siteplan"
                                    className="mt-5 inline-flex min-h-11 items-center gap-2 bg-[#013f18] px-4 py-2 text-sm font-semibold text-[#f9f0e4] transition hover:opacity-90"
                                >
                                    Lihat siteplan & pilih kavling <ArrowDown size={16} />
                                </a>
                            )}

                            <div className="mt-8 grid grid-cols-2 border-l border-t border-slate-200 sm:grid-cols-3">
                                {specifications.map(({ label, value, icon: Icon }) => (
                                    <div key={label} className="flex min-h-[88px] items-center gap-3 border-b border-r border-slate-200 px-3 py-4 sm:px-4">
                                        <span className="grid size-9 shrink-0 place-items-center bg-slate-50 text-[#013f18]">
                                            <Icon size={18} strokeWidth={1.7} />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-[11px] text-slate-500">{label}</span>
                                            <strong className="mt-1 block truncate text-sm font-semibold text-[#013f18]">{value}</strong>
                                        </span>
                                    </div>
                                ))}
                                {isHousingDevelopment && !selectedLot && (
                                    <p className="col-span-2 border-b border-r border-slate-200 px-4 py-5 text-sm leading-6 text-slate-500 sm:col-span-3">
                                        Pilih kavling pada denah / siteplan untuk melihat luas, jumlah kamar, dan harga sesuai lot.
                                    </p>
                                )}
                            </div>

                            {isHousingDevelopment && (
                                <section
                                    id="siteplan"
                                    className="mt-10 scroll-mt-32 overflow-hidden border-2 border-[#013f18] bg-white shadow-sm"
                                >
                                    <div className="bg-[#013f18] px-5 py-5 text-white sm:px-6">
                                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E3C47C]">
                                            Pilih kavling
                                        </p>
                                        <h2 className="mt-1 font-display text-4xl font-medium sm:text-5xl">
                                            Lihat siteplan dan pilih lot
                                        </h2>
                                        <p className="mt-2 text-sm leading-6 text-slate-200">
                                            Tekan kotak kavling pada denah untuk melihat harga dan detail lengkapnya.
                                        </p>
                                    </div>
                                    <div className="p-4 sm:p-6">{siteplanContent}</div>
                                </section>
                            )}

                            <section className="mt-10">
                                <h2 className="mb-4 font-display text-4xl font-medium text-[#013f18] sm:text-5xl">Informasi Properti</h2>
                                <Tabs defaultValue="description">
                                    <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
                                        <TabsTrigger value="description" className="px-3 sm:px-4">Deskripsi</TabsTrigger>
                                        <TabsTrigger value="facilities" className="px-3 sm:px-4">Fasilitas Kawasan</TabsTrigger>
                                        {!isHousingDevelopment && (
                                            <TabsTrigger value="siteplan" className="px-3 sm:px-4">Denah / Siteplan</TabsTrigger>
                                        )}
                                    </TabsList>
                                    <TabsContent value="description">
                                        <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                                            {property.description}
                                        </p>
                                        <p className="mt-4 text-xs leading-5 text-slate-500">
                                            Harga dan ketersediaan dapat berubah. Silakan konfirmasi informasi terbaru kepada tim Mulia Berkah Berdaya.
                                        </p>
                                    </TabsContent>
                                    <TabsContent value="facilities">
                                        {property.facilities?.length > 0 ? (
                                            <ul className="grid gap-3 sm:grid-cols-2">
                                                {property.facilities.map((facility) => (
                                                    <li key={facility} className="flex items-center gap-2 text-sm text-slate-600">
                                                        <Check size={16} className="shrink-0 text-[#013f18]" />
                                                        {facility}
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="text-sm text-slate-500">Informasi fasilitas kawasan belum tersedia.</p>
                                        )}
                                        {muliaFacilities.length > 0 && (
                                            <div className="mt-6 space-y-3">
                                                <h3 className="font-display text-xl font-medium text-[#013f18]">Fasilitas kawasan</h3>
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    {muliaFacilities.map((facility) => (
                                                        <article key={facility.id} className="border border-slate-200 bg-white p-4">
                                                            <h4 className="font-semibold text-slate-800">{facility.name}</h4>
                                                            {facility.description && (
                                                                <p className="mt-1 text-sm leading-6 text-slate-600">{facility.description}</p>
                                                            )}
                                                        </article>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </TabsContent>
                                    {!isHousingDevelopment && (
                                        <TabsContent value="siteplan">{siteplanContent}</TabsContent>
                                    )}
                                </Tabs>
                            </section>

                            <section className="mt-12">
                                <div className="mb-5">
                                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#013f18]">Lokasi Properti</p>
                                    <h2 className="mt-2 font-display text-4xl font-medium text-[#013f18] sm:text-5xl">Jelajahi area sekitar.</h2>
                                </div>
                                <div className="overflow-hidden border border-slate-200 bg-slate-100">
                                    <iframe
                                        src={mapsEmbedUrl}
                                        title={`Peta lokasi ${property.title}`}
                                        className="h-[300px] w-full border-0 sm:h-[360px]"
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        allowFullScreen
                                    />
                                </div>
                                <h3 className="mt-6 font-display text-2xl font-medium text-[#013f18]">Fasilitas umum terdekat</h3>
                                {property.nearby_places?.length > 0 ? (
                                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                        {property.nearby_places.map((place) => {
                                            const mapsUrl = place.maps_url ||
                                                `https://www.google.com/maps/search/${encodeURIComponent(`${place.name} dekat ${property.address}`)}`;

                                            return (
                                                <a
                                                    key={place.id}
                                                    href={mapsUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center justify-between gap-3 border border-slate-200 bg-white p-3 transition hover:border-[#013f18]"
                                                >
                                                    <span className="min-w-0">
                                                        <span className="block text-[10px] font-bold uppercase tracking-wide text-[#013f18]">{place.category}</span>
                                                        <span className="mt-1 block text-sm text-slate-700">{place.name}</span>
                                                        {place.distance && <span className="mt-1 block text-xs text-slate-500">{place.distance}</span>}
                                                    </span>
                                                    <ArrowUpRight size={15} className="shrink-0 text-slate-400" />
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <p className="mt-2 text-xs leading-5 text-slate-500">Informasi fasilitas terdekat belum tersedia.</p>
                                )}
                            </section>
                        </div>

                        <aside className="lg:sticky lg:top-24 lg:self-start">
                            <Card className="shadow-sm">
                                <CardHeader className="border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <span className="grid size-11 shrink-0 place-items-center bg-[#013f18] text-[#f9f0e4]">
                                            <Building2 size={21} />
                                        </span>
                                        <div>
                                            <CardTitle className="font-display text-2xl font-medium">Tim Marketing</CardTitle>
                                            <CardDescription className="mt-1">PT. Mulia Berkah Berdaya</CardDescription>
                                        </div>
                                    </div>
                                    <p className="pt-3 text-sm leading-6 text-slate-600">
                                        Tanyakan detail properti atau atur jadwal kunjungan dengan tim kami.
                                    </p>
                                </CardHeader>
                                <CardContent className="pt-5">
                                    <a
                                        href="#inquiry-form"
                                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 bg-[#013f18] px-4 text-sm font-semibold text-[#f9f0e4] transition hover:opacity-90"
                                    >
                                        Isi form konsultasi <ArrowUpRight size={16} />
                                    </a>

                                    <div className="my-5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                                        <span className="h-px flex-1 bg-slate-200" />
                                        atau jadwalkan survei
                                        <span className="h-px flex-1 bg-slate-200" />
                                    </div>

                                    <form id="inquiry-form" className="grid gap-4" onSubmit={submitInquiry}>
                                        <div className="grid gap-2">
                                            <Label htmlFor="inquiry-name">Nama lengkap</Label>
                                            <Input
                                                id="inquiry-name"
                                                name="name"
                                                autoComplete="name"
                                                placeholder="Masukkan nama Anda"
                                                value={inquiry.name}
                                                onChange={(event) => setInquiry((current) => ({ ...current, name: event.target.value }))}
                                                required
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="inquiry-date">Tanggal rencana survei</Label>
                                            <Input
                                                id="inquiry-date"
                                                name="visit_date"
                                                type="date"
                                                min={getLocalDate()}
                                                value={inquiry.visitDate}
                                                onChange={(event) => setInquiry((current) => ({ ...current, visitDate: event.target.value }))}
                                                required
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="inquiry-message">Catatan <span className="font-normal text-slate-500">(opsional)</span></Label>
                                            <textarea
                                                id="inquiry-message"
                                                name="message"
                                                rows="3"
                                                placeholder="Tambahkan pertanyaan atau catatan"
                                                value={inquiry.message}
                                                onChange={(event) => setInquiry((current) => ({ ...current, message: event.target.value }))}
                                                className="w-full resize-y border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#013f18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#013f18]/25"
                                            />
                                        </div>
                                        <Button type="submit" variant="default" className="w-full">
                                            Lanjut ke WhatsApp
                                        </Button>
                                    </form>
                                    <p className="mt-4 text-center text-[11px] leading-5 text-slate-500">
                                        Data Anda digunakan untuk menindaklanjuti permintaan survei ini.
                                    </p>
                                </CardContent>
                            </Card>
                        </aside>
                    </section>

                    {relatedProperties.length > 0 && (
                        <section className="border-t border-slate-200 py-12 sm:py-16">
                            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#013f18]">Pilihan Lain</p>
                                    <h2 className="mt-2 font-display text-5xl font-medium text-[#013f18] sm:text-6xl">Properti terkait</h2>
                                </div>
                                <Link href="/#catalog" className="inline-flex items-center gap-2 text-sm font-semibold text-[#013f18] hover:text-[#013f18]">
                                    Kembali ke katalog <ArrowLeft size={15} />
                                </Link>
                            </div>
                            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {relatedProperties.map((relatedProperty) => (
                                    <Card key={relatedProperty.id} className="group overflow-hidden transition hover:shadow-lg">
                                        <Link href={`/properties/${relatedProperty.slug}`} className="block aspect-[16/10] overflow-hidden bg-slate-100">
                                            <img
                                                src={imageUrl(relatedProperty.main_image)}
                                                alt={relatedProperty.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                            />
                                        </Link>
                                        <CardContent className="p-4 pt-4">
                                            <div className="flex flex-wrap gap-2">
                                                <Badge variant={statusVariants[relatedProperty.status] ?? 'muted'}>
                                                    {relatedProperty.status}
                                                </Badge>
                                            </div>
                                            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                                                <MapPin size={14} className="text-[#013f18]" />
                                                {relatedProperty.location}
                                            </p>
                                            <CardTitle className="mt-2">{relatedProperty.title}</CardTitle>
                                            <div className="mt-4 flex items-center justify-between gap-3">
                                                <strong className="text-sm">{formatPrice(relatedProperty.price)}</strong>
                                                <Link
                                                    href={`/properties/${relatedProperty.slug}`}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#013f18] hover:text-[#013f18]"
                                                >
                                                    Lihat detail <ArrowUpRight size={14} />
                                                </Link>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                <Dialog
                    open={Boolean(selectedLot)}
                    onOpenChange={(open) => {
                        if (!open) {
                            setSelectedLotId(null);
                        }
                    }}
                >
                    {selectedLot && (
                        <DialogContent className="max-w-xl">
                            <DialogHeader className="flex items-start justify-between gap-4">
                                <div>
                                    <DialogTitle className="font-display text-3xl font-medium">Detail Kavling {selectedLot.lot_number}</DialogTitle>
                                    <p className="mt-1 text-sm text-slate-500">{selectedBlock?.name}</p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Tutup detail kavling"
                                    onClick={() => setSelectedLotId(null)}
                                    className="grid size-9 shrink-0 place-items-center text-slate-500 transition hover:bg-slate-100 hover:text-[#013f18]"
                                >
                                    <X size={18} />
                                </button>
                            </DialogHeader>
                            <div className="space-y-5 overflow-y-auto p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <Badge variant={statusVariants[selectedLot.status] ?? 'muted'}>
                                        {lotStatusLabels[selectedLot.status] ?? selectedLot.status}
                                    </Badge>
                                    <span className="text-xl font-bold text-[#013f18]">
                                        {formatPrice(selectedLot.price)}
                                    </span>
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {[
                                        { label: 'Nomor lot', value: selectedLot.lot_number, icon: Building2 },
                                        { label: 'Blok', value: selectedBlock?.name ?? '-', icon: MapPin },
                                        { label: 'Luas tanah', value: `${selectedLot.land_area ?? 'Belum diisi'} m²`, icon: Ruler },
                                        { label: 'Luas bangunan', value: `${selectedLot.building_area ?? 'Belum diisi'} m²`, icon: Building2 },
                                        { label: 'Kamar tidur', value: selectedLot.bedrooms ?? 'Belum diisi', icon: BedDouble },
                                        { label: 'Kamar mandi', value: selectedLot.bathrooms ?? 'Belum diisi', icon: Bath },
                                    ].map(({ label, value, icon: Icon }) => (
                                        <div key={label} className="flex items-center gap-3 border border-slate-200 p-3">
                                            <span className="grid size-9 shrink-0 place-items-center bg-slate-50 text-[#013f18]">
                                                <Icon size={17} />
                                            </span>
                                            <span>
                                                <span className="block text-xs text-slate-500">{label}</span>
                                                <strong className="mt-0.5 block text-sm font-semibold text-[#013f18]">{value}</strong>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setSelectedLotId(null)}>
                                    Tutup
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    )}
                </Dialog>
            </main>
        </PublicLayout>
    );
}
