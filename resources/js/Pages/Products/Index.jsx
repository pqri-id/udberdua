import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Plus, Search, Edit2, Trash2, Upload, X, Package,
    ChevronLeft, ChevronRight, Tag, Ruler, ImageIcon, AlertCircle,
    Check, FileSpreadsheet, Scale, Layers
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n ?? 0);

const Modal = ({ show, onClose, title, children }) => {
    if (!show) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-gray-900/50 dark:bg-black/70 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                    <h2 className="text-gray-900 dark:text-white font-semibold text-lg">{title}</h2>
                    <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"><X size={20} /></button>
                </div>
                <div className="overflow-y-auto p-6 flex-1">{children}</div>
            </div>
        </div>
    );
};

const Input = ({ label, error, ...props }) => (
    <div>
        {label && <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>}
        <input className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm transition-all" {...props} />
        {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
);

const Select = ({ label, error, children, ...props }) => (
    <div>
        {label && <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>}
        <select className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm transition-all" {...props}>
            {children}
        </select>
        {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
);

/** Stock badge with color coding based on unit type */
const StockBadge = ({ product }) => {
    const stock = parseFloat(product.stock);
    const formatted = product.formatted_stock || `${stock} ${product.satuan?.name ?? 'pcs'}`;
    
    const satuanType = product.satuan?.unit_type ?? 'piece';
    let colorClass = 'text-emerald-400';
    
    if (satuanType === 'mass') {
        if (stock < 250) colorClass = 'text-red-400';
        else if (stock < 1000) colorClass = 'text-yellow-400';
    } else if (satuanType === 'volume') {
        if (stock < 250) colorClass = 'text-red-400';
        else if (stock < 1000) colorClass = 'text-yellow-400';
    } else if (satuanType === 'length') {
        if (stock < 25) colorClass = 'text-red-400';
        else if (stock < 100) colorClass = 'text-yellow-400';
    } else {
        if (stock <= 5) colorClass = 'text-red-400';
        else if (stock <= 20) colorClass = 'text-yellow-400';
    }

    return (
        <span className={`font-bold ${colorClass}`}>
            {formatted}
        </span>
    );
};

export default function ProductsIndex({ products, categories, satuans, filters }) {
    const { auth, flash } = usePage().props;
    const isAdmin = auth.user?.role?.name === 'Admin';
    const [showModal, setShowModal] = useState(false);
    const [editProduct, setEditProduct] = useState(null);
    const [showImport, setShowImport] = useState(false);
    const [search, setSearch] = useState(filters?.search ?? '');
    const [preview, setPreview] = useState(null);
    const [fractionMode, setFractionMode] = useState('auto');

    const form = useForm({
        name: '', barcode: '', category_id: '', satuan_id: '',
        description: '', cost_price: '', sell_price: '', photo: null,
        units: [],
    });

    const importForm = useForm({ file: null });

    const openCreate = () => {
        form.reset();
        form.setData('units', []);
        setPreview(null);
        setEditProduct(null);
        setFractionMode('auto');
        setShowModal(true);
    };

    const openEdit = (product) => {
        setEditProduct(product);
        form.setData({
            name: product.name ?? '',
            barcode: product.barcode ?? '',
            category_id: product.category_id ?? '',
            satuan_id: product.satuan_id ?? '',
            description: product.description ?? '',
            cost_price: product.cost_price ?? '',
            sell_price: product.sell_price ?? '',
            photo: null,
            units: product.units || [],
        });
        setPreview(product.photo ? `/storage/${product.photo}` : null);
        
        const hasFractionOverrides = (product.units || []).some(u => parseFloat(u.conversion_value) < 1);
        setFractionMode(hasFractionOverrides ? 'manual' : 'auto');
        
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        
        form.transform((data) => {
            let filteredUnits = data.units || [];
            if (selectedSatuanType !== 'piece' && fractionMode === 'auto') {
                filteredUnits = filteredUnits.filter(u => parseFloat(u.conversion_value) >= 1);
            }
            return {
                ...data,
                units: filteredUnits,
            };
        });

        if (editProduct) {
            form.post(`/products/${editProduct.id}?_method=PUT`, {
                forceFormData: true,
                onSuccess: () => { setShowModal(false); form.reset(); },
            });
        } else {
            form.post('/products', {
                forceFormData: true,
                onSuccess: () => { setShowModal(false); form.reset(); },
            });
        }
    };

    const handleDelete = (product) => {
        if (confirm(`Nonaktifkan produk "${product.name}"?`)) {
            router.delete(`/products/${product.id}`);
        }
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files[0];
        form.setData('photo', file);
        if (file) setPreview(URL.createObjectURL(file));
    };

    const handleImport = (e) => {
        e.preventDefault();
        importForm.post('/products/import', {
            forceFormData: true,
            onSuccess: () => { setShowImport(false); importForm.reset(); },
        });
    };

    const applySearch = (e) => {
        e.preventDefault();
        router.get('/products', { search }, { preserveState: true });
    };

    // Get selected satuan info
    const selectedSatuan = satuans?.find(s => s.id == form.data.satuan_id);
    const selectedSatuanType = selectedSatuan?.unit_type ?? 'piece';

    const addUnit = () => {
        form.setData('units', [...form.data.units, { unit_name: '', conversion_value: '', sell_price: '', is_base: false }]);
    };

    const updateUnit = (index, field, value) => {
        const newUnits = [...form.data.units];
        newUnits[index][field] = value;
        form.setData('units', newUnits);
    };

    const removeUnit = (index) => {
        const newUnits = [...form.data.units];
        newUnits.splice(index, 1);
        form.setData('units', newUnits);
    };

    const getFractionsForType = (type) => {
        if (type === 'mass') return [
            { label: '½ Kg', value: 0.5 },
            { label: '¼ Kg', value: 0.25 },
            { label: '1 Ons (100g)', value: 0.1 },
            { label: 'Per Gram', value: 0.001 },
        ];
        if (type === 'volume') return [
            { label: '½ Liter', value: 0.5 },
            { label: '¼ Liter', value: 0.25 },
            { label: 'Per Ml', value: 0.001 },
        ];
        if (type === 'length') return [
            { label: '½ Meter', value: 0.5 },
            { label: '¼ Meter', value: 0.25 },
            { label: 'Per Cm', value: 0.01 },
        ];
        return [];
    };

    // Helper to show satuan type badge
    const satuanTypeBadge = (type) => {
        const styles = {
            mass: { bg: 'bg-orange-500/10 text-orange-400 border-orange-500/20', icon: <Scale size={10} />, label: 'Timbangan' },
            volume: { bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: <Layers size={10} />, label: 'Volume' },
            length: { bg: 'bg-green-500/10 text-green-400 border-green-500/20', icon: <Ruler size={10} />, label: 'Panjang' },
            piece: { bg: 'bg-gray-500/10 text-gray-400 border-gray-500/20', icon: <Package size={10} />, label: 'Satuan' },
        };
        const s = styles[type] || styles.piece;
        return (
            <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md border ${s.bg}`}>
                {s.icon} {s.label}
            </span>
        );
    };

    return (
        <AuthenticatedLayout title="Manajemen Produk">
            <Head title="Produk" />

            {flash?.success && (
                <div className="mb-4 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                    <Check size={16} /> {flash.success}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <form onSubmit={applySearch} className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-3 py-2 flex-1 max-w-sm">
                    <Search size={15} className="text-gray-500 dark:text-gray-400" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari produk..."
                        className="bg-transparent text-gray-900 dark:text-white text-sm outline-none flex-1 placeholder-gray-500" />
                </form>
                <div className="flex gap-2">
                    {isAdmin && (
                        <>
                            <button onClick={() => setShowImport(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl transition-colors">
                                <FileSpreadsheet size={15} /> Import Excel
                            </button>
                            <button onClick={openCreate}
                                className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-xl transition-colors shadow-lg shadow-violet-600/20">
                                <Plus size={15} /> Tambah Produk
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Produk</th>
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Kategori</th>
                                {isAdmin && <th className="text-right px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Harga Modal</th>}
                                <th className="text-right px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Harga Jual</th>
                                <th className="text-right px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Stok</th>
                                {isAdmin && <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Aksi</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {products.data?.length > 0 ? products.data.map(p => (
                                <tr key={p.id} className="border-b border-gray-200 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            {p.photo
                                                ? <img src={`/storage/${p.photo}`} alt={p.name} className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
                                                : <div className="w-9 h-9 rounded-lg bg-gray-50 dark:bg-gray-800 flex items-center justify-center flex-shrink-0"><Package size={16} className="text-gray-400 dark:text-gray-500" /></div>
                                            }
                                            <div>
                                                <p className="text-gray-900 dark:text-white font-medium">{p.name}</p>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                    {p.barcode && <span className="text-gray-400 dark:text-gray-500 text-xs">{p.barcode}</span>}
                                                    {p.satuan && satuanTypeBadge(p.satuan.unit_type)}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="inline-flex items-center gap-1 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs px-2 py-0.5 rounded-lg">
                                            <Tag size={10} /> {p.category?.name ?? '-'}
                                        </span>
                                    </td>
                                    {isAdmin && <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">Rp {fmt(p.cost_price)}</td>}
                                    <td className="px-4 py-3 text-right text-violet-400 font-medium">Rp {fmt(p.sell_price)}</td>
                                    <td className="px-4 py-3 text-right">
                                        <StockBadge product={p} />
                                    </td>
                                    {isAdmin && (
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-2">
                                                <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-violet-600 text-gray-500 dark:text-gray-400 hover:text-white transition-all">
                                                    <Edit2 size={14} />
                                                </button>
                                                <button onClick={() => handleDelete(p)} className="p-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 hover:bg-red-500 text-gray-500 dark:text-gray-400 hover:text-white transition-all">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={6} className="text-center py-16 text-gray-400 dark:text-gray-500">
                                        <Package size={32} className="mx-auto mb-2 opacity-40" />
                                        Belum ada produk
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {products.last_page > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-800">
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                            Menampilkan {products.from}–{products.to} dari {products.total} produk
                        </p>
                        <div className="flex items-center gap-1">
                            {products.links?.map((link, i) => (
                                <button key={i} onClick={() => link.url && router.visit(link.url)} disabled={!link.url}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${link.active ? 'bg-violet-600 text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40'}`}
                                    dangerouslySetInnerHTML={{ __html: link.label }} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Add/Edit Modal */}
            <Modal show={showModal} onClose={() => setShowModal(false)} title={editProduct ? 'Edit Produk' : 'Tambah Produk Baru'}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <Input label="Nama Produk *" value={form.data.name} onChange={e => form.setData('name', e.target.value)} placeholder="Nama produk" error={form.errors.name} required />
                        </div>
                        <Input label="Barcode" value={form.data.barcode} onChange={e => form.setData('barcode', e.target.value)} placeholder="Barcode (opsional)" error={form.errors.barcode} />
                        <Select label="Kategori" value={form.data.category_id} onChange={e => form.setData('category_id', e.target.value)} error={form.errors.category_id}>
                            <option value="">-- Pilih Kategori --</option>
                            {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </Select>
                        <Select label="Satuan Dasar *" value={form.data.satuan_id} onChange={e => form.setData('satuan_id', e.target.value)} error={form.errors.satuan_id} required>
                            <option value="">-- Pilih Satuan --</option>
                            {satuans?.map(s => (
                                <option key={s.id} value={s.id}>
                                    {s.name} {s.unit_type !== 'piece' ? `(${s.unit_type})` : ''}
                                </option>
                            ))}
                        </Select>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipe Satuan</label>
                            <div className="flex items-center gap-2 h-[42px]">
                                {selectedSatuan ? (
                                    <div className="flex items-center gap-2">
                                        {satuanTypeBadge(selectedSatuanType)}
                                        <span className="text-xs text-gray-500">
                                            {selectedSatuanType === 'mass' && '→ Stok disimpan dalam gram'}
                                            {selectedSatuanType === 'volume' && '→ Stok disimpan dalam ml'}
                                            {selectedSatuanType === 'length' && '→ Stok disimpan dalam cm'}
                                            {selectedSatuanType === 'piece' && '→ Stok disimpan dalam pcs'}
                                        </span>
                                    </div>
                                ) : (
                                    <span className="text-xs text-gray-500">Pilih satuan terlebih dahulu</span>
                                )}
                            </div>
                        </div>
                        <Input label="Harga Modal (Rp) *" type="number" value={form.data.cost_price} onChange={e => form.setData('cost_price', e.target.value)} placeholder="0" error={form.errors.cost_price} required min="0" />
                        <Input label="Harga Jual (Rp) *" type="number" value={form.data.sell_price} onChange={e => form.setData('sell_price', e.target.value)} placeholder="0" error={form.errors.sell_price} required min="0" />
                        
                        {/* Price info hint for fractional units */}
                        {selectedSatuanType !== 'piece' && (
                            <div className="col-span-2 bg-blue-500/5 border border-blue-500/20 rounded-xl p-3">
                                <p className="text-xs text-blue-400 flex items-center gap-1.5">
                                    <AlertCircle size={12} />
                                    <span>
                                        <strong>Info:</strong> Harga modal & jual di atas adalah harga per{' '}
                                        <strong>{selectedSatuan?.name}</strong>.
                                        {selectedSatuanType === 'mass' && ' Contoh: jika harga per Kg = Rp 15.000, maka ½kg = Rp 7.500, ¼kg = Rp 3.750.'}
                                        {selectedSatuanType === 'volume' && ' Contoh: jika harga per Liter = Rp 12.000, maka ½L = Rp 6.000.'}
                                        {selectedSatuanType === 'length' && ' Contoh: jika harga per Meter = Rp 20.000, maka ½m = Rp 10.000.'}
                                        {' '}Harga pecahan akan otomatis dihitung secara proporsional.
                                    </span>
                                </p>
                            </div>
                        )}

                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deskripsi</label>
                            <textarea rows={2} value={form.data.description} onChange={e => form.setData('description', e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm resize-none" placeholder="Deskripsi produk" />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Foto Produk</label>
                            <div className="flex items-center gap-4">
                                {preview
                                    ? <img src={preview} alt="Preview" className="w-16 h-16 rounded-xl object-cover border border-gray-300 dark:border-gray-700" />
                                    : <div className="w-16 h-16 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 flex items-center justify-center"><ImageIcon size={20} className="text-gray-400 dark:text-gray-500" /></div>
                                }
                                <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm rounded-xl transition-colors">
                                    <Upload size={14} /> Upload Foto
                                    <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                                </label>
                            </div>
                        </div>

                        {/* Multi Units Section - ALL satuan types including mass/volume/length */}
                        {selectedSatuan && (
                            <div className="col-span-2 border-t border-gray-200 dark:border-gray-800 pt-4 mt-2">
                                <div className="flex items-center justify-between mb-2">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-900 dark:text-white">Satuan Tambahan / Grosir (Opsional)</label>
                                        {selectedSatuanType === 'piece' && (
                                            <p className="text-xs text-gray-500 mt-0.5">Tambahkan satuan besar seperti Dus, Renteng, Pack, dll.</p>
                                        )}
                                        {selectedSatuanType !== 'piece' && (
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                Tambahkan satuan kemasan besar seperti Karung, Sak, dll.
                                                Isi = jumlah {selectedSatuan.name} per kemasan.
                                                <span className="text-orange-400 ml-1 font-medium">
                                                    Contoh: 1 Karung Gula = 50 {selectedSatuan.name}
                                                </span>
                                            </p>
                                        )}
                                    </div>
                                    <button type="button" onClick={addUnit} className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:underline flex-shrink-0 ml-3">
                                        <Plus size={14} /> Tambah Satuan
                                    </button>
                                </div>
                                <div className="space-y-3">
                                    {form.data.units
                                        // Show all units EXCEPT fractions (< 1). Empty string = new unit being filled in, always show.
                                        .filter(u => u.conversion_value === '' || u.conversion_value === null || parseFloat(u.conversion_value) >= 1)
                                        .map((u, i) => {
                                            const origIdx = form.data.units.indexOf(u);
                                            const baseLabel = selectedSatuanType === 'piece' ? selectedSatuan.name || 'pcs' : selectedSatuan.name;
                                            return (
                                                <div key={origIdx} className="flex items-end gap-2 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                                                    <div className="flex-1">
                                                        <Input
                                                            label="Nama Satuan *"
                                                            value={u.unit_name}
                                                            onChange={e => updateUnit(origIdx, 'unit_name', e.target.value)}
                                                            placeholder={selectedSatuanType !== 'piece' ? 'Karung / Sak / Bal' : 'Dus / Renteng / Pack'}
                                                        />
                                                    </div>
                                                    <div className="w-1/3">
                                                        <Input
                                                            label={`Isi (${baseLabel}) *`}
                                                            type="number" min="1" step="any"
                                                            value={u.conversion_value}
                                                            onChange={e => updateUnit(origIdx, 'conversion_value', e.target.value)}
                                                            placeholder={selectedSatuanType !== 'piece' ? '50' : '40'}
                                                        />
                                                    </div>
                                                    <div className="flex-1">
                                                        <Input
                                                            label="Harga Jual"
                                                            type="number" min="0"
                                                            value={u.sell_price}
                                                            onChange={e => updateUnit(origIdx, 'sell_price', e.target.value)}
                                                        />
                                                    </div>
                                                    <button type="button" onClick={() => removeUnit(origIdx)} className="p-2 mb-1 rounded-xl text-red-500 hover:bg-red-500 hover:text-white border border-red-500/30 transition-all">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            );
                                        })
                                    }
                                    {form.data.units.filter(u => u.conversion_value === '' || u.conversion_value === null || parseFloat(u.conversion_value) >= 1).length === 0 && (
                                        <p className="text-xs text-gray-500">
                                            {selectedSatuanType !== 'piece'
                                                ? `Tambahkan satuan kemasan besar seperti Karung, Sak, Bal, dll. Contoh: 1 Karung = 50 ${selectedSatuan.name}.`
                                                : 'Tambahkan satuan lain seperti Dus, Renteng, atau Pack. Contoh: 1 Dus = 40 Pcs.'}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Info & Overrides for non-piece types */}
                        {selectedSatuanType !== 'piece' && selectedSatuan && (
                            <div className="col-span-2 border-t border-gray-200 dark:border-gray-800 pt-4 mt-2">
                                <div className="bg-violet-500/5 border border-violet-500/20 rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-sm font-semibold text-violet-400 flex items-center gap-1.5">
                                            <Scale size={14} /> Mode Harga Pecahan Eceran
                                        </h4>
                                        <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
                                            <button type="button" onClick={() => setFractionMode('auto')}
                                                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${fractionMode === 'auto' ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                                                Otomatis
                                            </button>
                                            <button type="button" onClick={() => setFractionMode('manual')}
                                                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${fractionMode === 'manual' ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}>
                                                Manual
                                            </button>
                                        </div>
                                    </div>

                                    {fractionMode === 'auto' ? (
                                        <>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                                                Harga pecahan akan <strong>dihitung otomatis secara matematis</strong> berdasarkan Harga Jual Utama ({fmt(form.data.sell_price || 0)}). <br/>
                                                Pilih "Manual" jika Anda ingin menaikkan/menentukan harga eceran satu persatu.
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {getFractionsForType(selectedSatuanType).map(f => (
                                                    <span key={f.label} className="text-xs bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2 py-1 rounded-lg">
                                                        {f.label} <span className="opacity-60 ml-1 ml-0.5">(Rp {fmt(Math.round((form.data.sell_price || 0) * f.value))})</span>
                                                    </span>
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="space-y-3">
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                                                Tentukan harga jual khusus untuk masing-masing pecahan eceran di bawah ini. Kasir akan menggunakan harga ini secara absolut.
                                            </p>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {getFractionsForType(selectedSatuanType).map(f => {
                                                    const existingUnit = form.data.units.find(u => parseFloat(u.conversion_value) === f.value);
                                                    const currentPrice = existingUnit ? existingUnit.sell_price : Math.round((form.data.sell_price || 0) * f.value);
                                                    
                                                    const handlePriceChange = (val) => {
                                                        const newUnits = [...form.data.units];
                                                        const idx = newUnits.findIndex(u => parseFloat(u.conversion_value) === f.value);
                                                        if (idx >= 0) {
                                                            newUnits[idx].sell_price = val;
                                                        } else {
                                                            newUnits.push({ unit_name: f.label, conversion_value: f.value, sell_price: val, is_base: false });
                                                        }
                                                        form.setData('units', newUnits);
                                                    };

                                                    return (
                                                        <div key={f.label} className="flex items-center gap-2 bg-white dark:bg-gray-800 p-2 rounded-xl border border-gray-200 dark:border-gray-700">
                                                            <div className="w-24 text-xs font-semibold text-gray-700 dark:text-gray-300 pl-1 border-r border-gray-200 dark:border-gray-700">{f.label}</div>
                                                            <div className="text-[10px] text-gray-400 font-mono flex-shrink-0">x{f.value}</div>
                                                            <input type="number" value={currentPrice} onChange={e => handlePriceChange(e.target.value)} min="0" placeholder="Harga Jual"
                                                                className="flex-1 min-w-0 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1.5 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-violet-500 text-sm font-medium" />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium transition-colors">
                            Batal
                        </button>
                        <button type="submit" disabled={form.processing} className="flex-1 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60">
                            {form.processing ? 'Menyimpan...' : (editProduct ? 'Simpan Perubahan' : 'Tambah Produk')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Import Modal */}
            <Modal show={showImport} onClose={() => setShowImport(false)} title="Import Produk dari Excel">
                <div className="mb-4 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-1">
                    <p className="font-medium text-gray-700 dark:text-gray-300 mb-2">Format kolom Excel:</p>
                    <p><span className="text-violet-400 font-mono">A</span> — Nama Produk *</p>
                    <p><span className="text-violet-400 font-mono">B</span> — Barcode</p>
                    <p><span className="text-violet-400 font-mono">C</span> — Kategori</p>
                    <p><span className="text-violet-400 font-mono">D</span> — Satuan</p>
                    <p><span className="text-violet-400 font-mono">E</span> — Deskripsi</p>
                    <p><span className="text-violet-400 font-mono">F</span> — Harga Modal</p>
                    <p><span className="text-violet-400 font-mono">G</span> — Harga Jual</p>
                </div>
                <form onSubmit={handleImport} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">File Excel (.xlsx, .xls, .csv)</label>
                        <input type="file" accept=".xlsx,.xls,.csv"
                            onChange={e => importForm.setData('file', e.target.files[0])}
                            className="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-violet-600 file:text-white file:cursor-pointer hover:file:bg-violet-500" />
                        {importForm.errors.file && <p className="text-red-400 text-xs mt-1">{importForm.errors.file}</p>}
                    </div>
                    <div className="flex gap-3">
                        <button type="button" onClick={() => setShowImport(false)} className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium transition-colors">Batal</button>
                        <button type="submit" disabled={importForm.processing} className="flex-1 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60">
                            {importForm.processing ? 'Mengimpor...' : 'Import'}
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
