import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, PencilLine, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

const markerClass = {
    available: 'bg-emerald-600',
    booked: 'bg-amber-500',
    booking: 'bg-amber-500',
    blocked: 'bg-amber-500',
    process: 'bg-amber-500',
    sp3: 'bg-amber-500',
    akad: 'bg-slate-600',
    finish: 'bg-slate-600',
    cancelled: 'bg-slate-600',
};

const statusLabel = {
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

const statusTextClass = {
    available: 'bg-emerald-100 text-emerald-800',
    booked: 'bg-amber-100 text-amber-800',
    booking: 'bg-amber-100 text-amber-800',
    blocked: 'bg-amber-100 text-amber-800',
    process: 'bg-amber-100 text-amber-800',
    sp3: 'bg-amber-100 text-amber-800',
    akad: 'bg-slate-200 text-slate-700',
    finish: 'bg-slate-200 text-slate-700',
    cancelled: 'bg-slate-200 text-slate-700',
};

const formatPrice = (price) => {
    if (price === null || price === undefined) {
        return 'Belum diisi';
    }

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(price));
};

const formatMeasurement = (measurement) => {
    if (measurement === null || measurement === undefined) {
        return 'Belum diisi';
    }

    return `${Number(measurement).toLocaleString('id-ID')} m²`;
};

