import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Building2,
    CalendarDays,
    Check,
    ChevronRight,
    CircleDollarSign,
    Clock3,
    ExternalLink,
    Home,
    LayoutDashboard,
    LogOut,
    MapPin,
    MessageCircle,
    PencilLine,
    Plus,
    ShieldCheck,
    Trash2,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/Components/ui/Badge';
import { Button } from '@/Components/ui/Button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/Components/ui/Card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/Components/ui/Dialog';
import { Input } from '@/Components/ui/Input';
import { Label } from '@/Components/ui/Label';
import { Select } from '@/Components/ui/Select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/Components/ui/Table';
import { Textarea } from '@/Components/ui/Textarea';

const emptyPropertyForm = () => ({
    title: '',
    location: '',
    address: '',
    type: 'Subsidi',
    price: '',
    status: 'Tersedia',
    land_area: '',
    building_area: '',
    bedrooms: 2,
    bathrooms: 1,
    certificate: 'SHM',
    year_built: '2026',
    description: '',
    facilities: '',
    main_image: null,
    main_image_url: '',
    gallery_images: [],
    gallery_images_keep: [],
    gallery_image_urls: [],
    siteplan_image: null,
    siteplan_image_url: '',
    maps_embed_url: '',
});

const formatRupiah = (amount) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

