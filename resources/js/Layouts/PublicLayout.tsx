import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Menu, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';

const navigation = [
    { label: 'Home', href: '/#home' },
    { label: 'About Us', href: '/#about' },
    { label: 'Our Projects', href: '/#projects' },
    { label: 'Property Catalog', href: '/#catalog' },
    { label: 'Services', href: '/#services' },
    { label: 'Contact', href: '/#contact' },
];

export default function PublicLayout({ children }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const logo = usePage().props.publicSiteContent?.images?.logo ?? '/sigmaland-logo.png';
    const logoUrl = logo.startsWith('http') || logo.startsWith('/')
        ? logo
        : `/storage/${logo}`;

    return (
        <div className="min-h-screen bg-white font-poppins text-slate-800">
            <div className="bg-[#013f18] text-[#f9f0e4]">
                <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-5 text-[9px] font-semibold uppercase tracking-[0.14em] sm:px-8">
                    <span>Property &amp; Investment · Indonesia</span>
                    <span className="hidden sm:inline">Built on trust and kindness ✦</span>
                </div>
            </div>
            <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
                    <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="PT. Mulia Berkah Berdaya home">
                        <img src={logoUrl} alt="Logo PT. Mulia Berkah Berdaya" className="h-11 w-11 object-contain" />
                        <span className="flex flex-col leading-tight">
                            <strong className="max-w-[160px] text-[11px] font-bold leading-tight tracking-tight text-[#013f18] sm:text-sm">PT. Mulia Berkah Berdaya</strong>
                            <span className="mt-1 text-[9px] font-medium tracking-[0.15em] text-slate-500">PROPERTY &amp; DEVELOPMENT</span>
                        </span>
                    </Link>

                    <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
                        {navigation.map((item) => (
                            <a
                                key={item.label}
                                href={item.href}
                                className="whitespace-nowrap text-[12px] font-medium text-slate-600 transition hover:text-[#013f18]"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <a
                        href="/#contact"
                        className="hidden shrink-0 items-center justify-center bg-[#013f18] px-5 py-3 text-xs font-semibold text-[#f9f0e4] transition hover:opacity-90 sm:inline-flex"
                    >
                        Konsultasi <ArrowUpRight size={14} className="ml-1" />
                    </a>

                    <button
                        type="button"
                        className="grid size-10 shrink-0 place-items-center border border-slate-200 text-[#013f18] lg:hidden"
                        aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((isOpen) => !isOpen)}
                    >
                        {menuOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {menuOpen && (
                    <nav className="grid gap-1 border-t border-slate-100 bg-white px-5 py-3 sm:px-8 lg:hidden" aria-label="Navigasi mobile">
                        {navigation.map((item) => (
                            <a
                                key={item.label}
                                href={item.href}
                                className="py-3 text-sm font-medium text-slate-700"
                                onClick={() => setMenuOpen(false)}
                            >
                                {item.label}
                            </a>
                        ))}
                        <a
                            href="/#contact"
                            className="mt-2 bg-[#013f18] px-4 py-3 text-center text-sm font-semibold text-[#f9f0e4]"
                            onClick={() => setMenuOpen(false)}
                        >
                            Hubungi Kami
                        </a>
                    </nav>
                )}
            </header>

            {children}

            <footer className="bg-[#013f18] text-white">
                <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.5fr_0.7fr_0.9fr_1fr]">
                    <div className="max-w-sm">
                        <Link href="/" className="flex items-center gap-3">
                            <img src={logoUrl} alt="Logo PT. Mulia Berkah Berdaya" className="h-11 w-11 object-contain" />
                            <strong className="text-sm tracking-[0.08em]">PT. Mulia Berkah Berdaya</strong>
                        </Link>
                        <p className="mt-5 text-sm leading-7 text-slate-300">
                            Hunian dan properti pilihan dengan pendampingan yang berlandaskan kepercayaan, integritas, dan kebaikan.
                        </p>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f9f0e4]">Explore</h2>
                        <div className="mt-5 grid gap-3 text-sm text-slate-300">
                            {navigation.map((item) => (
                                <a className="transition hover:text-white" href={item.href} key={item.label}>
                                    {item.label}
                                </a>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f9f0e4]">Property</h2>
                        <div className="mt-5 grid gap-3 text-sm text-slate-300">
                            <a href="/#projects" className="hover:text-white">Our Projects</a>
                            <a href="/#catalog" className="hover:text-white">Rumah Subsidi FLPP</a>
                            <a href="/#services" className="hover:text-white">Konsultasi KPR</a>
                        </div>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f9f0e4]">Hubungi Kami</h2>
                        <p className="mt-5 text-sm leading-7 text-slate-300">
                            Hubungi tim kami untuk informasi proyek, konsultasi, dan jadwal survei properti.
                        </p>
                        <div className="mt-4 grid gap-3 text-sm leading-6 text-slate-300">
                            <p>Komplek Tasbi 2 Blok 5 No. 109, Medan, Sumatera Utara.</p>
                            <a className="hover:text-white" href="mailto:muliapropertyofficial@gmail.com">muliapropertyofficial@gmail.com</a>
                            <p>08:00 - 17:00 (Senin - Sabtu)</p>
                            <a className="font-semibold text-white hover:text-[#f9f0e4]" href="/#contact">
                                Mulai konsultasi <span aria-hidden="true" className="ml-2">↗</span>
                            </a>
                        </div>
                    </div>
                </div>
                <div className="border-t border-white/10">
                    <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <span>© {new Date().getFullYear()} PT. Mulia Berkah Berdaya. Seluruh hak dilindungi.</span>
                        <span>Properti untuk masa depan yang lebih baik.</span>
                    </div>
                </div>
            </footer>

            <a
                href="/#contact"
                aria-label="Isi formulir konsultasi PT. Mulia Berkah Berdaya"
                className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#013f18] text-[#f9f0e4] shadow-lg transition hover:scale-105 hover:opacity-90"
            >
                <MessageCircle size={25} strokeWidth={1.8} />
            </a>
        </div>
    );
}
