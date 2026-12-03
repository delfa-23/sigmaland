import { Link } from '@inertiajs/react';
import { ArrowUpRight, Menu, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';

const navigation = [
    { label: 'Home', href: '/#home' },
    { label: 'About Us', href: '/#about' },
    { label: 'Our Projects', href: '/#projects' },
    { label: 'Property Catalog', href: '/#catalog' },
    { label: 'Services', href: '/#services' },
    { label: 'Gallery', href: '/#gallery' },
    { label: 'Contact', href: '/#contact' },
];

export default function PublicLayout({ children }) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-white font-sans text-slate-800">
            <div className="bg-[#102636] text-[#e8d5a5]">
                <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-5 text-[9px] font-semibold uppercase tracking-[0.14em] sm:px-8">
                    <span>Property &amp; Investment · Indonesia</span>
                    <span className="hidden sm:inline">Built on trust and kindness ✦</span>
                </div>
            </div>
            <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
                    <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="PT SIGMALAND home">
                        <img src="/sigmaland-logo.png" alt="" className="h-11 w-11 object-contain" />
                        <span className="flex flex-col leading-tight">
                            <strong className="text-sm font-bold tracking-[0.16em] text-[#0F2537]">PT SIGMALAND</strong>
                            <span className="mt-1 text-[9px] font-medium tracking-[0.15em] text-slate-500">PROPERTY &amp; DEVELOPMENT</span>
                        </span>
                    </Link>

                    <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigasi utama">
                        {navigation.map((item) => (
                            <a
                                key={item.label}
                                href={item.href}
                                className="whitespace-nowrap text-[12px] font-medium text-slate-600 transition hover:text-[#C5A059]"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <a
                        href="/#contact"
                        className="hidden shrink-0 items-center justify-center bg-[#C5A059] px-5 py-3 text-xs font-semibold text-[#0F2537] transition hover:bg-[#d5b776] sm:inline-flex"
                    >
                        Konsultasi <ArrowUpRight size={14} className="ml-1" />
                    </a>

                    <button
                        type="button"
                        className="grid size-10 shrink-0 place-items-center border border-slate-200 text-[#0F2537] lg:hidden"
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
                            className="mt-2 bg-[#C5A059] px-4 py-3 text-center text-sm font-semibold text-[#0F2537]"
                            onClick={() => setMenuOpen(false)}
                        >
                            Hubungi Kami
                        </a>
                    </nav>
                )}
            </header>

            {children}

            <footer className="bg-[#0F2537] text-white">
                <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.5fr_0.7fr_0.9fr_1fr]">
                    <div className="max-w-sm">
                        <Link href="/" className="flex items-center gap-3">
                            <img src="/sigmaland-logo.png" alt="" className="h-11 w-11 object-contain" />
                            <strong className="text-sm tracking-[0.16em]">PT SIGMALAND</strong>
                        </Link>
                        <p className="mt-5 text-sm leading-7 text-slate-300">
                            Ruang untuk hidup yang lebih baik. Membangun hubungan melalui kepercayaan, integritas, dan kebaikan.
                        </p>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A059]">Explore</h2>
                        <div className="mt-5 grid gap-3 text-sm text-slate-300">
                            {navigation.map((item) => (
                                <a className="transition hover:text-white" href={item.href} key={item.label}>
                                    {item.label}
                                </a>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A059]">Property</h2>
                        <div className="mt-5 grid gap-3 text-sm text-slate-300">
                            <a href="/#projects" className="hover:text-white">Our Projects</a>
                            <a href="/#catalog" className="hover:text-white">Rumah Subsidi FLPP</a>
                            <a href="/#services" className="hover:text-white">Konsultasi KPR</a>
                        </div>
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A059]">Hubungi Kami</h2>
                        <p className="mt-5 text-sm leading-7 text-slate-300">
                            Hubungi tim SIGMALAND untuk informasi proyek, konsultasi, dan jadwal survei properti.
                        </p>
                        <a className="mt-4 inline-flex text-sm font-semibold text-white hover:text-[#C5A059]" href="/#contact">
                            Mulai konsultasi <span aria-hidden="true" className="ml-2">↗</span>
                        </a>
                    </div>
                </div>
                <div className="border-t border-white/10">
                    <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <span>© {new Date().getFullYear()} PT SIGMALAND. Seluruh hak dilindungi.</span>
                        <span>Built on trust and kindness.</span>
                    </div>
                </div>
            </footer>

            <a
                href="/#contact"
                aria-label="Isi formulir konsultasi SIGMALAND"
                className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-[#C5A059] text-[#0F2537] shadow-lg transition hover:scale-105 hover:bg-[#d5b776]"
            >
                <MessageCircle size={25} strokeWidth={1.8} />
            </a>
        </div>
    );
}