const formatPriceInput = (amount) => {
    const digits = String(amount ?? '').replace(/\D/g, '');

    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const imageUrl = (image) => {
    if (!image) {
        return null;
    }

    return image.startsWith('http') ? image : `/storage/${image.replace(/^\/+/, '')}`;
};

const statusVariant = {
    Tersedia: 'success',
    Terpesan: 'warning',
    Terjual: 'muted',
};

const propertyTypeLabel = {
    Subsidi: 'Rumah Subsidi',
    Hunian: 'Hunian',
    Komersial: 'Komersial',
    Kavling: 'Kavling',
};

const getWhatsAppUrl = (phone, name) => {
    let number = String(phone || '').replace(/\D/g, '');

    if (number.startsWith('0')) {
        number = `62${number.slice(1)}`;
    } else if (number.startsWith('8')) {
        number = `62${number}`;
    }

    return `https://wa.me/${number}?text=${encodeURIComponent(`Halo ${name}, saya dari tim PT SIGMALAND ingin menindaklanjuti jadwal survei Anda.`)}`;
};

export default function Dashboard({ properties, inquiries, statistics }) {
    const [activeSection, setActiveSection] = useState('properties');
    const [propertyDialogOpen, setPropertyDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [editingProperty, setEditingProperty] = useState(null);
    const [propertyToDelete, setPropertyToDelete] = useState(null);
    const [fileInputVersion, setFileInputVersion] = useState(0);
    const { auth, flash } = usePage().props;
    const form = useForm(emptyPropertyForm());

    const startCreate = () => {
        setEditingProperty(null);
        form.setData(emptyPropertyForm());
        form.clearErrors();
        setFileInputVersion((version) => version + 1);
        setPropertyDialogOpen(true);
    };

    const startEditing = (property) => {
        setEditingProperty(property);
        form.setData({
            title: property.title,
            location: property.location,
            address: property.address,
            type: property.type,
            price: property.price,
            status: property.status,
            land_area: property.land_area,
            building_area: property.building_area,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            certificate: property.certificate,
            year_built: property.year_built,
            description: property.description,
            facilities: (property.facilities || []).join(', '),
            main_image: null,
            main_image_url: property.main_image?.startsWith('http') ? property.main_image : '',
            gallery_images: [],
            gallery_images_keep: property.gallery_images || [],
            gallery_image_urls: [],
            siteplan_image: null,
            siteplan_image_url: property.siteplan_image?.startsWith('http') ? property.siteplan_image : '',
            maps_embed_url: property.maps_embed_url || '',
            _method: 'put',
        });
        form.clearErrors();
        setFileInputVersion((version) => version + 1);
        setPropertyDialogOpen(true);
    };

    const submitProperty = (event) => {
        event.preventDefault();
        form.post(
            editingProperty
                ? route('admin.properties.update', editingProperty.id)
                : route('admin.properties.store'),
            {
                forceFormData: true,
                onSuccess: () => {
                    setPropertyDialogOpen(false);
                    setEditingProperty(null);
                    form.reset();
                    setFileInputVersion((version) => version + 1);
                },
            },
        );
    };

    const deleteProperty = () => {
        if (!propertyToDelete) {
            return;
        }

        router.delete(route('admin.properties.destroy', propertyToDelete.id), {
            onSuccess: () => {
                setDeleteDialogOpen(false);
                setPropertyToDelete(null);
            },
        });
    };

    const markInquiryContacted = (inquiry) => {
        router.patch(route('admin.inquiries.update', inquiry.id), {}, {
            preserveScroll: true,
        });
    };

    const handlePriceChange = (event) => {
        const input = event.currentTarget;
        const cursorPosition = input.selectionStart ?? input.value.length;
        const digitsBeforeCursor = (input.value.slice(0, cursorPosition).match(/\d/g) || []).length;
        const price = input.value.replace(/\D/g, '');
        const formattedPrice = formatPriceInput(price);

        form.setData('price', price);
        requestAnimationFrame(() => {
            let nextCursorPosition = 0;
            let digitsAtCursor = 0;

            while (nextCursorPosition < formattedPrice.length && digitsAtCursor < digitsBeforeCursor) {
                if (/\d/.test(formattedPrice[nextCursorPosition])) {
                    digitsAtCursor += 1;
                }
                nextCursorPosition += 1;
            }

            input.setSelectionRange(nextCursorPosition, nextCursorPosition);
        });
    };

    const showField = (label, name, control, fullWidth = false) => (
        <div className={fullWidth ? 'sm:col-span-2' : ''}>
            <Label htmlFor={`property-${name}`} className="mb-2 block">
                {label}
            </Label>
            {control}
            {form.errors[name] && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{form.errors[name]}</p>
            )}
        </div>
    );

    const statCards = [
        {
            label: 'Total Properti',
            value: statistics.total,
            icon: Building2,
            accent: 'bg-[#0F2537]',
        },
        {
            label: 'Properti Tersedia',
            value: statistics.tersedia,
            icon: Home,
            accent: 'bg-emerald-600',
        },
        {
            label: 'Properti Terjual',
            value: statistics.terjual,
            icon: CircleDollarSign,
            accent: 'bg-[#C5A059]',
        },
        {
            label: 'Jadwal Survei Masuk',
            value: statistics.total_inquiries,
            icon: CalendarDays,
            accent: 'bg-sky-700',
        },
    ];

    return (
        <div className="min-h-screen bg-[#f5f6f8] text-[#0F2537]">
            <Head title="Admin Dashboard" />
            <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
                <aside className="flex flex-col bg-[#0F2537] px-5 py-6 text-white lg:min-h-screen">
                    <Link href="/" className="flex items-center gap-3 px-2">
                        <span className="flex h-11 w-11 items-center justify-center bg-[#C5A059] text-[#0F2537]">
                            <Building2 size={22} />
                        </span>
                        <span>
                            <span className="block font-serif text-lg font-semibold tracking-wide">SIGMALAND</span>
                            <span className="block text-[10px] uppercase tracking-[0.2em] text-white/55">Property CMS</span>
                        </span>
                    </Link>

                    <div className="mt-10">
                        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">
                            Menu utama
                        </p>
                        <nav className="mt-3 flex gap-2 overflow-x-auto lg:flex-col">
                            <button
                                type="button"
                                onClick={() => setActiveSection('properties')}
                                className={`flex shrink-0 items-center gap-3 px-3 py-3 text-left text-sm transition ${activeSection === 'properties' ? 'bg-white/10 text-[#E1BD77]' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}
                            >
                                <LayoutDashboard size={18} />
                                <span>Ringkasan &amp; Properti</span>
                                {activeSection === 'properties' && <ChevronRight className="ml-auto" size={16} />}
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveSection('inquiries')}
                                className={`flex shrink-0 items-center gap-3 px-3 py-3 text-left text-sm transition ${activeSection === 'inquiries' ? 'bg-white/10 text-[#E1BD77]' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}
                            >
                                <CalendarDays size={18} />
                                <span>Jadwal Survei Masuk</span>
                                {activeSection === 'inquiries' && <ChevronRight className="ml-auto" size={16} />}
                                {statistics.total_inquiries > 0 && (
                                    <span className="ml-auto rounded-full bg-[#C5A059] px-2 py-0.5 text-[10px] font-bold text-[#0F2537]">
                                        {statistics.total_inquiries}
                                    </span>
                                )}
                            </button>
                        </nav>
                    </div>

                    <div className="mt-auto border-t border-white/10 pt-5">
                        <div className="flex items-center gap-3 px-2">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-[#E1BD77]">
                                {auth.user.name.charAt(0).toUpperCase()}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">{auth.user.name}</span>
                                <span className="block truncate text-xs text-white/45">{auth.user.email}</span>
                            </span>
                        </div>
                        <div className="mt-5 flex flex-col gap-1">
                            <Link href="/" className="flex items-center gap-3 px-3 py-2.5 text-sm text-white/70 transition hover:bg-white/5 hover:text-white">
                                <ExternalLink size={17} />
                                Lihat Website Publik
                            </Link>
                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="flex items-center gap-3 px-3 py-2.5 text-left text-sm text-white/70 transition hover:bg-white/5 hover:text-white"
                            >
                                <LogOut size={17} />
                                Logout
                            </Link>
                        </div>
                    </div>
                </aside>

                <main className="min-w-0">
                    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 sm:px-8 lg:px-10">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">Panel Administrator</p>
                            <h1 className="mt-1 font-serif text-2xl font-semibold text-[#0F2537]">
                                {activeSection === 'properties' ? 'Ringkasan & Kelola Properti' : 'Jadwal Survei Masuk'}
                            </h1>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
                                <ShieldCheck size={17} className="text-emerald-600" />
                                Sesi admin aktif
                            </span>
                            {activeSection === 'properties' && (
                                <Button variant="gold" onClick={startCreate}>
                                    <Plus size={17} />
                                    Tambah Properti
                                </Button>
                            )}
                        </div>
                    </header>

                    <div className="space-y-7 px-5 py-7 sm:px-8 lg:px-10">
                        {flash?.success && (
                            <div className="flex items-center gap-3 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                <Check size={18} />
                                {flash.success}
                            </div>
                        )}

                        {activeSection === 'properties' ? (
                            <>
                                <section className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
                                    {statCards.map(({ label, value, icon: Icon, accent }) => (
                                        <Card key={label} className="shadow-sm">
                                            <CardContent className="flex items-center justify-between gap-4 p-5">
                                                <div>
                                                    <p className="text-sm text-slate-500">{label}</p>
                                                    <p className="mt-2 font-serif text-3xl font-semibold">{value}</p>
                                                </div>
                                                <span className={`flex h-12 w-12 items-center justify-center text-white ${accent}`}>
                                                    <Icon size={21} />
                                                </span>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </section>

                                <Card className="overflow-hidden shadow-sm">
                                    <CardHeader className="flex-row items-center justify-between gap-4 border-b border-slate-100">
                                        <div>
                                            <CardTitle>Manajemen Katalog Properti</CardTitle>
                                            <p className="mt-2 text-sm text-slate-500">{properties.length} properti terdaftar dalam katalog.</p>
                                        </div>
                                        <span className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
                                            <Users size={15} />
                                            Internal CMS
                                        </span>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        <div className="overflow-x-auto">
                                            <Table className="min-w-[900px]">
                                                <TableHeader>
                                                    <TableRow className="hover:bg-transparent">
                                                        <TableHead className="pl-6">Properti</TableHead>
                                                        <TableHead>Lokasi</TableHead>
                                                        <TableHead>Tipe</TableHead>
                                                        <TableHead>Harga</TableHead>
                                                        <TableHead>Status</TableHead>
                                                        <TableHead className="pr-6 text-right">Aksi</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {properties.map((property) => (
                                                        <TableRow key={property.id}>
                                                            <TableCell className="pl-6">
                                                                <div className="flex min-w-56 items-center gap-3">
                                                                    <img
                                                                        src={imageUrl(property.main_image)}
                                                                        alt={property.title}
                                                                        className="h-14 w-20 shrink-0 object-cover"
                                                                    />
                                                                    <div className="min-w-0">
                                                                        <p className="truncate font-semibold text-[#0F2537]">{property.title}</p>
                                                                        <p className="mt-1 text-xs text-slate-400">LT {property.land_area} m² · LB {property.building_area} m²</p>
                                                                    </div>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="flex items-center gap-1.5 text-slate-600">
                                                                    <MapPin size={14} className="shrink-0 text-[#C5A059]" />
                                                                    {property.location}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge variant={property.type === 'Subsidi' ? 'gold' : 'outline'}>
                                                                    {propertyTypeLabel[property.type] || property.type}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="whitespace-nowrap font-semibold">{formatRupiah(property.price)}</TableCell>
                                                            <TableCell>
                                                                <Badge variant={statusVariant[property.status] || 'muted'}>{property.status}</Badge>
                                                            </TableCell>
                                                            <TableCell className="pr-6">
                                                                <div className="flex justify-end gap-2">
                                                                    {['Hunian', 'Subsidi'].includes(property.type) && (
                                                                        <Link
                                                                            href={route('admin.properties.inventory', property.id)}
                                                                            className="inline-flex items-center gap-1 border border-[#C5A059] px-3 py-2 text-xs font-medium text-[#0F2537] transition hover:bg-amber-50"
                                                                        >
                                                                            <Building2 size={14} />
                                                                            Blok & Lot
                                                                        </Link>
                                                                    )}
                                                                    <Button
                                                                        variant="outline"
                                                                        className="px-3 py-2 text-xs"
                                                                        onClick={() => startEditing(property)}
                                                                    >
                                                                        <PencilLine size={14} />
                                                                        Edit
                                                                    </Button>
                                                                    <Button
                                                                        variant="outline"
                                                                        className="border-red-200 px-3 py-2 text-xs text-red-700 hover:border-red-300 hover:bg-red-50"
                                                                        onClick={() => {
                                                                            setPropertyToDelete(property);
                                                                            setDeleteDialogOpen(true);
                                                                        }}
                                                                    >
                                                                        <Trash2 size={14} />
                                                                        Hapus
                                                                    </Button>
                                                                </div>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                    {properties.length === 0 && (
                                                        <TableRow>
                                                            <TableCell colSpan={6} className="py-16 text-center text-slate-500">
                                                                Belum ada properti. Tambahkan properti pertama untuk memulai katalog.
                                                            </TableCell>
                                                        </TableRow>
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-xs text-slate-500">
                                            <span>{statistics.terpesan} properti sedang terpesan</span>
                                            <Link href="/" className="inline-flex items-center gap-1.5 font-semibold text-[#0F2537] hover:text-[#967333]">
                                                Buka katalog publik <ArrowUpRight size={14} />
                                            </Link>
                                        </div>
                                    </CardContent>
                                </Card>
                            </>
                        ) : (
                            <Card className="overflow-hidden shadow-sm">
                                <CardHeader className="border-b border-slate-100">
                                    <CardTitle>Permintaan Jadwal Survei</CardTitle>
                                    <p className="mt-2 text-sm text-slate-500">Hubungi calon pembeli dan perbarui status tindak lanjut.</p>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <Table className="min-w-[900px]">
                                            <TableHeader>
                                                <TableRow className="hover:bg-transparent">
                                                    <TableHead className="pl-6">Calon Pembeli</TableHead>
                                                    <TableHead>Properti</TableHead>
                                                    <TableHead>Rencana Survei</TableHead>
                                                    <TableHead>Catatan</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead className="pr-6 text-right">Tindak Lanjut</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {inquiries.map((inquiry) => (
                                                    <TableRow key={inquiry.id}>
                                                        <TableCell className="min-w-48 pl-6">
                                                            <p className="font-semibold">{inquiry.name}</p>
                                                            <p className="mt-1 text-xs text-slate-500">{inquiry.phone}</p>
                                                        </TableCell>
                                                        <TableCell className="max-w-48">
                                                            {inquiry.property ? (
                                                                <Link
                                                                    href={route('properties.show', inquiry.property.slug)}
                                                                    className="font-medium text-[#0F2537] hover:text-[#967333]"
                                                                >
                                                                    {inquiry.property.title}
                                                                </Link>
                                                            ) : (
                                                                <span className="text-slate-400">Belum dipilih</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap">
                                                            <span className="flex items-center gap-2 text-slate-600">
                                                                <Clock3 size={15} className="text-[#C5A059]" />
                                                                {inquiry.visit_date
                                                                    ? new Date(`${String(inquiry.visit_date).slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
                                                                          day: 'numeric',
                                                                          month: 'short',
                                                                          year: 'numeric',
                                                                      })
                                                                    : 'Belum ditentukan'}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="max-w-56 whitespace-normal text-slate-500">
                                                            {inquiry.message || '—'}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={inquiry.status === 'Dihubungi' ? 'success' : 'warning'}>
                                                                {inquiry.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="pr-6">
                                                            <div className="flex justify-end gap-2">
                                                                <a
                                                                    href={getWhatsAppUrl(inquiry.phone, inquiry.name)}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1.5 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                                                                >
                                                                    <MessageCircle size={14} />
                                                                    WhatsApp
                                                                </a>
                                                                {inquiry.status !== 'Dihubungi' && (
                                                                    <Button
                                                                        variant="outline"
                                                                        className="px-3 py-2 text-xs"
                                                                        onClick={() => markInquiryContacted(inquiry)}
                                                                    >
                                                                        <Check size={14} />
                                                                        Tandai
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                                {inquiries.length === 0 && (
                                                    <TableRow>
                                                        <TableCell colSpan={6} className="py-16 text-center text-slate-500">
                                                            Belum ada permintaan jadwal survei.
                                                        </TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-4 text-xs text-slate-400 sm:px-8 lg:px-10">
                        <span>© {new Date().getFullYear()} PT SIGMALAND</span>
                        <span className="hidden sm:inline">Mengelola properti dengan lebih baik</span>
                    </div>
                </main>
            </div>

            <Dialog open={propertyDialogOpen} onOpenChange={setPropertyDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingProperty ? 'Edit Properti' : 'Tambah Properti Baru'}</DialogTitle>
                        <p className="mt-2 text-sm text-slate-500">
                            Lengkapi informasi katalog properti. Kolom bertanda wajib diisi harus dilengkapi.
                        </p>
                    </DialogHeader>
                    <form onSubmit={submitProperty} className="min-h-0 overflow-y-auto">
                        <div className="grid gap-5 p-6 sm:grid-cols-2">
                            {showField(
                                'Nama Properti',
                                'title',
                                <Input
                                    id="property-title"
                                    value={form.data.title}
                                    onChange={(event) => form.setData('title', event.target.value)}
                                    placeholder="Contoh: Griya Asri Bogor"
                                    required
                                />,
                                true,
                            )}
                            {showField(
                                'Lokasi',
                                'location',
                                <Input
                                    id="property-location"
                                    value={form.data.location}
                                    onChange={(event) => form.setData('location', event.target.value)}
                                    placeholder="Kecamatan, Kota"
                                    required
                                />,
                            )}
                            {showField(
                                'Tipe Properti',
                                'type',
                                <Select
                                    id="property-type"
                                    value={form.data.type}
                                    onChange={(event) => form.setData('type', event.target.value)}
                                >
                                    <option value="Subsidi">Rumah Subsidi</option>
                                    <option value="Hunian">Hunian</option>
                                    <option value="Komersial">Komersial</option>
                                    <option value="Kavling">Kavling</option>
                                </Select>,
                            )}
                            {showField(
                                'Alamat Lengkap',
                                'address',
                                <Textarea
                                    id="property-address"
                                    value={form.data.address}
                                    onChange={(event) => form.setData('address', event.target.value)}
                                    rows={2}
                                    required
                                />,
                                true,
                            )}
                            {showField(
                                'Harga (Rupiah)',
                                'price',
                                <div className="relative">
                                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-slate-500">
                                        Rp
                                    </span>
                                    <Input
                                        id="property-price"
                                        type="text"
                                        inputMode="numeric"
                                        value={formatPriceInput(form.data.price)}
                                        onChange={handlePriceChange}
                                        placeholder="166.000.000"
                                        className="pl-10"
                                        required
                                    />
                                </div>,
                            )}
                            {showField(
                                'Status',
                                'status',
                                <Select
                                    id="property-status"
                                    value={form.data.status}
                                    onChange={(event) => form.setData('status', event.target.value)}
                                >
                                    <option value="Tersedia">Tersedia</option>
                                    <option value="Terpesan">Terpesan</option>
                                    <option value="Terjual">Terjual</option>
                                </Select>,
                            )}
                            {showField(
                                'Luas Tanah (m²)',
                                'land_area',
                                <Input
                                    id="property-land_area"
                                    type="number"
                                    min="0"
                                    value={form.data.land_area}
                                    onChange={(event) => form.setData('land_area', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Luas Bangunan (m²)',
                                'building_area',
                                <Input
                                    id="property-building_area"
                                    type="number"
                                    min="0"
                                    value={form.data.building_area}
                                    onChange={(event) => form.setData('building_area', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Kamar Tidur',
                                'bedrooms',
                                <Input
                                    id="property-bedrooms"
                                    type="number"
                                    min="0"
                                    value={form.data.bedrooms}
                                    onChange={(event) => form.setData('bedrooms', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Kamar Mandi',
                                'bathrooms',
                                <Input
                                    id="property-bathrooms"
                                    type="number"
                                    min="0"
                                    value={form.data.bathrooms}
                                    onChange={(event) => form.setData('bathrooms', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Sertifikat',
                                'certificate',
                                <Input
                                    id="property-certificate"
                                    value={form.data.certificate}
                                    onChange={(event) => form.setData('certificate', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Tahun Bangun',
                                'year_built',
                                <Input
                                    id="property-year_built"
                                    value={form.data.year_built}
                                    onChange={(event) => form.setData('year_built', event.target.value)}
                                    required
                                />,
                            )}
                            {showField(
                                'Deskripsi',
                                'description',
                                <Textarea
                                    id="property-description"
                                    value={form.data.description}
                                    onChange={(event) => form.setData('description', event.target.value)}
                                    rows={4}
                                    required
                                />,
                                true,
                            )}
                            {showField(
                                'Fasilitas (pisahkan dengan koma)',
                                'facilities',
                                <Textarea
                                    id="property-facilities"
                                    value={form.data.facilities}
                                    onChange={(event) => form.setData('facilities', event.target.value)}
                                    rows={2}
                                    placeholder="Carport, taman, keamanan 24 jam"
                                />,
                                true,
                            )}
                            <div className="sm:col-span-2">
                                <Label htmlFor="property-main_image" className="mb-2 block">Gambar Utama</Label>
                                {editingProperty?.main_image && (
                                    <div className="mb-3 flex items-center gap-3">
                                        <img src={imageUrl(editingProperty.main_image)} alt="" className="h-14 w-20 object-cover" />
                                        <span className="text-xs text-slate-500">Gambar saat ini</span>
                                    </div>
                                )}
                                <Input
                                    key={`main-${fileInputVersion}`}
                                    id="property-main_image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(event) => {
                                        form.setData('main_image', event.target.files?.[0] || null);
                                        if (event.target.files?.[0]) {
                                            form.setData('main_image_url', '');
                                        }
                                    }}
                                    className="h-auto py-2"
                                />
                                <p className="mt-2 text-xs text-slate-500">JPG, PNG, atau WEBP, maksimal 5 MB.</p>
                                {form.errors.main_image && <p className="mt-1.5 text-xs font-medium text-red-600">{form.errors.main_image}</p>}
                                {showField(
                                    'Atau URL gambar utama',
                                    'main_image_url',
                                    <Input
                                        id="property-main_image_url"
                                        value={form.data.main_image_url}
                                        onChange={(event) => {
                                            form.setData('main_image_url', event.target.value);
                                            if (event.target.value) {
                                                form.setData('main_image', null);
                                            }
                                        }}
                                        placeholder="https://..."
                                    />,
                                )}
                            </div>
                            <div className="sm:col-span-2">
                                <Label htmlFor="property-gallery_images" className="mb-2 block">Galeri Foto</Label>
                                {form.data.gallery_images_keep.length > 0 && (
                                    <div className="mb-3 flex flex-wrap gap-3">
                                        {form.data.gallery_images_keep.map((image) => (
                                            <div key={image} className="relative">
                                                <img src={imageUrl(image)} alt="" className="h-16 w-24 object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => form.setData(
                                                        'gallery_images_keep',
                                                        form.data.gallery_images_keep.filter((keptImage) => keptImage !== image),
                                                    )}
                                                    aria-label="Hapus foto galeri"
                                                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <Input
                                    key={`gallery-${fileInputVersion}`}
                                    id="property-gallery_images"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={(event) => form.setData('gallery_images', Array.from(event.target.files || []))}
                                    className="h-auto py-2"
                                />
                                <p className="mt-2 text-xs text-slate-500">Pilih beberapa foto sekaligus, maksimal 20 foto.</p>
                                {form.errors.gallery_images && <p className="mt-1.5 text-xs font-medium text-red-600">{form.errors.gallery_images}</p>}
                                {showField(
                                    'Tambahkan URL foto galeri (pisahkan dengan koma)',
                                    'gallery_image_urls',
                                    <Textarea
                                        id="property-gallery_image_urls"
                                        value={form.data.gallery_image_urls.join(', ')}
                                        onChange={(event) => form.setData(
                                            'gallery_image_urls',
                                            event.target.value.split(',').map((url) => url.trim()).filter(Boolean),
                                        )}
                                        rows={2}
                                        placeholder="https://..., https://..."
                                    />,
                                )}
                            </div>
                            <div className="sm:col-span-2">
                                <Label htmlFor="property-siteplan_image" className="mb-2 block">Gambar Denah / Siteplan (opsional)</Label>
                                <Input
                                    key={`siteplan-${fileInputVersion}`}
                                    id="property-siteplan_image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(event) => form.setData('siteplan_image', event.target.files?.[0] || null)}
                                    className="h-auto py-2"
                                />
                                {form.errors.siteplan_image && <p className="mt-1.5 text-xs font-medium text-red-600">{form.errors.siteplan_image}</p>}
                                {showField(
                                    'Atau URL siteplan',
                                    'siteplan_image_url',
                                    <Input
                                        id="property-siteplan_image_url"
                                        value={form.data.siteplan_image_url}
                                        onChange={(event) => form.setData('siteplan_image_url', event.target.value)}
                                        placeholder="https://..."
                                    />,
                                )}
                            </div>
                            {showField(
                                'URL Google Maps (opsional)',
                                'maps_embed_url',
                                <Input
                                    id="property-maps_embed_url"
                                    value={form.data.maps_embed_url}
                                    onChange={(event) => form.setData('maps_embed_url', event.target.value)}
                                    placeholder="https://www.google.com/maps/embed?..."
                                />,
                                true,
                            )}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" type="button" onClick={() => setPropertyDialogOpen(false)}>
                                Batal
                            </Button>
                            <Button variant="gold" type="submit" disabled={form.processing}>
                                {form.processing ? 'Menyimpan...' : editingProperty ? 'Simpan Perubahan' : 'Tambah Properti'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                    setDeleteDialogOpen(open);
                    if (!open) {
                        setPropertyToDelete(null);
                    }
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Properti?</DialogTitle>
                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Properti <strong className="text-[#0F2537]">{propertyToDelete?.title}</strong> akan dihapus dari katalog. Tindakan ini tidak dapat dibatalkan.
                        </p>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Batal</Button>
                        <Button
                            variant="default"
                            className="bg-red-700 hover:bg-red-800"
                            onClick={deleteProperty}
                        >
                            <Trash2 size={15} />
                            Hapus Properti
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
