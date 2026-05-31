import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    TrendingUp, TrendingDown, DollarSign, BarChart2,
    Calendar, RefreshCw, ShoppingBag, Download,
    ArrowDown, ArrowUp, ArrowUpDown, Filter
} from 'lucide-react';
import { Line, Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement,
    LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

const fmtCur = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n ?? 0);

const fmtDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    const pad = (n) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} WIB`;
};

const SummaryCard = ({ label, value, icon: Icon, color, sub }) => (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
        <div className="flex items-center gap-3 mb-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon size={18} className="text-gray-900 dark:text-white" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">{label}</p>
        </div>
        <p className="text-gray-900 dark:text-white font-bold text-xl leading-tight">{fmtCur(value)}</p>
        {sub && <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
);

const buildExportUrl = (base, params) => {
    const qs = new URLSearchParams(params).toString();
    return base + (qs ? '?' + qs : '');
};

export default function ReportsIndex({ summary, chart, transactions, sales, filters }) {
    const [startDate, setStartDate] = useState(filters?.start_date ?? '');
    const [endDate, setEndDate]     = useState(filters?.end_date ?? '');
    const [typeFilter, setTypeFilter]       = useState(filters?.type ?? 'all');
    const [activeTab, setActiveTab] = useState('cashflow');

    const applyFilter = () => {
        router.get('/reports', {
            start_date: startDate,
            end_date: endDate,
            type: typeFilter,
        }, { preserveState: true });
    };

    const handleTypeChange = (val) => {
        setTypeFilter(val);
        router.get('/reports', {
            start_date: startDate,
            end_date: endDate,
            type: val,
        }, { preserveState: true });
    };

    const cashflowPrintUrl = buildExportUrl('/reports/print/cashflow', {
        start_date: startDate,
        end_date: endDate,
        type: typeFilter,
    });

    // --- LOGIKA GRAFIK KAS (LINE) ---
    const incExpChart = {
        labels: chart?.labels ?? [], // Angka 1, 2, 3...
        datasets: [
            {
                label: 'Pemasukan',
                data: chart?.income ?? [],
                borderColor: '#10b981',
                backgroundColor: 'rgba(16,185,129,0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                borderWidth: 2,
            },
            {
                label: 'Pengeluaran',
                data: chart?.expense ?? [],
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239,68,68,0.05)',
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                borderWidth: 2,
            },
        ],
    };

    // --- LOGIKA GRAFIK LABA (BAR) ---
    const profitChart = {
        labels: chart?.labels ?? [],
        datasets: [{
            label: 'Laba',
            data: chart?.profit ?? [],
            backgroundColor: chart?.profit?.map(v => v >= 0 ? '#8b5cf6' : '#ef4444'),
            borderRadius: 4,
            hoverBackgroundColor: '#a78bfa',
        }],
    };

    // --- OPSIONAL GRAFIK YANG DISESUAIKAN ---
    const chartOpts = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
            legend: { 
                position: 'top',
                labels: { color: '#9ca3af', font: { size: 10 }, usePointStyle: true } 
            },
            tooltip: {
                backgroundColor: '#111827',
                padding: 12,
                cornerRadius: 8,
                titleColor: '#9ca3af',
                callbacks: {
                    title: (ctx) => `Tanggal ${ctx[0].label}`,
                    label: (ctx) => ` ${ctx.dataset.label}: ${fmtCur(ctx.raw)}`
                }
            }
        },
        scales: {
            x: { 
                ticks: { color: '#6b7280', font: { size: 10 }, maxTicksLimit: 15 }, 
                grid: { display: false } 
            },
            y: { 
                ticks: { 
                    color: '#6b7280', 
                    font: { size: 10 },
                    callback: (v) => v >= 1000 ? (v/1000) + 'rb' : v 
                }, 
                grid: { color: 'rgba(31, 41, 55, 0.5)' } 
            },
        },
    };

    const tabs = [
        { key: 'cashflow',  label: ' Arus Kas',         icon: TrendingUp },
        { key: 'sales',     label: ' Riwayat Penjualan', icon: ShoppingBag },
    ];

    return (
        <AuthenticatedLayout title="Laporan Keuangan">
            <Head title="Laporan" />

            {/* Filter Section */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-3 py-2 focus-within:border-violet-500 transition-colors">
                    <Calendar size={14} className="text-gray-500 dark:text-gray-400" />
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                        className="bg-transparent text-gray-900 dark:text-white text-sm outline-none w-32 [color-scheme:dark]" />
                    <span className="text-gray-400 dark:text-gray-500">—</span>
                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                        className="bg-transparent text-gray-900 dark:text-white text-sm outline-none w-32 [color-scheme:dark]" />
                </div>
                <button onClick={applyFilter}
                    className="px-6 py-2 bg-violet-600 hover:bg-violet-500 text-gray-900 dark:text-white text-sm font-bold rounded-xl transition-all active:scale-95 shadow-lg shadow-violet-900/20">
                    Filter
                </button>
                <button onClick={() => {
                    const now = new Date();
                    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                    const end   = now.toISOString().split('T')[0];
                    setStartDate(start); setEndDate(end);
                    router.get('/reports', { start_date: start, end_date: end, type: typeFilter });
                }} className="px-4 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-sm rounded-xl transition-colors flex items-center gap-2">
                    <RefreshCw size={13} /> Bulan Ini
                </button>

                <div className="ml-auto flex gap-2">
                    <a href={cashflowPrintUrl} target="_blank" rel="noreferrer"
                        className="px-4 py-2 bg-violet-700 hover:bg-violet-600 text-gray-900 dark:text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2">
                        <Download size={14} /> Cetak Laporan
                    </a>
                </div>
            </div>

            {/* Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                <SummaryCard label="Total Pemasukan"   value={summary?.total_income}   icon={TrendingUp}   color="bg-emerald-600" />
                <SummaryCard label="Total Pengeluaran" value={summary?.total_expense} icon={TrendingDown}  color="bg-red-500" />
                <SummaryCard label="Modal Pembelian"   value={summary?.total_purchase} icon={ShoppingBag}  color="bg-amber-600" />
                <SummaryCard label="Kembalian"         value={summary?.total_change}   icon={DollarSign}   color="bg-blue-600" />
            </div>

            {/* Profit Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col justify-center gap-1 hover:border-gray-300 dark:border-gray-700 transition-colors">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center flex-shrink-0 border border-indigo-500/20">
                            <BarChart2 size={18} className="text-indigo-400" />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-bold">Laba Kotor</p>
                    </div>
                    <div>
                        <p className={`font-black text-2xl ${(summary?.gross_profit ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {fmtCur(summary?.gross_profit)}
                        </p>
                        <p className="text-gray-400 dark:text-gray-500 text-[10px] mt-1 italic">Pendapatan — HPP (Modal Barang Laku)</p>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col justify-center gap-1 hover:border-gray-300 dark:border-gray-700 transition-colors relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-violet-600/5 rounded-full blur-2xl"></div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border border-white/10 ${(summary?.net_profit ?? 0) >= 0 ? 'bg-violet-600/20' : 'bg-red-600/20'}`}>
                            <TrendingUp size={18} className={(summary?.net_profit ?? 0) >= 0 ? 'text-violet-400' : 'text-red-400'} />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-bold">Laba Bersih Operasional</p>
                    </div>
                    <div>
                        <p className={`font-black text-2xl ${(summary?.net_profit ?? 0) >= 0 ? 'text-violet-400' : 'text-red-400'}`}>
                            {fmtCur(summary?.net_profit)}
                        </p>
                        <p className="text-gray-400 dark:text-gray-500 text-[10px] mt-1 italic">Laba Kotor — Biaya Operasional Saja</p>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col justify-center gap-1 hover:border-gray-300 dark:border-gray-700 transition-colors relative overflow-hidden">
                    <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-emerald-600/5 rounded-full blur-2xl"></div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border border-white/10 ${(summary?.net_cashflow ?? 0) >= 0 ? 'bg-emerald-600/20' : 'bg-red-600/20'}`}>
                            <DollarSign size={18} className={(summary?.net_cashflow ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'} />
                        </div>
                        <p className="text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider font-bold">Surplus Arus Kas</p>
                    </div>
                    <div>
                        <p className={`font-black text-2xl ${(summary?.net_cashflow ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {fmtCur(summary?.net_cashflow)}
                        </p>
                        <p className="text-gray-400 dark:text-gray-500 text-[10px] mt-1 italic">Sisa Uang Fisik (Pemasukan - Semua Pengeluaran)</p>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h3 className="text-gray-900 dark:text-white font-bold text-sm mb-6 flex items-center gap-2">
                        <div className="w-1 h-4 bg-emerald-500 rounded-full"></div>
                        Arus Kas Harian
                    </h3>
                    <div className="h-64">
                        {chart?.labels?.length > 0
                            ? <Line data={incExpChart} options={chartOpts} />
                            : <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">Belum ada data</div>
                        }
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h3 className="text-gray-900 dark:text-white font-bold text-sm mb-6 flex items-center gap-2">
                        <div className="w-1 h-4 bg-violet-500 rounded-full"></div>
                        Profitabilitas Harian
                    </h3>
                    <div className="h-64">
                        {chart?.labels?.length > 0
                            ? <Bar data={profitChart} options={chartOpts} />
                            : <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">Belum ada data</div>
                        }
                    </div>
                </div>
            </div>

            {/* Table Section */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-xl mb-10">
                <div className="flex border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50">
                    {tabs.map(tab => (
                        <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                            className={`flex-1 py-4 px-6 text-sm font-bold transition-all border-b-2 ${activeTab === tab.key ? 'text-gray-900 dark:text-white border-violet-500 bg-violet-500/5' : 'text-gray-400 dark:text-gray-500 border-transparent hover:text-gray-700 dark:text-gray-300'}`}>
                            <span className="flex items-center justify-center gap-2">
                                <tab.icon size={16} /> {tab.label}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Tab: Cashflow */}
                {activeTab === 'cashflow' && (
                    <div>
                        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/20">
                            <Filter size={14} className="text-gray-400 dark:text-gray-500" />
                            <span className="text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-tighter mr-2">Filter Tipe:</span>
                            {[
                                { val: 'all',     label: 'Semua',       icon: ArrowUpDown },
                                { val: 'income',  label: 'Pemasukan',   icon: ArrowUp },
                                { val: 'expense', label: 'Pengeluaran', icon: ArrowDown },
                            ].map(opt => (
                                <button key={opt.val} onClick={() => handleTypeChange(opt.val)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${typeFilter === opt.val ? 'bg-violet-600 text-gray-900 dark:text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:bg-gray-700'}`}>
                                    <opt.icon size={12} /> {opt.label}
                                </button>
                            ))}
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 text-[11px] uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                        <th className="text-left px-6 py-4 font-black">Tanggal</th>
                                        <th className="text-left px-6 py-4 font-black">Tipe</th>
                                        <th className="text-left px-6 py-4 font-black">Kategori</th>
                                        <th className="text-right px-6 py-4 font-black">Nominal</th>
                                        <th className="text-left px-6 py-4 font-black">Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-800/50">
                                    {transactions.data?.length > 0 ? transactions.data.map(t => (
                                        <tr key={t.id} className="hover:bg-gray-50 dark:bg-gray-800/30 transition-colors group">
                                            <td className="px-6 py-4 text-gray-500 dark:text-gray-400 text-xs font-mono">{fmtDate(t.created_at)}</td>
                                            <td className="px-6 py-4">
                                                <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-md border ${t.type === 'income' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                                                    {t.type === 'income' ? 'Masuk' : 'Keluar'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-700 dark:text-gray-300 font-medium">{t.category ?? '-'}</td>
                                            <td className="px-6 py-4 text-right font-black">
                                                <span className={t.type === 'income' ? 'text-emerald-400' : 'text-red-400'}>
                                                    {t.type === 'income' ? '+' : '-'}{fmtCur(t.amount)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-400 dark:text-gray-500 text-xs italic truncate max-w-xs">{t.description ?? '-'}</td>
                                        </tr>
                                    )) : (
                                        <tr><td colSpan={5} className="text-center py-20 text-gray-600 font-medium italic">Data transaksi tidak ditemukan</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Tab: Sales */}
                {activeTab === 'sales' && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30 text-[11px] uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                    <th className="text-left px-6 py-4 font-black">Invoice</th>
                                    <th className="text-left px-6 py-4 font-black">Tanggal</th>
                                    <th className="text-left px-6 py-4 font-black">Kasir</th>
                                    <th className="text-right px-6 py-4 font-black">Total</th>
                                    <th className="text-right px-6 py-4 font-black">Kembalian</th>
                                    <th className="text-left px-6 py-4 font-black">Rincian Item</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800/50">
                                {sales.data?.length > 0 ? sales.data.map(s => (
                                    <tr key={s.id} className="hover:bg-gray-50 dark:bg-gray-800/30 transition-colors">
                                        <td className="px-6 py-4 font-bold text-violet-400 font-mono text-xs">{s.invoice_no}</td>
                                        <td className="px-6 py-4 text-gray-500 dark:text-gray-400 text-xs">{fmtDate(s.created_at)}</td>
                                        <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{s.user?.name ?? '-'}</td>
                                        <td className="px-6 py-4 text-right font-black text-gray-900 dark:text-white">{fmtCur(s.total)}</td>
                                        <td className="px-6 py-4 text-right text-emerald-400 font-bold">{fmtCur(s.change)}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-1">
                                                {s.items?.slice(0, 2).map((item, i) => (
                                                    <span key={i} className="bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded text-[10px]">
                                                        {item.product?.name} ({item.qty})
                                                    </span>
                                                ))}
                                                {s.items?.length > 2 && <span className="text-[10px] text-gray-600 self-center">+{s.items.length - 2} lainnya</span>}
                                            </div>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={6} className="text-center py-20 text-gray-600 italic font-medium">Belum ada riwayat penjualan</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination Footer */}
                <div className="p-6 bg-white dark:bg-gray-900/80 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between">
                     <p className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-widest">
                        Total Data: {activeTab === 'cashflow' ? transactions.total : sales.total}
                     </p>
                     <div className="flex gap-1">
                        {(activeTab === 'cashflow' ? transactions : sales).links?.map((link, i) => (
                            <button key={i} onClick={() => link.url && router.visit(link.url)} disabled={!link.url}
                                className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${link.active ? 'bg-violet-600 text-gray-900 dark:text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:text-white disabled:opacity-20'}`}
                                dangerouslySetInnerHTML={{ __html: link.label }} />
                        ))}
                     </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}