import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    History, ArrowUpCircle, ArrowDownCircle, RefreshCw,
    Search, Filter, Plus, Minus, Check, Package, X, Download
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n ?? 0);

const fmtDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    const pad = (n) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} WIB`;
};

const Badge = ({ type }) => {
    const map = {
        in:     { label: 'Masuk',       color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
        out:    { label: 'Keluar',      color: 'bg-red-500/15 text-red-400 border-red-500/30' },
        adjust: { label: 'Penyesuaian', color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
    };
    const { label, color } = map[type] ?? { label: type, color: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300' };
    return <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${color}`}>{label}</span>;
};

export default function HistoryIndex({ histories, products, filters }) {
    const { flash } = usePage().props;
    const [showAdjust, setShowAdjust] = useState(false);
    const [filterType, setFilterType] = useState(filters?.type ?? '');
    const [filterProduct, setFilterProduct] = useState(filters?.product_id ?? '');
    const [startDate, setStartDate] = useState(filters?.start_date ?? '');
    const [endDate, setEndDate] = useState(filters?.end_date ?? '');

    const form = useForm({
        product_id: '',
        qty: 0,
        notes: '',
    });

    const applyFilter = () => {
        router.get('/history', {
            type: filterType,
            product_id: filterProduct,
            start_date: startDate,
            end_date: endDate,
        }, { preserveState: true });
    };

    const buildExportUrl = (baseUrl, params) => {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== '' && value !== 'all') {
                query.append(key, value);
            }
        });
        const qs = query.toString();
        return qs ? `${baseUrl}?${qs}` : baseUrl;
    };

    const printUrl = buildExportUrl('/history/print', {
        type: filterType,
        product_id: filterProduct,
        start_date: startDate,
        end_date: endDate,
    });

    const handleAdjust = (e) => {
        e.preventDefault();
        form.post('/history/adjust', {
            onSuccess: () => { setShowAdjust(false); form.reset(); },
        });
    };

    return (
        <AuthenticatedLayout title="Histori Stok">
            <Head title="Histori Stok" />

            {flash?.success && (
                <div className="mb-4 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                    <Check size={16} /> {flash.success}
                </div>
            )}

            {/* Header Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <h2 className="text-gray-500 dark:text-gray-400 text-sm">Log pergerakan stok semua produk</h2>
                <div className="flex gap-2">
                    <a href={printUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-600 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-colors">
                        <Download size={14} /> Cetak Riwayat
                    </a>
                    <button onClick={() => setShowAdjust(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-colors">
                        <RefreshCw size={14} /> Stok Opname
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mb-5 p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl">
                <div className="flex items-center gap-2">
                    <Filter size={14} className="text-gray-500 dark:text-gray-400" />
                    <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">Filter:</span>
                </div>
                <select value={filterType} onChange={e => setFilterType(e.target.value)}
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                    <option value="">Semua Tipe</option>
                    <option value="in">Masuk</option>
                    <option value="out">Keluar</option>
                    <option value="adjust">Penyesuaian</option>
                </select>
                <select value={filterProduct} onChange={e => setFilterProduct(e.target.value)}
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 max-w-[200px]">
                    <option value="">Semua Produk</option>
                    {products?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                <span className="text-gray-400 dark:text-gray-500 text-sm">—</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                    className="bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                <button onClick={applyFilter}
                    className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-colors">
                    Terapkan
                </button>
                <button onClick={() => { setFilterType(''); setFilterProduct(''); setStartDate(''); setEndDate(''); router.get('/history'); }}
                    className="px-4 py-1.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-sm rounded-xl transition-colors">
                    Reset
                </button>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Tanggal</th>
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Produk</th>
                                <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Tipe</th>
                                <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Perubahan</th>
                                <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Stok Sebelum</th>
                                <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Stok Setelah</th>
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Keterangan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {histories.data?.length > 0 ? histories.data.map(h => (
                                <tr key={h.id} className="border-b border-gray-200 dark:border-gray-800/50 hover:bg-gray-50 dark:bg-gray-800/30 transition-colors">
                                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{fmtDate(h.created_at)}</td>
                                    <td className="px-4 py-3">
                                        <p className="text-gray-900 dark:text-white font-medium text-sm">{h.product?.name ?? '-'}</p>
                                        <p className="text-gray-400 dark:text-gray-500 text-xs">{h.product?.category?.name ?? ''}</p>
                                    </td>
                                    <td className="px-4 py-3 text-center"><Badge type={h.type} /></td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`font-bold text-sm ${h.qty_change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {h.qty_change > 0 ? '+' : (h.qty_change < 0 ? '-' : '')}{h.formatted_qty_change_abs}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center text-gray-500 dark:text-gray-400">{h.formatted_qty_before}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`font-semibold ${h.qty_after <= 5 ? 'text-red-400' : 'text-gray-900 dark:text-white'}`}>{h.formatted_qty_after}</span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs max-w-[200px] truncate">{h.notes ?? '-'}</td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={7} className="text-center py-16 text-gray-400 dark:text-gray-500">
                                        <History size={32} className="mx-auto mb-2 opacity-40" />
                                        Belum ada histori stok
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {histories.last_page > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-800">
                        <p className="text-xs text-gray-400 dark:text-gray-500">Hal {histories.current_page} dari {histories.last_page} • {histories.total} record</p>
                        <div className="flex gap-1">
                            {histories.links?.map((link, i) => (
                                <button key={i} onClick={() => link.url && router.visit(link.url)} disabled={!link.url}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${link.active ? 'bg-violet-600 text-gray-900 dark:text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:bg-gray-700 disabled:opacity-40'}`}
                                    dangerouslySetInnerHTML={{ __html: link.label }} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Adjust Modal */}
            {showAdjust && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/50 dark:bg-black/70 backdrop-blur-sm" onClick={() => setShowAdjust(false)} />
                    <div className="relative bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-2xl w-full max-w-md shadow-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-gray-900 dark:text-white font-semibold">Stok Opname / Penyesuaian Manual</h3>
                            <button onClick={() => setShowAdjust(false)} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:text-white"><X size={18} /></button>
                        </div>
                        <form onSubmit={handleAdjust} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Produk *</label>
                                <select value={form.data.product_id} onChange={e => form.setData('product_id', e.target.value)} required
                                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
                                    <option value="">-- Pilih Produk --</option>
                                    {products?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                                {form.errors.product_id && <p className="text-red-400 text-xs mt-1">{form.errors.product_id}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Jumlah Penyesuaian * <span className="text-gray-400 dark:text-gray-500 text-xs">(gunakan nilai negatif untuk pengurangan)</span>
                                </label>
                                <input type="number" value={form.data.qty} onChange={e => form.setData('qty', parseInt(e.target.value))}
                                    required placeholder="Contoh: +10 atau -5"
                                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                                {form.errors.qty && <p className="text-red-400 text-xs mt-1">{form.errors.qty}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Alasan / Keterangan *</label>
                                <textarea rows={3} value={form.data.notes} onChange={e => form.setData('notes', e.target.value)}
                                    required placeholder="Contoh: Barang rusak, selisih stok opname, dll"
                                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none placeholder-gray-500" />
                                {form.errors.notes && <p className="text-red-400 text-xs mt-1">{form.errors.notes}</p>}
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowAdjust(false)} className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium">Batal</button>
                                <button type="submit" disabled={form.processing} className="flex-1 px-4 py-2.5 bg-yellow-600 hover:bg-yellow-500 text-gray-900 dark:text-white rounded-xl text-sm font-semibold disabled:opacity-60">
                                    {form.processing ? 'Menyimpan...' : 'Simpan Penyesuaian'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
