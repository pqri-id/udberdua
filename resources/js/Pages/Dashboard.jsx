import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    TrendingUp, TrendingDown, Package, DollarSign, BarChart2,
    AlertTriangle, ArrowUpRight, Calendar, RefreshCw, ShoppingBag
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS, CategoryScale, LinearScale, PointElement,
    LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const fmt = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n ?? 0);

const StatCard = ({ label, value, icon: Icon, color }) => (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-start gap-4 hover:border-gray-300 dark:border-gray-700 transition-all duration-200">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
            <Icon size={22} className="text-gray-900 dark:text-white" />
        </div>
        <div className="flex-1 min-w-0">
            <p className="text-gray-500 dark:text-gray-400 text-xs font-medium mb-1">{label}</p>
            <p className="text-gray-900 dark:text-white font-bold text-lg leading-tight truncate">{value}</p>
        </div>
    </div>
);

export default function Dashboard({ stats, chart, low_stock_products, top_profitable, recent_sales, filters }) {
    const [startDate, setStartDate] = useState(filters?.start_date ?? '');
    const [endDate, setEndDate] = useState(filters?.end_date ?? '');

    const applyFilter = () => router.get('/dashboard', { start_date: startDate, end_date: endDate }, { preserveState: true });
    const resetFilter = () => {
        const today = new Date().toISOString().split('T')[0];
        router.get('/dashboard', { start_date: today, end_date: today });
    };

    const getChartTitle = () => {
        if (chart?.is_hourly) return 'Penjualan Per Jam (Hari Ini)';
        if (chart?.is_monthly) return 'Penjualan Bulanan';
        return 'Penjualan Harian';
    };

    const salesChart = {
        labels: chart?.labels ?? [],
        datasets: [{
            label: 'Total Penjualan',
            data: chart?.data ?? [],
            borderColor: '#8b5cf6',
            backgroundColor: (context) => {
                const gradient = context.chart.ctx.createLinearGradient(0, 0, 0, 300);
                gradient.addColorStop(0, 'rgba(139, 92, 246, 0.3)');
                gradient.addColorStop(1, 'rgba(139, 92, 246, 0)');
                return gradient;
            },
            fill: true, tension: 0.4, pointBackgroundColor: '#8b5cf6', pointRadius: 4, borderWidth: 3,
        }],
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#111827',
                padding: 12,
                cornerRadius: 12,
                displayColors: false,
                callbacks: {
                    title: (ctx) => {
                        const val = ctx[0].label;
                        if (chart?.is_hourly) return `Jam ${val}`;
                        if (chart?.is_monthly) return val;
                        return `Tanggal ${val}`;
                    },
                    label: (ctx) => ' ' + fmt(ctx.raw),
                }
            }
        },
        scales: {
            x: { 
                ticks: { color: '#6b7280', font: { size: 11 }, maxTicksLimit: chart?.is_hourly ? 12 : 15 }, 
                grid: { display: false } 
            },
            y: { 
                beginAtZero: true, 
                ticks: { color: '#6b7280', font: { size: 11 }, callback: (v) => v >= 1000 ? (v / 1000) + 'rb' : v }, 
                grid: { color: 'rgba(31, 41, 55, 0.5)' } 
            },
        },
    };

    return (
        <AuthenticatedLayout title="Dashboard">
            <Head title="Dashboard" />

            <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-3 py-2">
                    <Calendar size={15} className="text-gray-500 dark:text-gray-400" />
                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent text-gray-900 dark:text-white text-sm outline-none w-32 [color-scheme:dark]" />
                    <span className="text-gray-400 dark:text-gray-500">—</span>
                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent text-gray-900 dark:text-white text-sm outline-none w-32 [color-scheme:dark]" />
                </div>
                <button onClick={applyFilter} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-all">Filter</button>
                <button onClick={resetFilter} className="px-4 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-xl flex items-center gap-2"><RefreshCw size={14} /> Reset</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatCard label="Total Penjualan" value={fmt(stats?.total_sales)} icon={TrendingUp} color="bg-violet-600" />
                <StatCard label="Laba Bersih" value={fmt(stats?.net_profit)} icon={TrendingUp} color="bg-emerald-600" />
                <StatCard label="Total Produk" value={`${stats?.total_products} item`} icon={Package} color="bg-indigo-500" />
                <StatCard label="Nilai Stok" value={fmt(stats?.total_stock_value)} icon={DollarSign} color="bg-amber-600" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
                <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h3 className="text-gray-900 dark:text-white font-semibold flex items-center gap-2 mb-6">
                        <BarChart2 size={18} className="text-violet-400" /> {getChartTitle()}
                    </h3>
                    <div className="h-72">
                        {chart?.data?.length > 0 ? <Line data={salesChart} options={chartOptions} /> : <div className="h-full flex items-center justify-center text-gray-400 dark:text-gray-500">Belum ada data</div>}
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col">
                    <h3 className="text-gray-900 dark:text-white font-semibold mb-6 flex items-center gap-2"><AlertTriangle size={18} className="text-amber-400" /> Stok Mau Habis</h3>
                    <div className="flex-1 space-y-3 overflow-y-auto max-h-[280px]">
                        {low_stock_products.map((p) => (
                            <div key={p.id} className="flex justify-between p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/20">
                                <div><p className="text-sm text-gray-800 dark:text-gray-200 font-medium">{p.name}</p><p className="text-xs text-gray-400 dark:text-gray-500">{fmt(p.sell_price)}</p></div>
                                <p className={`text-sm font-bold ${p.stock <= 2 ? 'text-red-400' : 'text-amber-400'}`}>{p.stock} sisa</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h3 className="text-gray-900 dark:text-white font-semibold mb-6">🏆 Top 5 Keuntungan</h3>
                    <div className="space-y-4">
                        {top_profitable.map((item, i) => (
                            <div key={i} className="flex justify-between items-center group">
                                <div className="flex gap-4">
                                    <div className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center text-xs font-bold text-gray-500 dark:text-gray-400">{i+1}</div>
                                    <div><p className="text-sm text-gray-800 dark:text-gray-200">{item.name}</p><p className="text-xs text-gray-400 dark:text-gray-500">{item.total_qty} terjual</p></div>
                                </div>
                                <p className="text-emerald-400 text-sm font-bold">{fmt(item.profit)}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
                    <h3 className="text-gray-900 dark:text-white font-semibold mb-6">🕐 Transaksi Terbaru</h3>
                    <div className="space-y-3">
                        {recent_sales.map((sale) => (
                            <div key={sale.id} className="flex justify-between p-3 rounded-xl hover:bg-gray-50 dark:bg-gray-800/50">
                                <div><p className="text-sm text-gray-800 dark:text-gray-200 font-bold">{sale.invoice_no}</p><p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase">{sale.date} • {sale.cashier}</p></div>
                                <div className="text-right"><p className="text-violet-400 font-black text-sm">{fmt(sale.total)}</p><p className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">{sale.items_count} ITEMS</p></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}