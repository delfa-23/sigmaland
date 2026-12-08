import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, MapPin, PencilLine, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { lotPositionForSiteplan } from '../../../lib/siteplan';

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    return image.startsWith('http') ? image : `/storage/${image.replace(/^\/+/, '')}`;
};

const emptyLotForm = () => ({
    lot_number: '',
    status: 'Tersedia',
    price: '',
    land_area: '',
    building_area: '',
    bedrooms: 0,
    bathrooms: 0,
    x_coordinate: '',
    y_coordinate: '',
    rectangle_width: '',
    rectangle_height: '',
    siteplan_image_key: '',
});

const statusClass = {
    Tersedia: 'bg-emerald-100 text-emerald-800',
    Terpesan: 'bg-amber-100 text-amber-800',
    Terjual: 'bg-slate-200 text-slate-700',
};

const markerClass = {
    Tersedia: 'bg-emerald-600',
    Terpesan: 'bg-amber-500',
    Terjual: 'bg-slate-600',
};

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
}).format(Number(price) || 0);

const formatPriceInput = (amount) => {
    const digits = String(amount ?? '').replace(/\D/g, '');

    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const median = (values) => {
    const sortedValues = [...values].sort((first, second) => first - second);
    const middle = Math.floor(sortedValues.length / 2);

    return sortedValues.length % 2 === 0
        ? (sortedValues[middle - 1] + sortedValues[middle]) / 2
        : sortedValues[middle];
};

const findLineCoordinates = (scores, start, end, minimumScore, maxGap = 2) => {
    const lines = [];
    let lineStart = null;
    let lineEnd = null;
    let total = 0;
    let count = 0;

    for (let coordinate = start; coordinate <= end; coordinate += 1) {
        if (scores[coordinate] >= minimumScore) {
            if (lineStart === null) {
                lineStart = coordinate;
            } else if (coordinate - lineEnd > maxGap + 1) {
                lines.push(total / count);
                lineStart = coordinate;
                total = 0;
                count = 0;
            }

            lineEnd = coordinate;
            total += coordinate;
            count += 1;
        } else if (lineStart !== null && coordinate - lineEnd > maxGap) {
            lines.push(total / count);
            lineStart = null;
            lineEnd = null;
            total = 0;
            count = 0;
        }
    }

    if (lineStart !== null) {
        lines.push(total / count);
    }

    return lines;
};

export default function Inventory({ property }) {
    const siteplanImages = [...new Set([
        property.siteplan_image,
        ...(property.siteplan_images || []),
    ].filter(Boolean))];
    const [editingBlockId, setEditingBlockId] = useState(null);
    const [blockFormOpen, setBlockFormOpen] = useState(false);
    const [activeBlockId, setActiveBlockId] = useState(null);
    const [editingLotId, setEditingLotId] = useState(null);
    const [lotFormOpen, setLotFormOpen] = useState(false);
    const [manualDrawingEnabled, setManualDrawingEnabled] = useState(false);
    const [drawingRectangle, setDrawingRectangle] = useState(null);
    const [detectedLots, setDetectedLots] = useState([]);
    const [siteplanDetectionError, setSiteplanDetectionError] = useState('');
    const [siteplanInputVersion, setSiteplanInputVersion] = useState(0);
    const [selectedSiteplanImage, setSelectedSiteplanImage] = useState(siteplanImages[0] ?? null);
    const [editingNearbyPlaceId, setEditingNearbyPlaceId] = useState(null);
    const [nearbyPlaceFormOpen, setNearbyPlaceFormOpen] = useState(false);
    const displayedSiteplanImage = siteplanImages.includes(selectedSiteplanImage)
        ? selectedSiteplanImage
        : siteplanImages[0];
    const { flash } = usePage().props;
    const siteplanForm = useForm({ siteplan_images: [], remove_siteplan_images: [] });
    const blockForm = useForm({ name: '' });
    const lotForm = useForm(emptyLotForm());
    const nearbyPlaceForm = useForm({
        name: '',
        category: '',
        distance: '',
        maps_url: '',
        sort_order: 0,
    });
    const siteplanMarkers = property.residential_blocks.flatMap((block) => block.residential_lots.flatMap((lot) => {
        if (lotFormOpen && lot.id === editingLotId) {
            return [];
        }

        const position = lotPositionForSiteplan(lot, displayedSiteplanImage, siteplanImages[0]);

        return position && position.x_coordinate !== null && position.y_coordinate !== null
            ? [{ lot, position }]
            : [];
    }));

    const selectSiteplanImage = (image) => {
        if (image === displayedSiteplanImage) {
            return;
        }

        const editingLot = property.residential_blocks
            .flatMap((block) => block.residential_lots)
            .find((lot) => lot.id === editingLotId);
        const position = lotFormOpen && editingLot
            ? lotPositionForSiteplan(editingLot, image, siteplanImages[0])
            : null;

        setSelectedSiteplanImage(image);
        setDrawingRectangle(null);
        setDetectedLots([]);
        setSiteplanDetectionError('');

        if (lotFormOpen) {
            lotForm.setData((data) => ({
                ...data,
                siteplan_image_key: image,
                x_coordinate: position?.x_coordinate ?? '',
                y_coordinate: position?.y_coordinate ?? '',
                rectangle_width: position?.rectangle_width ?? (position ? '1.80' : ''),
                rectangle_height: position?.rectangle_height ?? (position ? '1.80' : ''),
            }));
        }
    };

    const submitSiteplan = (event) => {
        event.preventDefault();

        if (
            siteplanForm.data.siteplan_images.length === 0
            && siteplanForm.data.remove_siteplan_images.length === 0
        ) {
            siteplanForm.setError('siteplan_images', 'Pilih file siteplan atau tandai gambar yang ingin dihapus.');

            return;
        }

        siteplanForm.post(route('admin.properties.siteplan.update', property.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                siteplanForm.reset();
                setSiteplanInputVersion((version) => version + 1);
            },
        });
    };

    const startCreatingBlock = () => {
        setEditingBlockId(null);
        setBlockFormOpen(true);
        blockForm.reset();
        blockForm.clearErrors();
    };

    const editBlock = (block) => {
        setEditingBlockId(block.id);
        setBlockFormOpen(true);
        blockForm.setData('name', block.name);
        blockForm.clearErrors();
    };

    const submitBlock = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                blockForm.reset();
                setEditingBlockId(null);
                setBlockFormOpen(false);
            },
        };

        if (editingBlockId) {
            blockForm.put(route('admin.properties.blocks.update', {
                property: property.id,
                residentialBlock: editingBlockId,
            }), options);
        } else {
            blockForm.post(route('admin.properties.blocks.store', property.id), options);
        }
    };

    const deleteBlock = (block) => {
        if (window.confirm(`Hapus ${block.name} beserta semua lot di dalamnya?`)) {
            router.delete(route('admin.properties.blocks.destroy', {
                property: property.id,
                residentialBlock: block.id,
            }), { preserveScroll: true });
        }
    };

    const startCreatingLot = (blockId) => {
        setActiveBlockId(blockId);
        setEditingLotId(null);
        setLotFormOpen(true);
        setManualDrawingEnabled(false);
        setDrawingRectangle(null);
        lotForm.setData({
            ...emptyLotForm(),
            siteplan_image_key: displayedSiteplanImage ?? '',
        });
        lotForm.clearErrors();
        window.requestAnimationFrame(() => {
            document.getElementById('lot-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    };

    const editLot = (block, lot, scrollToEditor = true) => {
        setActiveBlockId(block.id);
        setEditingLotId(lot.id);
        setLotFormOpen(true);
        setManualDrawingEnabled(false);
        setDrawingRectangle(null);
        const position = lotPositionForSiteplan(lot, displayedSiteplanImage, siteplanImages[0]);
        lotForm.setData({
            lot_number: lot.lot_number,
            status: lot.status,
            price: lot.price,
            land_area: lot.land_area,
            building_area: lot.building_area,
            bedrooms: lot.bedrooms,
            bathrooms: lot.bathrooms,
            x_coordinate: position?.x_coordinate ?? '',
            y_coordinate: position?.y_coordinate ?? '',
            rectangle_width: position?.rectangle_width ?? (position ? '1.80' : ''),
            rectangle_height: position?.rectangle_height ?? (position ? '1.80' : ''),
            siteplan_image_key: displayedSiteplanImage ?? '',
        });
        lotForm.clearErrors();
        if (scrollToEditor) {
            window.requestAnimationFrame(() => {
                document.getElementById('lot-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    };

    const submitLot = (event) => {
        event.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setLotFormOpen(false);
                setEditingLotId(null);
                lotForm.reset();
            },
        };

        if (editingLotId) {
            lotForm.put(route('admin.properties.blocks.lots.update', {
                property: property.id,
                residentialBlock: activeBlockId,
                residentialLot: editingLotId,
            }), options);
        } else {
            lotForm.post(route('admin.properties.blocks.lots.store', {
                property: property.id,
                residentialBlock: activeBlockId,
            }), options);
        }
    };

    const deleteLot = (block, lot) => {
        if (window.confirm(`Hapus lot ${lot.lot_number}?`)) {
            router.delete(route('admin.properties.blocks.lots.destroy', {
                property: property.id,
                residentialBlock: block.id,
                residentialLot: lot.id,
            }), { preserveScroll: true });
        }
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

    const detectSiteplanLots = (image) => {
        const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.round(image.naturalWidth * scale);
        const height = Math.round(image.naturalHeight * scale);

        if (!width || !height) {
            setDetectedLots([]);
            setSiteplanDetectionError('Gambar siteplan belum selesai dimuat.');
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true });

        if (!context) {
            setDetectedLots([]);
            setSiteplanDetectionError('Browser tidak mendukung pemindaian siteplan.');
            return;
        }

        try {
            context.drawImage(image, 0, 0, width, height);
            const pixels = context.getImageData(0, 0, width, height).data;
            const leftEdge = Math.floor(width * 0.08);
            const rightEdge = Math.ceil(width * 0.92);
            const topEdge = Math.floor(height * 0.1);
            const bottomEdge = Math.ceil(height * 0.92);
            const rowScores = new Uint32Array(height);
            const darkPixels = new Uint8Array(width * height);
            let maximumRowScore = 0;

            for (let y = topEdge; y < bottomEdge; y += 1) {
                let score = 0;

                for (let x = leftEdge; x < rightEdge; x += 1) {
                    const pixelIndex = (y * width + x) * 4;
                    const darkness = (pixels[pixelIndex] + pixels[pixelIndex + 1] + pixels[pixelIndex + 2]) / 3 < 190;
                    if (darkness) {
                        darkPixels[y * width + x] = 1;
                        score += 1;
                    }
                }

                rowScores[y] = score;
                maximumRowScore = Math.max(maximumRowScore, score);
            }

            const horizontalLines = findLineCoordinates(
                rowScores,
                topEdge,
                bottomEdge - 1,
                maximumRowScore * 0.58,
            );
            const rowHeights = horizontalLines
                .slice(1)
                .map((line, index) => line - horizontalLines[index])
                .filter((distance) => distance >= height * 0.02 && distance <= height * 0.1);

            if (rowHeights.length === 0) {
                setDetectedLots([]);
                setSiteplanDetectionError('Kotak kavling belum terdeteksi. Admin tetap bisa menggambar kotak secara manual.');
                return;
            }

            const typicalRowHeight = median(rowHeights);
            const lotRows = horizontalLines.slice(1).reduce((rows, bottom, index) => {
                const top = horizontalLines[index];
                const rowHeight = bottom - top;

                if (rowHeight >= typicalRowHeight * 0.65 && rowHeight <= typicalRowHeight * 1.4) {
                    rows.push({ top, bottom, height: rowHeight });
                }

                return rows;
            }, []);
            const rowLines = lotRows.map((row) => {
                const columnScores = new Uint32Array(width);

                for (let y = Math.ceil(row.top + 1); y < row.bottom - 1; y += 1) {
                    for (let x = leftEdge; x < rightEdge; x += 1) {
                        if (darkPixels[y * width + x]) {
                            columnScores[x] += 1;
                        }
                    }
                }

                return {
                    ...row,
                    columns: findLineCoordinates(
                        columnScores,
                        leftEdge,
                        rightEdge - 1,
                        row.height * 0.55,
                    ),
                };
            });
            const columnWidths = rowLines.flatMap((row) => row.columns
                .slice(1)
                .map((line, index) => line - row.columns[index])
                .filter((distance) => distance >= width * 0.01 && distance <= width * 0.08));

            if (columnWidths.length === 0) {
                setDetectedLots([]);
                setSiteplanDetectionError('Garis kotak kavling belum cukup jelas untuk dipindai. Admin tetap bisa menggambar kotak secara manual.');
                return;
            }

            const typicalColumnWidth = median(columnWidths);
            const candidates = [];

            rowLines.forEach((row) => {
                for (let index = 1; index < row.columns.length; index += 1) {
                    const left = row.columns[index - 1];
                    const right = row.columns[index];
                    const cellWidth = right - left;

                    if (cellWidth < typicalColumnWidth * 0.65 || cellWidth > typicalColumnWidth * 1.4) {
                        continue;
                    }

                    let contentPixels = 0;
                    let contentArea = 0;
                    for (let y = Math.ceil(row.top + 2); y < row.bottom - 2; y += 1) {
                        for (let x = Math.ceil(left + 2); x < right - 2; x += 1) {
                            contentArea += 1;
                            if (darkPixels[y * width + x]) {
                                contentPixels += 1;
                            }
                        }
                    }

                    if (contentArea === 0 || contentPixels / contentArea < 0.003) {
                        continue;
                    }

                    candidates.push({
                        left: Number(((left / width) * 100).toFixed(2)),
                        top: Number(((row.top / height) * 100).toFixed(2)),
                        width: Number(((cellWidth / width) * 100).toFixed(2)),
                        height: Number(((row.height / height) * 100).toFixed(2)),
                    });
                }
            });

            setDetectedLots(candidates);
            setSiteplanDetectionError(
                candidates.length > 0
                    ? ''
                    : 'Kotak kavling belum terdeteksi. Admin tetap bisa menggambar kotak secara manual.',
            );
        } catch (error) {
            if (error instanceof DOMException && error.name === 'SecurityError') {
                setDetectedLots([]);
                setSiteplanDetectionError('Siteplan dari URL eksternal tidak dapat dipindai oleh browser. Unggah file gambar agar deteksi otomatis tersedia.');
                return;
            }

            throw error;
        }
    };

    const mapCoordinates = (event) => {
        const bounds = event.currentTarget.getBoundingClientRect();

        return {
            x: Math.min(100, Math.max(0, ((event.clientX - bounds.left) / bounds.width) * 100)),
            y: Math.min(100, Math.max(0, ((event.clientY - bounds.top) / bounds.height) * 100)),
        };
    };

    const startDrawingRectangle = (event) => {
        if (!lotFormOpen || !manualDrawingEnabled || event.target.closest('[data-lot-marker], [data-siteplan-candidate]')) {
            return;
        }

        const point = mapCoordinates(event);
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrawingRectangle({
            startX: point.x,
            startY: point.y,
            left: point.x,
            top: point.y,
            width: 0,
            height: 0,
        });
    };

    const updateDrawingRectangle = (event) => {
        if (!manualDrawingEnabled || !drawingRectangle || event.buttons !== 1) {
            return;
        }

        const point = mapCoordinates(event);
        setDrawingRectangle({
            ...drawingRectangle,
            left: Math.min(drawingRectangle.startX, point.x),
            top: Math.min(drawingRectangle.startY, point.y),
            width: Math.abs(point.x - drawingRectangle.startX),
            height: Math.abs(point.y - drawingRectangle.startY),
        });
    };

    const finishDrawingRectangle = (event) => {
        if (!drawingRectangle) {
            return;
        }

        const point = mapCoordinates(event);
        const left = Math.min(drawingRectangle.startX, point.x);
        const top = Math.min(drawingRectangle.startY, point.y);
        const width = Math.abs(point.x - drawingRectangle.startX);
        const height = Math.abs(point.y - drawingRectangle.startY);

        if (width >= 0.2 && height >= 0.2) {
            lotForm.setData((data) => ({
                ...data,
                x_coordinate: (left + width / 2).toFixed(2),
                y_coordinate: (top + height / 2).toFixed(2),
                rectangle_width: width.toFixed(2),
                rectangle_height: height.toFixed(2),
            }));
        }

        setDrawingRectangle(null);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    const cancelDrawingRectangle = (event) => {
        setDrawingRectangle(null);

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    const handleLotPriceChange = (event) => {
        lotForm.setData('price', event.target.value.replace(/\D/g, ''));
    };

    const activeBlock = property.residential_blocks.find((block) => block.id === activeBlockId);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <Head title={`Blok & Lot - ${property.title}`} />
            <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link href={route('admin.dashboard')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-[#0F2537]">
                            <ArrowLeft size={16} />
                            Kembali ke dashboard
                        </Link>
                        <h1 className="mt-4 font-serif text-3xl font-semibold text-[#0F2537]">{property.title}</h1>
                        <p className="mt-1 text-sm text-slate-500">Kelola siteplan, blok, dan inventaris lot perumahan.</p>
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

                <section className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
                    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F2537]">Siteplan dan posisi lot</h2>
                            <p className="mt-1 text-sm text-slate-500">
                                {lotFormOpen
                                    ? manualDrawingEnabled
                                        ? 'Mode manual aktif: tarik dari sudut awal ke sudut akhir kavling.'
                                        : 'Pilih kotak hasil deteksi atau aktifkan mode tarik manual.'
                                    : 'Pilih atau tambahkan lot untuk menggambar posisi kavling di siteplan.'}
                            </p>
                        </div>
                        {lotFormOpen && (
                            <button
                                type="button"
                                aria-pressed={manualDrawingEnabled}
                                onClick={() => {
                                    setManualDrawingEnabled((enabled) => !enabled);
                                    setDrawingRectangle(null);
                                }}
                                className={`border px-3 py-2 text-sm font-medium transition ${manualDrawingEnabled ? 'border-[#0F2537] bg-[#0F2537] text-white' : 'border-[#C5A059] text-[#0F2537] hover:bg-amber-50'}`}
                            >
                                {manualDrawingEnabled ? 'Pilih kotak otomatis' : 'Tarik manual'}
                            </button>
                        )}
                        {displayedSiteplanImage ? (
                            <div
                                className={`relative inline-block max-w-full select-none border border-slate-200 ${lotFormOpen && manualDrawingEnabled ? 'cursor-crosshair' : ''}`}
                                style={{
                                    touchAction: lotFormOpen && manualDrawingEnabled ? 'none' : 'auto',
                                    userSelect: 'none',
                                    WebkitUserSelect: 'none',
                                }}
                                onPointerDown={startDrawingRectangle}
                                onPointerMove={updateDrawingRectangle}
                                onPointerUp={finishDrawingRectangle}
                                onPointerCancel={cancelDrawingRectangle}
                            >
                                <img
                                    src={imageUrl(displayedSiteplanImage)}
                                    alt={`Siteplan ${property.title}`}
                                    draggable={false}
                                    onDragStart={(event) => event.preventDefault()}
                                    onLoad={(event) => detectSiteplanLots(event.currentTarget)}
                                    className="pointer-events-none block max-h-[560px] max-w-full select-none object-contain"
                                />
                                {siteplanMarkers.map(({ lot, position }) => (
                                    <button
                                        key={lot.id}
                                        type="button"
                                        aria-label={`Lot ${lot.lot_number}, ${lot.status}`}
                                        title={`Lot ${lot.lot_number} · ${lot.status}`}
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            editLot(block, lot);
                                        }}
                                        onPointerDown={(event) => event.stopPropagation()}
                                        data-lot-marker
                                        style={{
                                            left: `${Number(position.x_coordinate) - (Number(position.rectangle_width) || 1.8) / 2}%`,
                                            top: `${Number(position.y_coordinate) - (Number(position.rectangle_height) || 1.8) / 2}%`,
                                            width: `${Number(position.rectangle_width) || 1.8}%`,
                                            height: `${Number(position.rectangle_height) || 1.8}%`,
                                        }}
                                        className={`absolute grid place-items-center border border-white text-[7px] font-bold leading-none text-white shadow-md transition-colors hover:brightness-110 ${markerClass[lot.status] ?? 'bg-slate-600'}`}
                                    >
                                        {lot.lot_number}
                                    </button>
                                ))}
                                {lotFormOpen && !manualDrawingEnabled && detectedLots.map((box, index) => {
                                    const occupied = property.residential_blocks
                                        .flatMap((block) => block.residential_lots)
                                        .some((lot) => {
                                            const position = lotPositionForSiteplan(lot, displayedSiteplanImage, siteplanImages[0]);

                                            if (lot.id === editingLotId || !position) {
                                                return false;
                                            }

                                            return Number(position.x_coordinate) >= box.left
                                                && Number(position.x_coordinate) <= box.left + box.width
                                                && Number(position.y_coordinate) >= box.top
                                                && Number(position.y_coordinate) <= box.top + box.height;
                                        });
                                    const selected = lotForm.data.x_coordinate !== ''
                                        && Math.abs(Number(lotForm.data.x_coordinate) - box.left - box.width / 2) < 0.2
                                        && Math.abs(Number(lotForm.data.y_coordinate) - box.top - box.height / 2) < 0.2;

                                    return (
                                        <button
                                            key={`${box.left}-${box.top}-${index}`}
                                            type="button"
                                            disabled={occupied}
                                            aria-label={`Pilih kotak kavling ${index + 1}${occupied ? ', sudah terisi' : ''}`}
                                            title={occupied ? 'Kotak ini sudah terhubung ke lot' : `Pilih kotak kavling ${index + 1}`}
                                            onPointerDown={(event) => event.stopPropagation()}
                                            data-siteplan-candidate
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                lotForm.setData((data) => ({
                                                    ...data,
                                                    x_coordinate: (box.left + box.width / 2).toFixed(2),
                                                    y_coordinate: (box.top + box.height / 2).toFixed(2),
                                                    rectangle_width: box.width.toFixed(2),
                                                    rectangle_height: box.height.toFixed(2),
                                                }));
                                            }}
                                            style={{
                                                left: `${box.left}%`,
                                                top: `${box.top}%`,
                                                width: `${box.width}%`,
                                                height: `${box.height}%`,
                                            }}
                                            className={`absolute grid place-items-center border text-[7px] font-bold leading-none transition-colors ${occupied ? 'cursor-not-allowed border-slate-400 bg-slate-400/30 text-slate-500' : selected ? 'z-10 border-[#0F2537] bg-[#C5A059]/60 text-[#0F2537] ring-2 ring-[#0F2537]' : 'border-emerald-600/70 bg-emerald-400/10 text-emerald-800 hover:z-10 hover:border-emerald-700 hover:bg-emerald-400/40'}`}
                                        >
                                            {index + 1}
                                        </button>
                                    );
                                })}
                                {drawingRectangle && (
                                    <span
                                        aria-label="Kotak lot yang sedang digambar"
                                        style={{
                                            left: `${drawingRectangle.left}%`,
                                            top: `${drawingRectangle.top}%`,
                                            width: `${drawingRectangle.width}%`,
                                            height: `${drawingRectangle.height}%`,
                                        }}
                                        className="pointer-events-none absolute border-2 border-[#0F2537] bg-[#C5A059]/30"
                                    />
                                )}
                                {lotFormOpen && !drawingRectangle && lotForm.data.x_coordinate !== '' && (
                                    <span
                                        aria-label="Kotak lot yang sedang dipilih"
                                        style={{
                                            left: `${Number(lotForm.data.x_coordinate) - (Number(lotForm.data.rectangle_width) || 1.8) / 2}%`,
                                            top: `${Number(lotForm.data.y_coordinate) - (Number(lotForm.data.rectangle_height) || 1.8) / 2}%`,
                                            width: `${Number(lotForm.data.rectangle_width) || 1.8}%`,
                                            height: `${Number(lotForm.data.rectangle_height) || 1.8}%`,
                                        }}
                                        className="pointer-events-none absolute border-2 border-[#0F2537] bg-[#C5A059]/30"
                                    />
                                )}
                            </div>
                        ) : (
                            <div className="border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
                                Unggah siteplan untuk mulai menetapkan lokasi penanda lot.
                            </div>
                        )}
                        {lotFormOpen && (
                            <div className="space-y-1">
                                <p className="flex items-center gap-2 text-xs text-[#94712f]">
                                    <MapPin size={14} />
                                    {lotForm.data.x_coordinate === ''
                                        ? manualDrawingEnabled
                                            ? 'Tarik pada siteplan dari satu sudut kavling ke sudut seberangnya.'
                                            : detectedLots.length > 0
                                                ? `Terdeteksi ${detectedLots.length} kotak. Pilih salah satu atau tekan "Tarik manual".`
                                                : 'Belum ada kotak terdeteksi. Tekan "Tarik manual" untuk menggambar sendiri.'
                                        : `Tengah kotak: ${lotForm.data.x_coordinate}%, ${lotForm.data.y_coordinate}% · Ukuran: ${lotForm.data.rectangle_width}% × ${lotForm.data.rectangle_height}%`}
                                </p>
                                {siteplanDetectionError && (
                                    <p role="status" className="text-xs text-amber-700">{siteplanDetectionError}</p>
                                )}
                            </div>
                        )}
                    </div>

                    <form onSubmit={submitSiteplan} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F2537]">Gambar siteplan</h2>
                            <p className="mt-1 text-sm text-slate-500">Klik gambar untuk menampilkannya di denah. Pilih satu atau beberapa gambar JPG, PNG, atau WebP untuk menambah siteplan.</p>
                        </div>
                        {siteplanImages.length > 0 && (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {siteplanImages.map((image, index) => {
                                    const isMarkedForRemoval = siteplanForm.data.remove_siteplan_images.includes(image);

                                    return (
                                        <div
                                            key={image}
                                            className={`border transition ${isMarkedForRemoval ? 'border-red-300 bg-red-50' : displayedSiteplanImage === image ? 'border-[#0F2537] ring-2 ring-[#C5A059]' : 'border-slate-200'}`}
                                        >
                                            <button
                                                type="button"
                                                aria-label={`Tampilkan siteplan ${index + 1}`}
                                                aria-pressed={displayedSiteplanImage === image}
                                                onClick={() => selectSiteplanImage(image)}
                                                className="block w-full p-2 text-left"
                                            >
                                                <img src={imageUrl(image)} alt={`Siteplan ${index + 1}`} className="max-h-44 w-full object-contain" />
                                                <span className="mt-2 block text-xs font-medium text-slate-600">Siteplan {index + 1}</span>
                                            </button>
                                            <label className="flex items-center gap-2 border-t border-slate-200 px-2 py-2 text-xs text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={isMarkedForRemoval}
                                                    onChange={(event) => {
                                                        const removeSiteplanImages = event.target.checked
                                                            ? [...siteplanForm.data.remove_siteplan_images, image]
                                                            : siteplanForm.data.remove_siteplan_images.filter((path) => path !== image);

                                                        siteplanForm.setData('remove_siteplan_images', removeSiteplanImages);
                                                        siteplanForm.clearErrors();
                                                    }}
                                                />
                                                Hapus siteplan ini
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        <input
                            key={siteplanInputVersion}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={(event) => {
                                siteplanForm.setData('siteplan_images', Array.from(event.target.files || []));
                                siteplanForm.clearErrors();
                            }}
                            className="block w-full text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium"
                        />
                        {siteplanForm.errors.siteplan_images && <p className="text-xs text-red-600">{siteplanForm.errors.siteplan_images}</p>}
                        {siteplanForm.errors['siteplan_images.0'] && <p className="text-xs text-red-600">{siteplanForm.errors['siteplan_images.0']}</p>}
                        {siteplanForm.errors.remove_siteplan_images && <p className="text-xs text-red-600">{siteplanForm.errors.remove_siteplan_images}</p>}
                        {siteplanForm.errors['remove_siteplan_images.0'] && <p className="text-xs text-red-600">{siteplanForm.errors['remove_siteplan_images.0']}</p>}
                        <button
                            type="submit"
                            disabled={siteplanForm.processing}
                            className="w-full bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#19364d] disabled:opacity-50"
                        >
                            Simpan siteplan
                        </button>
                    </form>
                </section>

                {lotFormOpen && (
                    <section id="lot-editor" className="scroll-mt-6 space-y-5 rounded-lg border-2 border-[#C5A059] bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-[#0F2537]">{editingLotId ? 'Edit lot' : `Lot baru - ${activeBlock?.name ?? ''}`}</h2>
                                <p className="mt-1 text-sm text-slate-500">Isi detail lot, lalu gambar batas kavling dengan menarik dari satu sudut ke sudut seberangnya di siteplan.</p>
                            </div>
                            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${lotForm.data.x_coordinate !== '' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                <MapPin size={13} />
                                {lotForm.data.x_coordinate !== '' ? 'Posisi sudah ditandai' : 'Belum ditandai'}
                            </span>
                        </div>

                        <form onSubmit={submitLot} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                ['lot_number', 'Nomor lot', 'text'],
                                ['land_area', 'Luas tanah (m²)', 'number'],
                                ['building_area', 'Luas bangunan (m²)', 'number'],
                                ['bedrooms', 'Kamar tidur', 'number'],
                                ['bathrooms', 'Kamar mandi', 'number'],
                            ].map(([name, label, type]) => (
                                <label key={name} className="text-sm font-medium text-slate-700">
                                    {label}
                                    <input
                                        type={type}
                                        min={0}
                                        step="1"
                                        value={lotForm.data[name]}
                                        onChange={(event) => lotForm.setData(name, event.target.value)}
                                        required
                                        className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                    />
                                    {lotForm.errors[name] && <span className="mt-1 block text-xs text-red-600">{lotForm.errors[name]}</span>}
                                </label>
                            ))}
                            <label className="text-sm font-medium text-slate-700">
                                Harga (Rupiah)
                                <div className="relative mt-1.5">
                                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-500">
                                        Rp
                                    </span>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatPriceInput(lotForm.data.price)}
                                        onChange={handleLotPriceChange}
                                        placeholder="250.000.000"
                                        required
                                        className="block w-full border border-slate-300 py-2 pl-10 pr-3 text-sm focus:border-[#C5A059] focus:outline-none"
                                    />
                                </div>
                                {lotForm.errors.price && <span className="mt-1 block text-xs text-red-600">{lotForm.errors.price}</span>}
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Status
                                <select
                                    value={lotForm.data.status}
                                    onChange={(event) => lotForm.setData('status', event.target.value)}
                                    className="mt-1.5 block w-full border border-slate-300 bg-white px-3 py-2 text-sm"
                                >
                                    {['Tersedia', 'Terpesan', 'Terjual'].map((status) => <option key={status}>{status}</option>)}
                                </select>
                            </label>

                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 lg:col-span-4">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold text-[#0F2537]">Posisi kavling pada siteplan</p>
                                        <p className="mt-0.5 text-xs text-slate-500">Tarik dari sudut ke sudut pada siteplan atau sesuaikan titik tengah secara manual.</p>
                                    </div>
                                    {lotForm.data.x_coordinate !== '' && (
                                        <button
                                            type="button"
                                            onClick={() => lotForm.setData((data) => ({
                                                ...data,
                                                x_coordinate: '',
                                                y_coordinate: '',
                                                rectangle_width: '',
                                                rectangle_height: '',
                                            }))}
                                            className="text-xs font-medium text-red-700 hover:underline"
                                        >
                                            Hapus posisi
                                        </button>
                                    )}
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {[
                                        ['x_coordinate', 'Posisi X (%)'],
                                        ['y_coordinate', 'Posisi Y (%)'],
                                    ].map(([name, label]) => (
                                        <label key={name} className="text-sm font-medium text-slate-700">
                                            {label}
                                            <input
                                                type="number"
                                                min={0}
                                                max={100}
                                                step="0.01"
                                                value={lotForm.data[name]}
                                                onChange={(event) => lotForm.setData(name, event.target.value)}
                                                className="mt-1.5 block w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                            />
                                            {lotForm.errors[name] && <span className="mt-1 block text-xs text-red-600">{lotForm.errors[name]}</span>}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
                                <button type="submit" disabled={lotForm.processing || !activeBlockId} className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                                    {editingLotId ? 'Simpan perubahan' : 'Tambah lot'}
                                </button>
                                <button type="button" onClick={() => setLotFormOpen(false)} className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800">
                                    Batal
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F2537]">Blok perumahan</h2>
                            <p className="mt-1 text-sm text-slate-500">Lot dikelompokkan di dalam blok masing-masing.</p>
                        </div>
                        <button
                            type="button"
                            onClick={startCreatingBlock}
                            className="inline-flex items-center gap-2 border border-[#C5A059] px-3 py-2 text-sm font-medium text-[#0F2537] hover:bg-amber-50"
                        >
                            <Plus size={16} />
                            Blok baru
                        </button>
                    </div>

                    {(blockFormOpen || editingBlockId) && (
                        <form onSubmit={submitBlock} className="flex flex-wrap items-end gap-3 border-y border-slate-100 py-4">
                            <label className="min-w-60 flex-1 text-sm font-medium text-slate-700">
                                {editingBlockId ? 'Nama blok' : 'Nama blok baru'}
                                <input
                                    value={blockForm.data.name}
                                    onChange={(event) => blockForm.setData('name', event.target.value)}
                                    maxLength={80}
                                    required
                                    className="mt-1.5 block w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#C5A059] focus:outline-none"
                                    placeholder="Contoh: Blok A"
                                />
                                {blockForm.errors.name && <span className="mt-1 block text-xs text-red-600">{blockForm.errors.name}</span>}
                            </label>
                            <button type="submit" disabled={blockForm.processing} className="bg-[#0F2537] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                                {editingBlockId ? 'Simpan blok' : 'Tambah blok'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setBlockFormOpen(false);
                                    setEditingBlockId(null);
                                    blockForm.reset();
                                    blockForm.clearErrors();
                                }}
                                className="px-3 py-2 text-sm text-slate-500 hover:text-slate-800"
                            >
                                Batal
                            </button>
                        </form>
                    )}

                    <div className="space-y-5">
                        {property.residential_blocks.map((block) => (
                            <article key={block.id} className="border border-slate-200">
                                <header className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                                    <div>
                                        <h3 className="font-semibold text-[#0F2537]">{block.name}</h3>
                                        <p className="text-xs text-slate-500">{block.residential_lots.length} lot</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => startCreatingLot(block.id)} className="inline-flex items-center gap-1 border border-slate-300 px-3 py-2 text-xs hover:bg-white">
                                            <Plus size={13} />
                                            Tambah lot
                                        </button>
                                        <button type="button" onClick={() => editBlock(block)} aria-label={`Edit ${block.name}`} className="border border-slate-300 p-2 text-slate-600 hover:bg-white">
                                            <PencilLine size={14} />
                                        </button>
                                        <button type="button" onClick={() => deleteBlock(block)} aria-label={`Hapus ${block.name}`} className="border border-red-200 p-2 text-red-700 hover:bg-red-50">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </header>

                                {block.residential_lots.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-[700px] text-left text-sm">
                                            <thead className="border-b border-slate-100 text-xs text-slate-500">
                                                <tr>
                                                    <th className="px-4 py-3 font-medium">Nomor lot</th>
                                                    <th className="px-4 py-3 font-medium">Status</th>
                                                    <th className="px-4 py-3 font-medium">Harga</th>
                                                    <th className="px-4 py-3 font-medium">LT / LB</th>
                                                    <th className="px-4 py-3 font-medium">Kamar</th>
                                                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {block.residential_lots.map((lot) => (
                                                    <tr key={lot.id}>
                                                        <td className="px-4 py-3 font-semibold text-[#0F2537]">{lot.lot_number}</td>
                                                        <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs ${statusClass[lot.status]}`}>{lot.status}</span></td>
                                                        <td className="whitespace-nowrap px-4 py-3">{formatPrice(lot.price)}</td>
                                                        <td className="px-4 py-3">{lot.land_area} / {lot.building_area} m²</td>
                                                        <td className="px-4 py-3">{lot.bedrooms} KT · {lot.bathrooms} KM</td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex justify-end gap-2">
                                                                <button type="button" onClick={() => editLot(block, lot)} aria-label={`Edit lot ${lot.lot_number}`} className="border border-slate-300 p-2 text-slate-600 hover:bg-slate-50">
                                                                    <PencilLine size={14} />
                                                                </button>
                                                                <button type="button" onClick={() => deleteLot(block, lot)} aria-label={`Hapus lot ${lot.lot_number}`} className="border border-red-200 p-2 text-red-700 hover:bg-red-50">
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="px-4 py-5 text-sm text-slate-500">Belum ada lot pada blok ini.</p>
                                )}
                            </article>
                        ))}
                        {property.residential_blocks.length === 0 && (
                            <p className="border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">Belum ada blok. Tambahkan blok untuk mulai mengelola lot.</p>
                        )}
                    </div>
                </section>

                <section className="space-y-5 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-[#0F2537]">Fasilitas umum terdekat</h2>
                            <p className="mt-1 text-sm text-slate-500">Kelola sekolah, kesehatan, pusat belanja, transportasi, dan fasilitas lain yang ditampilkan publik.</p>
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