export default function Inventory({
    property,
    muliaProperties = [],
    siteplanFeed = null,
    siteplanConnectionConfigured = false,
}) {
    const [selectedSiteplanKey, setSelectedSiteplanKey] = useState(siteplanFeed?.siteplans?.[0]?.key ?? null);
    const [selectedMarkerKey, setSelectedMarkerKey] = useState(null);
    const [editingNearbyPlaceId, setEditingNearbyPlaceId] = useState(null);
    const [nearbyPlaceFormOpen, setNearbyPlaceFormOpen] = useState(false);
    const [editingMuliaLotId, setEditingMuliaLotId] = useState(null);
    const [editingMuliaFacilityId, setEditingMuliaFacilityId] = useState(null);
    const { flash } = usePage().props;
    const sourceForm = useForm({
        mulia_property_id: property.mulia_property_id?.toString() ?? '',
    });
    const nearbyPlaceForm = useForm({
        name: '',
        category: '',
        distance: '',
        maps_url: '',
        sort_order: 0,
    });
    const muliaLotForm = useForm({
        house_price: '',
        land_area: '',
        building_area: '',
        bedrooms: '',
        bathrooms: '',
    });
    const muliaFacilityForm = useForm({
        name: '',
        description: '',
        budget: '',
    });
    const displayedSiteplan = siteplanFeed?.siteplans?.find((siteplan) => siteplan.key === selectedSiteplanKey)
        ?? siteplanFeed?.siteplans?.[0]
        ?? null;
    const blocks = siteplanFeed?.blocks ?? [];
    const markers = (displayedSiteplan?.markers ?? []).map((marker, index) => ({
        key: `${marker.lot_id ?? `${marker.block_name}/${marker.lot_number}`}/${index}`,
        marker,
        lot: blocks.flatMap((block) => block.lots).find((lot) => lot.id === marker.lot_id) ?? null,
    }));
    const selectedMarker = markers.find(({ key }) => key === selectedMarkerKey) ?? null;
    const muliaFacilities = siteplanFeed?.facilities ?? [];

    const updateSiteplanSource = (event) => {
        event.preventDefault();
        sourceForm.put(route('admin.properties.siteplan-source.update', property.id), {
            preserveScroll: true,
        });
    };

    const editMuliaLot = (lot) => {
        setEditingMuliaLotId(lot.id);
        muliaLotForm.setData({
            house_price: lot.price ?? '',
            land_area: lot.land_area ?? '',
            building_area: lot.building_area ?? '',
            bedrooms: lot.bedrooms ?? '',
            bathrooms: lot.bathrooms ?? '',
        });
        muliaLotForm.clearErrors();
    };

    const submitMuliaLot = (event) => {
        event.preventDefault();
        muliaLotForm.put(route('admin.properties.mulia-lots.update', {
            property: property.id,
            lot: editingMuliaLotId,
        }), {
            preserveScroll: true,
            onSuccess: () => setEditingMuliaLotId(null),
        });
    };

    const editMuliaFacility = (facility) => {
        setEditingMuliaFacilityId(facility.id);
        muliaFacilityForm.setData({
            name: facility.name,
            description: facility.description ?? '',
            budget: facility.budget ?? '',
        });
        muliaFacilityForm.clearErrors();
    };

    const submitMuliaFacility = (event) => {
        event.preventDefault();
        muliaFacilityForm.put(route('admin.properties.mulia-facilities.update', {
            property: property.id,
            facility: editingMuliaFacilityId,
        }), {
            preserveScroll: true,
            onSuccess: () => setEditingMuliaFacilityId(null),
        });
    };

    const startCreatingNearbyPlace = () => {
        setEditingNearbyPlaceId(null);
        setNearbyPlaceFormOpen(true);
        nearbyPlaceForm.setData({
            name: '',
            category: '',
            distance: '',
            maps_url: '',
            sort_order: 0,
        });
        nearbyPlaceForm.clearErrors();
    };

    const editNearbyPlace = (place) => {
        setEditingNearbyPlaceId(place.id);
        setNearbyPlaceFormOpen(true);
        nearbyPlaceForm.setData({
            name: place.name,
            category: place.category,
            distance: place.distance ?? '',
            maps_url: place.maps_url ?? '',
            sort_order: place.sort_order,
        });
        nearbyPlaceForm.clearErrors();
    };

    const submitNearbyPlace = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setEditingNearbyPlaceId(null);
                nearbyPlaceForm.reset();
                setNearbyPlaceFormOpen(false);
            },
        };

        if (editingNearbyPlaceId) {
            nearbyPlaceForm.put(route('admin.properties.nearby_places.update', {
                property: property.id,
                nearbyPlace: editingNearbyPlaceId,
            }), options);
        } else {
            nearbyPlaceForm.post(route('admin.properties.nearby_places.store', property.id), options);
        }
    };

    const deleteNearbyPlace = (place) => {
        if (window.confirm(`Hapus fasilitas ${place.name}?`)) {
            router.delete(route('admin.properties.nearby_places.destroy', {
                property: property.id,
                nearbyPlace: place.id,
            }), { preserveScroll: true });
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <Head title={`Inventaris - ${property.title}`} />
            <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href={route('admin.dashboard')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#0F2537]">
                            <ArrowLeft size={16} />
                            Kembali ke dashboard
                        </Link>
                        <h1 className="mt-4 font-serif text-3xl font-semibold text-[#0F2537]">{property.title}</h1>
                        <p className="mt-1 text-sm text-slate-500">Inventaris perumahan dikelola di Mulia Property.</p>
                    </div>
                    <Link href={route('properties.show', property.slug)} className="text-sm font-medium text-[#94712f] hover:underline">
                        Lihat halaman publik
                    </Link>
                </header>

                {flash?.success && (
                    <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.success}
                    </div>
                )}

                <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                        <h2 className="text-lg font-semibold text-[#0F2537]">Sumber data Mulia Property</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Hubungkan perumahan yang sesuai. Siteplan, blok, kavling, harga, ukuran, kamar, dan status akan mengikuti data Mulia.
                        </p>
                    </div>
                    {!siteplanConnectionConfigured ? (
                        <p role="status" className="border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                            Koneksi API Mulia belum dikonfigurasi. Isi MULIA_SITEPLAN_API_URL dan MULIA_SITEPLAN_API_TOKEN di .env Sigmaland.
                        </p>
                    ) : (
                        <form onSubmit={updateSiteplanSource} className="flex flex-wrap items-end gap-3">
                            <label className="min-w-60 flex-1 text-sm font-medium text-slate-700">
                                Perumahan sumber
                                <select
                                    value={sourceForm.data.mulia_property_id}
                                    onChange={(event) => sourceForm.setData('mulia_property_id', event.target.value)}
                                    className="mt-1.5 block w-full border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    <option value="">Pilih perumahan Mulia Property</option>
                                    {muliaProperties.map((sourceProperty) => (
                                        <option key={sourceProperty.id} value={sourceProperty.id}>
                                            {sourceProperty.name}
                                        </option>
                                    ))}
                                </select>
                                {sourceForm.errors.mulia_property_id && (
                                    <span className="mt-1 block text-xs text-red-600">{sourceForm.errors.mulia_property_id}</span>
                                )}
                            </label>
                            <button
                                type="submit"
                                disabled={sourceForm.processing}
                                className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
                            >
                                Simpan sumber
                            </button>
                        </form>
                    )}
                </section>

                {siteplanFeed ? (
                    <>
                        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-lg font-semibold text-[#0F2537]">Siteplan dari {siteplanFeed.property_name}</h2>
                                    <p className="mt-1 text-sm text-slate-500">Siteplan dan penandaan tetap dikelola di Mulia. Detail kavling dapat diedit dari halaman ini dan disimpan ke Mulia.</p>
                                </div>
                                <span className="border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                                    Sumber Mulia
                                </span>
                            </div>
                            {siteplanFeed.siteplans.length > 1 && (
                                <div role="group" aria-label="Pilih siteplan" className="flex flex-wrap gap-2">
                                    {siteplanFeed.siteplans.map((siteplan) => (
                                        <button
                                            key={siteplan.key}
                                            type="button"
                                            aria-pressed={(displayedSiteplan?.key ?? null) === siteplan.key}
                                            onClick={() => {
                                                setSelectedSiteplanKey(siteplan.key);
                                                setSelectedMarkerKey(null);
                                            }}
                                            className={`border px-3 py-2 text-sm font-medium transition ${(displayedSiteplan?.key ?? null) === siteplan.key ? 'border-[#0F2537] bg-[#0F2537] text-white' : 'border-slate-300 text-slate-700 hover:border-[#0F2537]'}`}
                                        >
                                            {siteplan.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {displayedSiteplan ? (
                                <div className="space-y-4">
                                    <div className="relative inline-block max-w-full border border-slate-200 bg-slate-50">
                                        <img
                                            src={displayedSiteplan.url}
                                            alt={`${displayedSiteplan.label} - ${siteplanFeed.property_name}`}
                                            className="pointer-events-none block max-h-[560px] max-w-full select-none object-contain"
                                        />
                                        {markers.map(({ key, marker }) => {
                                            const selected = selectedMarkerKey === key;

                                            return (
                                                <button
                                                    key={key}
                                                    type="button"
                                                    aria-label={`Lihat detail kavling ${marker.block_name}/${marker.lot_number}`}
                                                    aria-pressed={selected}
                                                    title={`${marker.block_name}/${marker.lot_number} · ${statusLabel[marker.status] ?? marker.status}`}
                                                    onClick={() => setSelectedMarkerKey(key)}
                                                    style={{
                                                        left: `${marker.x}%`,
                                                        top: `${marker.y}%`,
                                                        width: `${marker.width}%`,
                                                        height: `${marker.height}%`,
                                                    }}
                                                    className={`absolute grid place-items-center border border-white text-[7px] font-bold leading-none text-white shadow-md transition hover:brightness-110 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2537] ${markerClass[marker.status] ?? 'bg-slate-600'} ${selected ? 'z-10 ring-2 ring-[#C5A059] ring-offset-1' : ''}`}
                                                >
                                                    {marker.lot_number}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {selectedMarker && (
                                        <section aria-live="polite" aria-label="Detail kavling terpilih" className="space-y-3 border border-[#C5A059] bg-amber-50/60 p-4">
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Detail kavling dari Mulia</p>
                                                    <h3 className="mt-1 text-base font-semibold text-[#0F2537]">
                                                        {selectedMarker.marker.block_name} / {selectedMarker.marker.lot_number}
                                                    </h3>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedMarkerKey(null)}
                                                    className="border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                                >
                                                    Tutup detail
                                                </button>
                                            </div>
                                            {selectedMarker.lot ? (
                                                <div className="space-y-3">
                                                    <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                                        <div>
                                                            <dt className="text-xs text-slate-500">Status</dt>
                                                            <dd className={`mt-1 inline-flex px-2 py-1 text-xs font-semibold ${statusTextClass[selectedMarker.lot.status] ?? 'bg-slate-200 text-slate-700'}`}>
                                                                {statusLabel[selectedMarker.lot.status] ?? selectedMarker.lot.status}
                                                            </dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-slate-500">Harga</dt>
                                                            <dd className="mt-1 font-medium text-slate-800">{formatPrice(selectedMarker.lot.price)}</dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-slate-500">Luas tanah</dt>
                                                            <dd className="mt-1 font-medium text-slate-800">{formatMeasurement(selectedMarker.lot.land_area)}</dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-slate-500">Luas bangunan</dt>
                                                            <dd className="mt-1 font-medium text-slate-800">{formatMeasurement(selectedMarker.lot.building_area)}</dd>
                                                        </div>
                                                        <div>
                                                            <dt className="text-xs text-slate-500">Kamar tidur / mandi</dt>
                                                            <dd className="mt-1 font-medium text-slate-800">
                                                                {selectedMarker.lot.bedrooms ?? 'Belum diisi'} / {selectedMarker.lot.bathrooms ?? 'Belum diisi'}
                                                            </dd>
                                                        </div>
                                                    </dl>
                                                    <button
                                                        type="button"
                                                        onClick={() => editMuliaLot(selectedMarker.lot)}
                                                        className="border border-[#0F2537] px-3 py-2 text-sm font-medium text-[#0F2537] hover:bg-slate-50"
                                                    >
                                                        Edit detail kavling
                                                    </button>
                                                </div>
                                            ) : (
                                                <p className="text-sm text-slate-600">Detail kavling ini tidak tersedia pada feed Mulia.</p>
                                            )}
                                        </section>
                                    )}
                                    <div role="group" aria-label="Arti warna siteplan" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
                                        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 border border-emerald-700 bg-emerald-600" />Hijau: tersedia</span>
                                        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 border border-amber-600 bg-amber-500" />Kuning: dipesan, diblokir, atau proses</span>
                                        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 border border-slate-700 bg-slate-600" />Abu-abu: akad, selesai, atau dibatalkan</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                                    Belum ada siteplan pada perumahan sumber Mulia Property.
                                </div>
                            )}
                        </section>

                        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                            <div>
                                <h2 className="text-lg font-semibold text-[#0F2537]">Blok dan kavling dari Mulia</h2>
                                <p className="mt-1 text-sm text-slate-500">Edit harga dan detail kavling di sini; perubahan akan tersimpan langsung ke Mulia Property.</p>
                            </div>
                            {blocks.length > 0 ? (
                                <div className="space-y-5">
                                    {blocks.map((block) => (
                                        <article key={block.id} className="border border-slate-200">
                                            <header className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                                                <div>
                                                    <h3 className="font-semibold text-[#0F2537]">{block.name}</h3>
                                                    <p className="text-xs text-slate-500">{block.lots.length} kavling</p>
                                                </div>
                                                <span className="border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">Mulia Property</span>
                                            </header>
                                            {block.lots.length > 0 ? (
                                                <div className="overflow-x-auto">
                                                    <table className="w-full min-w-[700px] text-left text-sm">
                                                        <thead className="border-b border-slate-100 text-xs text-slate-500">
                                                            <tr>
                                                                <th className="px-4 py-3 font-medium">Nomor kavling</th>
                                                                <th className="px-4 py-3 font-medium">Status</th>
                                                                <th className="px-4 py-3 font-medium">Harga</th>
                                                                <th className="px-4 py-3 font-medium">LT / LB</th>
                                                                <th className="px-4 py-3 font-medium">Kamar</th>
                                                                <th className="px-4 py-3 font-medium">Aksi</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100">
                                                            {block.lots.map((lot) => (
                                                                <tr key={lot.id}>
                                                                    <td className="px-4 py-3 font-semibold text-[#0F2537]">{lot.lot_number}</td>
                                                                    <td className="px-4 py-3">
                                                                        <span className={`rounded-full px-2 py-1 text-xs ${statusTextClass[lot.status] ?? 'bg-slate-200 text-slate-700'}`}>
                                                                            {statusLabel[lot.status] ?? lot.status}
                                                                        </span>
                                                                    </td>
                                                                    <td className="whitespace-nowrap px-4 py-3">{formatPrice(lot.price)}</td>
                                                                    <td className="px-4 py-3">{formatMeasurement(lot.land_area)} / {formatMeasurement(lot.building_area)}</td>
                                                                    <td className="px-4 py-3">{lot.bedrooms ?? 'Belum diisi'} KT · {lot.bathrooms ?? 'Belum diisi'} KM</td>
                                                                    <td className="px-4 py-3">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => editMuliaLot(lot)}
                                                                            className="inline-flex items-center gap-1 border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-[#0F2537] hover:bg-slate-50"
                                                                        >
                                                                            <PencilLine size={13} />
                                                                            Edit
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <p className="px-4 py-5 text-sm text-slate-500">Belum ada kavling pada blok ini.</p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <p className="border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
                                    Belum ada blok dari perumahan sumber Mulia Property.
                                </p>
                            )}
                            {editingMuliaLotId !== null && (
                                <form onSubmit={submitMuliaLot} className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                                    <h3 className="text-base font-semibold text-[#0F2537] sm:col-span-2 lg:col-span-3">
                                        Edit detail kavling {blocks.flatMap((block) => block.lots).find((lot) => lot.id === editingMuliaLotId)?.lot_number}
                                    </h3>
                                    {[
                                        ['house_price', 'Harga', 'number'],
                                        ['land_area', 'Luas tanah (m²)', 'number'],
                                        ['building_area', 'Luas bangunan (m²)', 'number'],
                                        ['bedrooms', 'Kamar tidur', 'number'],
                                        ['bathrooms', 'Kamar mandi', 'number'],
                                    ].map(([name, label]) => (
                                        <label key={name} className="text-sm font-medium text-slate-700">
                                            {label}
                                            <input
                                                type="number"
                                                min="0"
                                                step={name === 'house_price' || name === 'bedrooms' || name === 'bathrooms' ? '1' : '0.01'}
                                                value={muliaLotForm.data[name]}
                                                onChange={(event) => muliaLotForm.setData(name, event.target.value)}
                                                required={name === 'house_price'}
                                                className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                            />
                                            {muliaLotForm.errors[name] && <span className="mt-1 block text-xs text-red-600">{muliaLotForm.errors[name]}</span>}
                                        </label>
                                    ))}
                                    <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
                                        <button type="submit" disabled={muliaLotForm.processing} className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                                            Simpan ke Mulia
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingMuliaLotId(null);
                                                muliaLotForm.reset();
                                                muliaLotForm.clearErrors();
                                            }}
                                            className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800"
                                        >
                                            Batal
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>

                        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                            <div>
                                <h2 className="text-lg font-semibold text-[#0F2537]">Fasilitas kawasan dari Mulia</h2>
                                <p className="mt-1 text-sm text-slate-500">Data ini dikelola di Mulia. Edit di sini untuk menyimpan perubahan kembali ke Mulia Property.</p>
                            </div>
                            {muliaFacilities.length > 0 ? (
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {muliaFacilities.map((facility) => (
                                        <article key={facility.id} className="space-y-3 border border-slate-200 p-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <h3 className="font-semibold text-[#0F2537]">{facility.name}</h3>
                                                    {facility.description && <p className="mt-1 text-sm text-slate-600">{facility.description}</p>}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => editMuliaFacility(facility)}
                                                    aria-label={`Edit ${facility.name}`}
                                                    className="border border-slate-300 p-2 text-slate-600 hover:bg-slate-50"
                                                >
                                                    <PencilLine size={14} />
                                                </button>
                                            </div>
                                            <dl className="grid grid-cols-2 gap-3 text-xs">
                                                <div>
                                                    <dt className="text-slate-500">Anggaran</dt>
                                                    <dd className="mt-1 font-medium text-slate-800">{formatPrice(facility.budget)}</dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-500">Realisasi</dt>
                                                    <dd className="mt-1 font-medium text-slate-800">{formatPrice(facility.realization)}</dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-500">Progres</dt>
                                                    <dd className="mt-1 font-medium text-slate-800">{Number(facility.progress).toLocaleString('id-ID')}%</dd>
                                                </div>
                                                <div>
                                                    <dt className="text-slate-500">Status</dt>
                                                    <dd className="mt-1 font-medium text-slate-800">{facility.status_label}</dd>
                                                </div>
                                            </dl>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <p className="border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                                    Belum ada fasilitas kawasan dari Mulia. Fasilitas terdekat lokal Sigmaland dapat dikelola di bagian bawah.
                                </p>
                            )}
                            {editingMuliaFacilityId !== null && (
                                <form onSubmit={submitMuliaFacility} className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                                    <h3 className="text-base font-semibold text-[#0F2537] sm:col-span-2">
                                        Edit fasilitas {muliaFacilities.find((facility) => facility.id === editingMuliaFacilityId)?.name}
                                    </h3>
                                    <label className="text-sm font-medium text-slate-700">
                                        Nama fasilitas
                                        <input
                                            type="text"
                                            value={muliaFacilityForm.data.name}
                                            onChange={(event) => muliaFacilityForm.setData('name', event.target.value)}
                                            required
                                            maxLength={255}
                                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                        />
                                        {muliaFacilityForm.errors.name && <span className="mt-1 block text-xs text-red-600">{muliaFacilityForm.errors.name}</span>}
                                    </label>
                                    <label className="text-sm font-medium text-slate-700">
                                        Anggaran
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={muliaFacilityForm.data.budget}
                                            onChange={(event) => muliaFacilityForm.setData('budget', event.target.value)}
                                            required
                                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                        />
                                        {muliaFacilityForm.errors.budget && <span className="mt-1 block text-xs text-red-600">{muliaFacilityForm.errors.budget}</span>}
                                    </label>
                                    <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                                        Keterangan
                                        <textarea
                                            rows={3}
                                            value={muliaFacilityForm.data.description}
                                            onChange={(event) => muliaFacilityForm.setData('description', event.target.value)}
                                            className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                        />
                                        {muliaFacilityForm.errors.description && <span className="mt-1 block text-xs text-red-600">{muliaFacilityForm.errors.description}</span>}
                                    </label>
                                    <div className="flex items-end gap-2 sm:col-span-2">
                                        <button type="submit" disabled={muliaFacilityForm.processing} className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                                            Simpan ke Mulia
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingMuliaFacilityId(null);
                                                muliaFacilityForm.reset();
                                                muliaFacilityForm.clearErrors();
                                            }}
                                            className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800"
                                        >
                                            Batal
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>
                    </>
                ) : (
                    <section className="rounded-lg border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-600">
                        Pilih perumahan sumber dari Mulia Property untuk menampilkan siteplan, blok, dan kavling di halaman publik dan admin.
                    </section>
                )}

                <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F2537]">Fasilitas umum terdekat</h2>
                            <p className="mt-1 text-sm text-slate-500">Kelola fasilitas marketing yang ditampilkan di halaman publik Sigmaland.</p>
                        </div>
                        <button
                            type="button"
                            onClick={startCreatingNearbyPlace}
                            className="inline-flex items-center gap-2 border border-[#C5A059] px-3 py-2 text-sm font-medium text-[#0F2537] hover:bg-amber-50"
                        >
                            <Plus size={16} />
                            Fasilitas baru
                        </button>
                    </div>

                    {(nearbyPlaceFormOpen || editingNearbyPlaceId) && (
                        <form onSubmit={submitNearbyPlace} className="grid gap-4 border-y border-slate-100 py-4 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                ['name', 'Nama fasilitas', 'text'],
                                ['category', 'Kategori', 'text'],
                                ['distance', 'Jarak', 'text'],
                                ['sort_order', 'Urutan', 'number'],
                            ].map(([name, label, type]) => (
                                <label key={name} className="text-sm font-medium text-slate-700">
                                    {label}
                                    <input
                                        type={type}
                                        min={type === 'number' ? 0 : undefined}
                                        value={nearbyPlaceForm.data[name]}
                                        onChange={(event) => nearbyPlaceForm.setData(name, event.target.value)}
                                        required={name === 'name' || name === 'category'}
                                        placeholder={name === 'distance' ? 'Contoh: 5 menit' : name === 'category' ? 'Contoh: Pendidikan' : name === 'name' ? 'Contoh: SDN 1 Bogor' : '0'}
                                        className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                    />
                                    {nearbyPlaceForm.errors[name] && <span className="mt-1 block text-xs text-red-600">{nearbyPlaceForm.errors[name]}</span>}
                                </label>
                            ))}
                            <label className="text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-4">
                                Tautan Google Maps
                                <input
                                    type="url"
                                    value={nearbyPlaceForm.data.maps_url}
                                    onChange={(event) => nearbyPlaceForm.setData('maps_url', event.target.value)}
                                    placeholder="https://www.google.com/maps/search/..."
                                    className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                />
                                {nearbyPlaceForm.errors.maps_url && <span className="mt-1 block text-xs text-red-600">{nearbyPlaceForm.errors.maps_url}</span>}
                            </label>
                            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
                                <button type="submit" disabled={nearbyPlaceForm.processing} className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                                    {editingNearbyPlaceId ? 'Simpan fasilitas' : 'Tambah fasilitas'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNearbyPlaceFormOpen(false);
                                        setEditingNearbyPlaceId(null);
                                        nearbyPlaceForm.reset();
                                        nearbyPlaceForm.clearErrors();
                                    }}
                                    className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800"
                                >
                                    Batal
                                </button>
                            </div>
                        </form>
                    )}

                    {property.nearby_places?.length > 0 ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {property.nearby_places.map((place) => (
                                <article key={place.id} className="border border-slate-200 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-[11px] font-bold uppercase tracking-wide text-[#94712f]">{place.category}</p>
                                            <h3 className="mt-1 font-semibold text-[#0F2537]">{place.name}</h3>
                                            {place.distance && <p className="mt-1 text-xs text-slate-500">{place.distance}</p>}
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => editNearbyPlace(place)} aria-label={`Edit ${place.name}`} className="border border-slate-300 p-2 text-slate-600 hover:bg-slate-50">
                                                <PencilLine size={14} />
                                            </button>
                                            <button type="button" onClick={() => deleteNearbyPlace(place)} aria-label={`Hapus ${place.name}`} className="border border-red-200 p-2 text-red-700 hover:bg-red-50">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                    {place.maps_url && (
                                        <a href={place.maps_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-xs font-medium text-[#94712f] hover:underline">
                                            Lihat di Google Maps
                                        </a>
                                    )}
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">Belum ada fasilitas terdekat.</p>
                    )}
                </section>
            </main>
        </div>
    );
}
