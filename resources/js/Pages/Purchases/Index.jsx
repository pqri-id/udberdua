import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Plus, Trash2, Search, ShoppingCart, Package,
    X, Check, ChevronDown, Calendar, Eye, Activity, Scale
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n ?? 0);
const fmtCur = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n ?? 0);

const fmtDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    const pad = (n) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} WIB`;
};

export default function PurchasesIndex({ purchases, products, filters }) {
    const { flash } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [showExpenseForm, setShowExpenseForm] = useState(false);
    const [searchProduct, setSearchProduct] = useState('');
    const [items, setItems] = useState([]);
    const [supplier, setSupplier] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    // Expense state
    const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
    const [expCategory, setExpCategory] = useState('Biaya Gaji');
    const [expAmount, setExpAmount] = useState('');
    const [expDesc, setExpDesc] = useState('');
    const [submittingExp, setSubmittingExp] = useState(false);

    const filteredProducts = products?.filter(p =>
        p.name.toLowerCase().includes(searchProduct.toLowerCase())
    ) ?? [];

    const addItem = (product) => {
        const existing = items.find(i => i.product_id === product.id && !i.selected_fraction && !i.product_unit_id);
        if (existing) {
            setItems(items.map(i => i.cart_id === existing.cart_id ? { ...i, qty: i.qty + 1 } : i));
        } else {
            setItems([...items, {
                cart_id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                product_id: product.id,
                product_name: product.name,
                satuan: product.satuan?.name ?? 'pcs',
                satuan_type: product.satuan_type || 'piece',
                satuan_conversion: product.satuan_conversion || 1,
                units: product.units || [],
                fractions: product.fractions || [],
                product_unit_id: null,
                selected_fraction: null, // single fraction for purchases
                qty: 1,
                base_cost: parseFloat(product.cost_price) || 0,
                unit_price: parseFloat(product.cost_price) || 0,
                formatted_stock: product.formatted_stock,
            }]);
        }
    };

    const removeItem = (cartId) => setItems(items.filter(i => i.cart_id !== cartId));

    const updateItem = (cartId, field, value) => {
        setItems(items.map(i => {
            if (i.cart_id !== cartId) return i;
            const updated = { ...i, [field]: value };
            if (field === 'product_unit_id') {
                if (!value || value === '') {
                    updated.unit_price = updated.base_cost;
                    updated.product_unit_id = null;
                } else {
                    const selUnit = updated.units.find(u => String(u.id) === String(value));
                    if (selUnit) {
                        updated.unit_price = updated.base_cost * parseFloat(selUnit.conversion_value);
                    }
                }
                updated.selected_fraction = null;
            }
            return updated;
        }));
    };

    const selectFraction = (productId, fraction) => {
        setItems(prev => {
            const existingIndex = prev.findIndex(i => i.product_id === productId && i.selected_fraction?.label === fraction.label);
            
            if (existingIndex >= 0) {
                return prev.filter((_, idx) => idx !== existingIndex);
            }
            
            const template = prev.find(i => i.product_id === productId);
            if (!template) return prev;
            
            const pricePerBase = template.base_cost / (template.satuan_conversion || 1);
            const newPrice = Math.round(pricePerBase * fraction.value);
            
            const blankIndex = prev.findIndex(i => i.product_id === productId && !i.selected_fraction && !i.product_unit_id);
            if (blankIndex >= 0) {
                return prev.map((i, idx) => idx === blankIndex ? {
                    ...i,
                    selected_fraction: fraction,
                    unit_price: newPrice,
                    product_unit_id: null,
                } : i);
            } else {
                return [...prev, {
                    ...template,
                    cart_id: Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                    selected_fraction: fraction,
                    unit_price: newPrice,
                    product_unit_id: null,
                    qty: 1
                }];
            }
        });
    };

    const total = items.reduce((sum, i) => sum + (parseFloat(i.qty) * parseFloat(i.unit_price || 0)), 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (items.length === 0) { setErrors({ items: 'Tambahkan minimal 1 item.' }); return; }
        setSubmitting(true);
        setErrors({});
        
        const payload = {
            supplier,
            date,
            notes,
            items: items.map(i => ({
                product_id: i.product_id,
                product_unit_id: i.product_unit_id || null,
                fraction_value: i.selected_fraction ? i.selected_fraction.value : null,
                fraction_label: i.selected_fraction ? i.selected_fraction.label : null,
                qty: i.qty,
                unit_price: i.unit_price,
            })),
        };

        router.post('/purchases', payload, {
            onSuccess: () => { setShowForm(false); setItems([]); setSupplier(''); setNotes(''); },
            onError: (errs) => setErrors(errs),
            onFinish: () => setSubmitting(false),
        });
    };

    const handleExpenseSubmit = async (e) => {
        e.preventDefault();
        if (!expAmount || expAmount <= 0) return;
        setSubmittingExp(true);
        router.post('/purchases/expenses', {
            date: expDate,
            category: expCategory,
            amount: expAmount,
            description: expDesc
        }, {
            onSuccess: () => {
                setShowExpenseForm(false);
                setExpAmount('');
                setExpDesc('');
            },
            onFinish: () => setSubmittingExp(false),
        });
    };

    return (
        <AuthenticatedLayout title="Daftar Pembelian">
            <Head title="Pembelian" />

            {flash?.success && (
                <div className="mb-4 flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl text-sm">
                    <Check size={16} /> {flash.success}
                </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 mb-6">
                <button onClick={() => { setShowForm(false); setShowExpenseForm(!showExpenseForm); }}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors shadow-lg ${showExpenseForm ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'}`}>
                    {showExpenseForm ? <X size={15} /> : <Activity size={15} />}
                    {showExpenseForm ? 'Batal' : 'Catat Biaya Operasional'}
                </button>
                <button onClick={() => { setShowExpenseForm(false); setShowForm(!showForm); }}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-colors shadow-lg ${showForm ? 'bg-violet-500/10 text-violet-400 border border-violet-500/30' : 'bg-violet-600 hover:bg-violet-500 text-white shadow-violet-600/20'}`}>
                    {showForm ? <X size={15} /> : <Plus size={15} />}
                    {showForm ? 'Batal' : 'Catat Pembelian Stock'}
                </button>
            </div>

            {/* Expense Form */}
            {showExpenseForm && (
                <div className="mb-6 bg-white dark:bg-gray-900 border border-rose-500/30 rounded-2xl overflow-hidden shadow-lg shadow-rose-900/10">
                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-rose-500/5">
                        <h3 className="text-rose-400 font-semibold flex items-center gap-2">
                            <Activity size={16} /> Form Biaya Operasional
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">Catat pengeluaran seperti listrik, gaji karyawan, bensin, dll.</p>
                    </div>
                    <div className="p-6">
                        <form onSubmit={handleExpenseSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tanggal Pengeluaran *</label>
                                    <input type="date" value={expDate} onChange={e => setExpDate(e.target.value)} required
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Kategori *</label>
                                    <select value={expCategory} onChange={e => setExpCategory(e.target.value)} required
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500">
                                        <option value="Biaya Gaji">Biaya Gaji Karyawan</option>
                                        <option value="Biaya Listrik & Air">Biaya Listrik & Air</option>
                                        <option value="Biaya Sewa Tempat">Biaya Sewa Tempat</option>
                                        <option value="Biaya Transportasi">Biaya Transportasi & Bensin</option>
                                        <option value="Biaya Konsumsi">Biaya Konsumsi</option>
                                        <option value="Biaya Lainnya">Biaya Lainnya (Lain-lain)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Nominal (Rp) *</label>
                                    <input type="number" min="1" value={expAmount} onChange={e => setExpAmount(e.target.value)} required placeholder="Contoh: 150000"
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 placeholder-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Keterangan</label>
                                    <input type="text" value={expDesc} onChange={e => setExpDesc(e.target.value)} placeholder="Contoh: Beli pulsa listrik"
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 placeholder-gray-500" />
                                </div>
                            </div>
                            <div className="flex gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                                <button type="button" onClick={() => setShowExpenseForm(false)} className="px-6 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium transition-colors">
                                    Batal
                                </button>
                                <button type="submit" disabled={submittingExp || !expAmount}
                                    className="flex-1 px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                                    <Check size={16} />
                                    {submittingExp ? 'Menyimpan...' : 'Simpan Biaya Operasional'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Purchase Form */}
            {showForm && (
                <div className="mb-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                        <h3 className="text-gray-900 dark:text-white font-semibold">Form Pembelian Barang</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">Pilih produk dan jumlah yang dibeli. Stok akan otomatis bertambah.</p>
                    </div>
                    <div className="p-6">
                        <form onSubmit={handleSubmit}>
                            {/* Info Row */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Pembelian *</label>
                                    <input type="date" value={date} onChange={e => setDate(e.target.value)} required
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Supplier</label>
                                    <input value={supplier} onChange={e => setSupplier(e.target.value)} placeholder="Nama supplier (opsional)"
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Catatan</label>
                                    <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Catatan (opsional)"
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder-gray-500" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {/* Product Search */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Cari & Tambah Produk</label>
                                    <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 mb-2">
                                        <Search size={14} className="text-gray-500 dark:text-gray-400" />
                                        <input value={searchProduct} onChange={e => setSearchProduct(e.target.value)}
                                            placeholder="Cari nama produk..."
                                            className="bg-transparent text-gray-900 dark:text-white text-sm outline-none flex-1 placeholder-gray-500" />
                                    </div>
                                    <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                                        {filteredProducts.slice(0, 20).map(p => (
                                            <button type="button" key={p.id} onClick={() => addItem(p)}
                                                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 hover:bg-violet-600/20 hover:border-violet-500/50 border border-transparent transition-all text-left">
                                                <div>
                                                    <p className="text-sm text-gray-900 dark:text-white font-medium">{p.name}</p>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">{p.category?.name ?? '-'} • Stok: {p.formatted_stock}</p>
                                                        {p.satuan_type !== 'piece' && <Scale size={8} className="text-orange-400" />}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-violet-400">{fmtCur(p.cost_price)}</p>
                                                    <Plus size={14} className="text-gray-500 dark:text-gray-400 ml-auto mt-0.5" />
                                                </div>
                                            </button>
                                        ))}
                                        {filteredProducts.length === 0 && (
                                            <div className="text-center py-8 text-gray-400 dark:text-gray-500 text-sm">Produk tidak ditemukan</div>
                                        )}
                                    </div>
                                </div>

                                {/* Item List */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Daftar Item Pembelian</label>
                                    {errors.items && <p className="text-red-400 text-xs mb-2">{errors.items}</p>}
                                    {items.length === 0 ? (
                                        <div className="h-32 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 text-sm border border-dashed border-gray-300 dark:border-gray-700 rounded-xl">
                                            <ShoppingCart size={24} className="mb-2 opacity-40" />
                                            Belum ada item dipilih
                                        </div>
                                    ) : (
                                        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                                            {items.map(item => (
                                                <div key={item.cart_id} className="bg-gray-50 dark:bg-gray-800/50 border border-gray-300 dark:border-gray-700 rounded-xl p-3">
                                                    <div className="flex items-start justify-between gap-2 mb-2">
                                                        <div>
                                                            <p className="text-sm text-gray-900 dark:text-white font-medium truncate">{item.product_name}</p>
                                                            {item.selected_fraction && (
                                                                <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] bg-orange-500/10 text-orange-400 border border-orange-500/20 px-1.5 py-0.5 rounded-md">
                                                                    <Scale size={8} /> {item.selected_fraction.label}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <button type="button" onClick={() => removeItem(item.cart_id)} className="text-gray-400 dark:text-gray-500 hover:text-red-400 flex-shrink-0">
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>

                                                    {/* Fraction chips for weighable products */}
                                                    {item.fractions?.length > 0 && (
                                                        <div className="mb-2">
                                                            <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wider font-medium mb-1">Pilih Satuan Pembelian</p>
                                                            <div className="flex flex-wrap gap-1">
                                                                {item.fractions.map((f, idx) => {
                                                                    const isActive = items.some(c => c.product_id === item.product_id && c.selected_fraction?.label === f.label);
                                                                    const pricePerBase = item.base_cost / (item.satuan_conversion || 1);
                                                                    const fPrice = Math.round(pricePerBase * f.value);
                                                                    return (
                                                                        <button
                                                                            key={idx}
                                                                            type="button"
                                                                            onClick={() => selectFraction(item.product_id, f)}
                                                                            className={`text-[11px] px-2 py-1 rounded-lg border transition-all font-medium ${
                                                                                isActive
                                                                                    ? 'bg-violet-600 border-violet-600 text-white shadow-sm shadow-violet-600/30'
                                                                                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-violet-500 hover:text-violet-400'
                                                                            }`}
                                                                        >
                                                                            {f.label}
                                                                            <span className="ml-1 opacity-60">{fmtCur(fPrice)}</span>
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div>
                                                            <label className="text-xs text-gray-500 dark:text-gray-400">
                                                                {item.satuan_type === 'piece' ? 'Satuan' : 'Unit'}
                                                            </label>
                                                            {item.satuan_type === 'piece' && item.units?.length > 0 ? (
                                                                <select value={item.product_unit_id || ''} onChange={e => updateItem(item.cart_id, 'product_unit_id', e.target.value || null)}
                                                                    className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-400 dark:border-gray-600 rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-1 focus:ring-violet-500">
                                                                    <option value="">{item.satuan} (Dasar)</option>
                                                                    {item.units.map(u => (
                                                                        <option key={u.id} value={u.id}>
                                                                            {u.unit_name} ({u.conversion_value} pcs)
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            ) : (
                                                                <div className="text-sm text-gray-700 dark:text-gray-300 py-1.5">
                                                                    {item.selected_fraction ? item.selected_fraction.label : item.satuan}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-gray-500 dark:text-gray-400">Qty</label>
                                                            <input type="number" min="0.01" step="any" value={item.qty}
                                                                onChange={e => updateItem(item.cart_id, 'qty', parseFloat(e.target.value) || 1)}
                                                                className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-400 dark:border-gray-600 rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-1 focus:ring-violet-500" />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-gray-500 dark:text-gray-400">Harga Beli</label>
                                                            <input type="number" min="0" value={item.unit_price}
                                                                onChange={e => updateItem(item.cart_id, 'unit_price', parseFloat(e.target.value) || 0)}
                                                                className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-400 dark:border-gray-600 rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-1 focus:ring-violet-500" />
                                                        </div>
                                                    </div>
                                                    <p className="text-xs text-violet-400 mt-1.5 text-right font-medium">
                                                        Subtotal: {fmtCur(item.qty * item.unit_price)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {items.length > 0 && (
                                        <div className="mt-4 p-3 bg-violet-600/10 border border-violet-500/30 rounded-xl flex items-center justify-between">
                                            <span className="text-gray-700 dark:text-gray-300 text-sm font-medium">Total Pembelian</span>
                                            <span className="text-violet-400 font-bold text-lg">{fmtCur(total)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-3 mt-5 pt-5 border-t border-gray-200 dark:border-gray-800">
                                <button type="button" onClick={() => setShowForm(false)} className="px-6 py-2.5 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium transition-colors">
                                    Batal
                                </button>
                                <button type="submit" disabled={submitting || items.length === 0}
                                    className="flex-1 px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                                    <Check size={16} />
                                    {submitting ? 'Menyimpan...' : `Simpan Pembelian • ${fmtCur(total)}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Purchase History */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                    <h3 className="text-gray-900 dark:text-white font-semibold">Riwayat Pembelian</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Invoice</th>
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Tanggal</th>
                                <th className="text-left px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Supplier</th>
                                <th className="text-right px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Total</th>
                                <th className="text-center px-4 py-3 text-gray-500 dark:text-gray-400 font-medium">Item</th>
                            </tr>
                        </thead>
                        <tbody>
                            {purchases.data?.length > 0 ? purchases.data.map(p => (
                                <tr key={p.id} className="border-b border-gray-200 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                                    <td className="px-4 py-3">
                                        <span className="text-violet-400 font-medium font-mono text-xs">{p.invoice_no}</span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{fmtDate(p.created_at)}</td>
                                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{p.supplier ?? '-'}</td>
                                    <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">{fmtCur(p.total)}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs px-2 py-0.5 rounded-full">{p.items?.length ?? 0}</span>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={5} className="text-center py-16 text-gray-400 dark:text-gray-500">
                                        <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" />
                                        Belum ada riwayat pembelian
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                {purchases.last_page > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 dark:border-gray-800">
                        <p className="text-xs text-gray-400 dark:text-gray-500">Hal {purchases.current_page} dari {purchases.last_page}</p>
                        <div className="flex gap-1">
                            {purchases.links?.map((link, i) => (
                                <button key={i} onClick={() => link.url && router.visit(link.url)} disabled={!link.url}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${link.active ? 'bg-violet-600 text-white' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40'}`}
                                    dangerouslySetInnerHTML={{ __html: link.label }} />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
