import { usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import {
    LayoutDashboard, Package, ShoppingCart, ClipboardList,
    History, BarChart3, Users, LogOut, Menu, X,
    ChevronRight, Store, User, Sun, Moon
} from 'lucide-react';

const navigation = [
    { name: 'Dashboard', routeName: 'dashboard', icon: LayoutDashboard, role: ['Admin'] },
    { name: 'Produk', routeName: 'products.index', icon: Package, role: ['Admin', 'Kasir'] },
    { name: 'Pembelian', routeName: 'purchases.index', icon: ShoppingCart, role: ['Admin'] },
    { name: 'Histori Stok', routeName: 'history.index', icon: History, role: ['Admin'] },
    { name: 'Kasir', routeName: 'kasir.index', icon: ClipboardList, role: ['Admin', 'Kasir'] },
    { name: 'Laporan', routeName: 'reports.index', icon: BarChart3, role: ['Admin'] },
    { name: 'Manajemen User', routeName: 'users.index', icon: Users, role: ['Admin'] },
];

export default function AuthenticatedLayout({ children, title }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const roleName = user?.role?.name ?? '';

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [currentPath, setCurrentPath] = useState('');
    const [isDark, setIsDark] = useState(false);

    // 1. Sinkronisasi Tema saat Komponen Pertama Kali Dimuat
    useEffect(() => {
        setCurrentPath(window.location.pathname);

        // Cek localStorage atau preferensi sistem
        const savedTheme = localStorage.getItem('theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
            setIsDark(true);
            document.documentElement.classList.add('dark');
        } else {
            setIsDark(false);
            document.documentElement.classList.remove('dark');
        }
    }, []);

    // 2. Fungsi Toggle yang Responsif
    const toggleDarkMode = () => {
        if (isDark) {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            setIsDark(false);
        } else {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            setIsDark(true);
        }
    };

    const allowedNav = navigation.filter(n => n.role.includes(roleName));

    const getHref = (item) => {
        try { return route(item.routeName); } catch { return '#'; }
    };

    const isActive = (item) => {
        try {
            const url = route(item.routeName);
            const path = new URL(url, window.location.origin).pathname;
            return currentPath === path || currentPath.startsWith(path + '/');
        } catch {
            return false;
        }
    };

    return (
        /* PERBAIKAN: bg-gray-50 untuk Light, bg-gray-950 untuk Dark */
        <div className="flex h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-300 overflow-hidden">

            {/* Sidebar overlay (mobile) */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-sm lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800
                transition-transform duration-300 ease-in-out
                lg:static lg:translate-x-0
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                {/* Logo */}
                <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-200 dark:border-gray-800">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg">
                        <Store size={18} className="text-white" />
                    </div>
                    <div>
                        <p className="font-bold text-gray-900 dark:text-white text-sm leading-tight">POS System</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Manajemen Toko</p>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="ml-auto lg:hidden text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {allowedNav.map((item) => {
                        const active = isActive(item);
                        return (
                            <Link
                                key={item.name}
                                href={getHref(item)}
                                className={`
                                    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                                    transition-all duration-200 group
                                    ${active
                                        ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                                    }
                                `}
                            >
                                <item.icon size={18} className={active ? 'text-white' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300'} />
                                <span>{item.name}</span>
                                {active && <ChevronRight size={14} className="ml-auto opacity-70" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* User Info */}
                <div className="px-3 py-4 border-t border-gray-200 dark:border-gray-800">
                    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800/50 mb-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center flex-shrink-0">
                            <User size={14} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{roleName}</p>
                        </div>
                    </div>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm text-gray-500 dark:text-gray-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200"
                    >
                        <LogOut size={16} />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">
                {/* Top Bar */}
                <header className="flex items-center justify-between gap-4 px-6 py-4 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 flex-shrink-0 w-full">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden text-gray-500 hover:text-gray-900 dark:hover:text-white"
                        >
                            <Menu size={22} />
                        </button>
                        <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate">{title}</h1>
                    </div>

                    {/* Theme Toggle Button */}
                    <button
                        onClick={toggleDarkMode}
                        className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-gray-700 transition-all border border-gray-200 dark:border-gray-700 shadow-sm"
                        title={isDark ? "Ganti ke Terang" : "Ganti ke Gelap"}
                    >
                        {isDark ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-transparent">
                    {children}
                </main>
            </div>
        </div>
    );
}