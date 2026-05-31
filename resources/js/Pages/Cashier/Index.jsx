import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useState, useMemo, useRef } from 'react';
import {
    ShoppingCart, Search, X, Plus, Minus, Trash2,
    Wallet, Check, Package, Receipt, Banknote, Scale,
    ChevronLeft, Layers, ArrowLeft, Grid3X3
} from 'lucide-react';

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n ?? 0);
const fmtCur = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n ?? 0);

/* ─── Color palette for category cards ─── */
const CAT_COLORS = [
    { gradient: 'from-violet-500 to-purple-600',  bg: 'bg-violet-500/10',  border: 'border-violet-500/30', text: 'text-violet-600 dark:text-violet-400', iconBg: 'bg-violet-500/20' },
    { gradient: 'from-blue-500 to-cyan-600',      bg: 'bg-blue-500/10',    border: 'border-blue-500/30',   text: 'text-blue-600 dark:text-blue-400',     iconBg: 'bg-blue-500/20' },
    { gradient: 'from-emerald-500 to-teal-600',    bg: 'bg-emerald-500/10', border: 'border-emerald-500/30',text: 'text-emerald-600 dark:text-emerald-400',iconBg: 'bg-emerald-500/20' },
    { gradient: 'from-amber-500 to-orange-600',    bg: 'bg-amber-500/10',   border: 'border-amber-500/30',  text: 'text-amber-600 dark:text-amber-400',   iconBg: 'bg-amber-500/20' },
    { gradient: 'from-rose-500 to-pink-600',       bg: 'bg-rose-500/10',    border: 'border-rose-500/30',   text: 'text-rose-600 dark:text-rose-400',     iconBg: 'bg-rose-500/20' },
    { gradient: 'from-cyan-500 to-sky-600',        bg: 'bg-cyan-500/10',    border: 'border-cyan-500/30',   text: 'text-cyan-600 dark:text-cyan-400',     iconBg: 'bg-cyan-500/20' },
    { gradient: 'from-fuchsia-500 to-purple-600',  bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/30',text: 'text-fuchsia-600 dark:text-fuchsia-400',iconBg: 'bg-fuchsia-500/20' },
    { gradient: 'from-orange-500 to-red-500',      bg: 'bg-orange-500/10',  border: 'border-orange-500/30', text: 'text-orange-600 dark:text-orange-400',  iconBg: 'bg-orange-500/20' },
];
const getColor = (idx) => CAT_COLORS[idx % CAT_COLORS.length];

/* ═══════════════════════════════════════ */
/*  Product Detail Popup Component        */
/* ═══════════════════════════════════════ */
function ProductPopup({ product, onConfirm, onClose }) {
    const [qty, setQty] = useState(1);
    const [productUnitId, setProductUnitId] = useState('');
    const [selectedFraction, setSelectedFraction] = useState(null);

    const satuanType = product.satuan_type || 'piece';
    const satuanConversion = product.satuan_conversion || 1;
    const fractions = product.fractions || [];
    const units = product.units || [];
    const baseSellPrice = product.sell_price;

    const getFractionBase = (frac) => frac ? frac.value : 0;

    const calcFractionPrice = (baseSell, conv, frac, prodUnits = [], sType = 'piece') => {
        const totalBase = getFractionBase(frac);
        if (totalBase <= 0) return baseSell;
        let fractionMultiplier = totalBase;
        if (sType !== 'piece' && conv > 0) fractionMultiplier = totalBase / conv;
        const override = prodUnits.find(u =>
            u.unit_name === frac.label || Math.abs(parseFloat(u.conversion_value) - fractionMultiplier) < 0.0001
        );
        if (override && parseFloat(override.sell_price) > 0) return parseFloat(override.sell_price);
        return Math.round((baseSell / (conv || 1)) * totalBase);
    };

    const currentPrice = useMemo(() => {
        if (selectedFraction) return calcFractionPrice(baseSellPrice, satuanConversion, selectedFraction, units, satuanType);
        if (productUnitId) { const u = units.find(u => u.id == productUnitId); return u ? parseFloat(u.sell_price) : baseSellPrice; }
        return baseSellPrice;
    }, [selectedFraction, productUnitId, baseSellPrice]);

    const maxQty = useMemo(() => {
        const fracBase = getFractionBase(selectedFraction);
        let base = 1;
        if (fracBase > 0) base = fracBase;
        else if (productUnitId) { const u = units.find(u => u.id == productUnitId); base = u ? parseFloat(u.conversion_value) : 1; }
        else if (satuanType !== 'piece') base = satuanConversion;
        return product.stock / base;
    }, [selectedFraction, productUnitId, product.stock]);

    const updateQty = (v) => { if (v >= 1 && v <= maxQty) setQty(v); };

    const selectFraction = (f) => {
        if (selectedFraction?.label === f.label) { setSelectedFraction(null); setQty(1); return; }
        if (f.value > product.stock) return;
        setSelectedFraction(f); setProductUnitId(''); setQty(1);
    };

    const selectUnit = (uid) => {
        setProductUnitId(uid); setSelectedFraction(null);
        const u = units.find(u => u.id == uid);
        const conv = u ? parseFloat(u.conversion_value) : 1;
        const mx = product.stock / conv;
        if (qty > mx) setQty(Math.max(1, Math.floor(mx)));
    };

    const isValid = satuanType === 'piece' || selectedFraction || productUnitId;

    return (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white dark:bg-gray-900 w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden animate-slideUp border border-gray-200 dark:border-gray-800">
                {/* Header */}
                <div className="relative px-5 pt-5 pb-4 border-b border-gray-200 dark:border-gray-800">
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-700 sm:hidden" />
                    <button onClick={onClose} className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"><X size={20} /></button>
                    <div className="flex items-start gap-4 mt-2 sm:mt-0">
                        {product.photo
                            ? <img src={product.photo} alt={product.name} className="w-20 h-20 object-cover rounded-xl flex-shrink-0 border border-gray-200 dark:border-gray-700" />
                            : <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center flex-shrink-0 border border-gray-200 dark:border-gray-700"><Package size={28} className="text-gray-400" /></div>
                        }
                        <div className="min-w-0 flex-1 pr-6">
                            <p className="text-gray-900 dark:text-white font-bold text-base leading-tight mb-1">{product.name}</p>
                            <p className="text-violet-600 dark:text-violet-400 font-black text-lg">{fmtCur(baseSellPrice)}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                                <span className="text-gray-500 dark:text-gray-400 text-xs">Stok: {product.formatted_stock}</span>
                                {satuanType !== 'piece' && <Scale size={10} className="text-orange-400" />}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="px-5 py-4 space-y-4 max-h-[50vh] overflow-y-auto">
                    {/* Fraction selector */}
                    {fractions.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">Pilih Satuan / Pecahan</p>
                                {selectedFraction && <button onClick={() => { setSelectedFraction(null); setQty(1); }} className="text-xs text-red-400 hover:text-red-300">Reset</button>}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {fractions.map((f, idx) => {
                                    const isActive = selectedFraction?.label === f.label;
                                    const isDisabled = !isActive && f.value > product.stock;
                                    const fPrice = calcFractionPrice(baseSellPrice, satuanConversion, f, units, satuanType);
                                    let fm = f.value;
                                    if (satuanType !== 'piece' && satuanConversion > 0) fm = f.value / satuanConversion;
                                    const hasOverride = units.find(u => u.unit_name === f.label || Math.abs(parseFloat(u.conversion_value) - fm) < 0.0001);
                                    return (
                                        <button key={idx} disabled={isDisabled} onClick={() => selectFraction(f)}
                                            className={`text-xs px-3 py-2 rounded-xl border transition-all font-medium ${
                                                isActive ? 'bg-violet-600 border-violet-600 text-white shadow-md shadow-violet-600/30'
                                                : isDisabled ? 'border-gray-200 dark:border-gray-700 text-gray-400 opacity-50 cursor-not-allowed line-through'
                                                : hasOverride ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400 hover:border-emerald-500 bg-emerald-500/5'
                                                : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-violet-500 hover:text-violet-400'
                                            }`}
                                            title={isDisabled ? 'Stok tidak mencukupi' : `${f.label} — ${fmtCur(fPrice)}`}>
                                            {f.label}<span className="ml-1 opacity-60">{fmtCur(fPrice)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            {!selectedFraction && !productUnitId && satuanType !== 'piece' && (
                                <p className="text-[10px] text-amber-500 mt-2 flex items-center gap-1">⚠ Pilih satuan untuk produk timbangan</p>
                            )}
                        </div>
                    )}

                    {/* Unit selector for piece-type */}
                    {units.length > 0 && satuanType === 'piece' && (
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold mb-2">Pilih Satuan</p>
                            <select value={productUnitId} onChange={e => selectUnit(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500">
                                <option value="">{typeof product.satuan === 'string' ? product.satuan : product.satuan?.name || 'pcs'} - {fmtCur(baseSellPrice)}</option>
                                {units.map(u => {
                                    const bad = product.stock < parseFloat(u.conversion_value);
                                    return <option key={u.id} value={u.id} disabled={bad}>{u.unit_name} ({u.conversion_value}pcs) - {fmtCur(u.sell_price)} {bad ? '(Stok -)' : ''}</option>;
                                })}
                            </select>
                        </div>
                    )}

                    {/* Quantity */}
                    <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold mb-2">Jumlah</p>
                        <div className="flex items-center gap-3">
                            <button onClick={() => updateQty(qty - 1)} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center border border-gray-200 dark:border-gray-700 transition-colors"><Minus size={18} className="text-gray-700 dark:text-white" /></button>
                            <input type="number" min="0.01" step="any" value={qty} onChange={e => updateQty(parseFloat(e.target.value) || 1)}
                                className="w-20 text-center bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 text-gray-900 dark:text-white font-bold text-lg focus:ring-2 focus:ring-violet-500 focus:outline-none" />
                            <button onClick={() => updateQty(qty + 1)} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center border border-gray-200 dark:border-gray-700 transition-colors"><Plus size={18} className="text-gray-700 dark:text-white" /></button>
                        </div>
                    </div>

                    {/* Price summary */}
                    <div className="bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-500/20 rounded-xl p-3">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Harga Satuan</span>
                            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{fmtCur(currentPrice)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600 dark:text-gray-300 font-semibold">Subtotal</span>
                            <span className="text-lg text-violet-600 dark:text-violet-400 font-black">{fmtCur(qty * currentPrice)}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-800 flex gap-3">
                    <button onClick={onClose} className="flex-1 py-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl transition-colors text-sm">Batal</button>
                    <button onClick={() => { if (!isValid) return; onConfirm({ product, qty, productUnitId, selectedFraction, sellPrice: currentPrice }); }} disabled={!isValid}
                        className="flex-[2] py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-violet-900/20 disabled:opacity-40 flex items-center justify-center gap-2 text-sm">
                        <ShoppingCart size={18} /> Tambah ke Keranjang
                    </button>
                </div>
            </div>
        </div>
    );
}


/* ═══════════════════════════════════════ */
/*  Main Cashier Page                     */
/* ═══════════════════════════════════════ */
export default function CashierIndex({ products, categories, satuans, daily_cash, today_stats }) {
    const { flash } = usePage().props;
    const [cart, setCart]               = useState([]);
    const [search, setSearch]           = useState('');
    const [payment, setPayment]         = useState('');
    const [showKas, setShowKas]         = useState(!daily_cash);
    const [openingCash, setOpeningCash] = useState(daily_cash?.opening_cash ?? '');
    const [savingKas, setSavingKas]     = useState(false);
    const [processing, setProcessing]   = useState(false);
    const [lastSale, setLastSale]       = useState(flash?.last_sale ?? null);
    const [showReceipt, setShowReceipt] = useState(!!flash?.last_sale);
    const [showCart, setShowCart]        = useState(false);
    const [animateCart, setAnimateCart]  = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);

    // ── Navigation state: null = show categories, number = show products of that category
    const [activeCategory, setActiveCategory] = useState(null);

    // ── Group products by category
    const productsByCategory = useMemo(() => {
        const map = {};
        const uncategorized = [];
        (products ?? []).forEach(p => {
            if (p.category_id) {
                if (!map[p.category_id]) map[p.category_id] = [];
                map[p.category_id].push(p);
            } else {
                uncategorized.push(p);
            }
        });
        return { map, uncategorized };
    }, [products]);

    // ── Categories that actually have products
    const visibleCategories = useMemo(() => {
        const cats = (categories ?? []).filter(c => (productsByCategory.map[c.id]?.length ?? 0) > 0);
        if (productsByCategory.uncategorized.length > 0) {
            cats.push({ id: '__none__', name: 'Tanpa Kategori', _uncategorized: true });
        }
        return cats;
    }, [categories, productsByCategory]);

    // ── Active category products (filtered by search)
    const activeCategoryProducts = useMemo(() => {
        if (activeCategory === null) return [];
        const raw = activeCategory === '__none__'
            ? productsByCategory.uncategorized
            : (productsByCategory.map[activeCategory] ?? []);
        if (!search) return raw;
        return raw.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    }, [activeCategory, productsByCategory, search]);

    const activeCategoryName = useMemo(() => {
        if (activeCategory === null) return '';
        if (activeCategory === '__none__') return 'Tanpa Kategori';
        return categories?.find(c => c.id === activeCategory)?.name ?? '';
    }, [activeCategory, categories]);

    /* ── Cart helpers ── */
    const getFractionBase = (frac) => frac ? frac.value : 0;

    const handleProductClick = (product) => setSelectedProduct(product);

    const handlePopupConfirm = ({ product, qty, productUnitId, selectedFraction, sellPrice }) => {
        setAnimateCart(true);
        setTimeout(() => setAnimateCart(false), 300);
        setCart(prev => {
            const existingIdx = prev.findIndex(i =>
                i.product_id === product.id &&
                i.product_unit_id === (productUnitId || '') &&
                ((!i.selected_fraction && !selectedFraction) || i.selected_fraction?.label === selectedFraction?.label)
            );
            if (existingIdx >= 0) {
                return prev.map((item, idx) => {
                    if (idx !== existingIdx) return item;
                    const newQty = item.qty + qty;
                    const fb = getFractionBase(item.selected_fraction);
                    let base = fb > 0 ? fb : (item.product_unit_id ? (item.units.find(u => u.id == item.product_unit_id)?.conversion_value || 1) : (item.satuan_type !== 'piece' ? item.satuan_conversion : 1));
                    if (newQty * base > product.stock) return item;
                    return { ...item, qty: newQty };
                });
            }
            return [...prev, {
                cart_id:          Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                product_id:       product.id,
                name:             product.name,
                base_sell_price:  product.sell_price,
                sell_price:       sellPrice,
                max_stock:        product.stock,
                qty,
                units:            product.units || [],
                product_unit_id:  productUnitId || '',
                satuan:           product.satuan ?? 'pcs',
                satuan_type:      product.satuan_type || 'piece',
                satuan_conversion:product.satuan_conversion || 1,
                fractions:        product.fractions || [],
                selected_fraction: selectedFraction,
                formatted_stock:  product.formatted_stock,
            }];
        });
        setSelectedProduct(null);
    };

    const removeFromCart = (cartId) => setCart(prev => prev.filter(i => i.cart_id !== cartId));

    const updateQty = (cartId, qty) => {
        if (qty <= 0) { removeFromCart(cartId); return; }
        const item = cart.find(i => i.cart_id === cartId);
        if (!item) return;
        const fb = getFractionBase(item.selected_fraction);
        let base = 1;
        if (fb > 0) base = fb;
        else if (item.product_unit_id) { const u = item.units.find(u => u.id == item.product_unit_id); base = u ? parseFloat(u.conversion_value) : 1; }
        else if (item.satuan_type !== 'piece') base = item.satuan_conversion;
        if (qty > item.max_stock / base) return;
        setCart(prev => prev.map(i => i.cart_id === cartId ? { ...i, qty } : i));
    };

    const total  = useMemo(() => cart.reduce((s, i) => s + i.qty * i.sell_price, 0), [cart]);
    const change = useMemo(() => Math.max(0, parseFloat(payment || 0) - total), [payment, total]);
    const isValid = parseFloat(payment || 0) >= total && cart.length > 0
        && cart.every(i => i.satuan_type === 'piece' || i.selected_fraction || i.product_unit_id);

    const handleCheckout = () => {
        if (!isValid) return;
        setProcessing(true);
        router.post('/kasir/checkout', {
            items: cart.map(i => ({
                product_id: i.product_id,
                product_unit_id: i.product_unit_id || null,
                fraction_value: i.selected_fraction ? i.selected_fraction.value : null,
                fraction_label: i.selected_fraction ? i.selected_fraction.label : null,
                qty: i.qty, unit_price: i.sell_price,
            })),
            payment: parseFloat(payment),
        }, {
            onSuccess: ({ props }) => {
                const sale = props.flash?.last_sale;
                if (sale) { setLastSale(sale); setShowReceipt(true); }
                setCart([]); setPayment(''); setProcessing(false); setShowCart(false);
            },
            onError: (e) => { alert(Object.values(e).join('\n')); setProcessing(false); },
        });
    };

    const handleSaveKas = () => {
        if (!openingCash) return;
        setSavingKas(true);
        router.post('/kasir/daily-cash', { opening_cash: parseFloat(openingCash) }, {
            onSuccess: () => { setShowKas(false); setSavingKas(false); },
            onError: () => setSavingKas(false),
        });
    };

    const currentCash = daily_cash
        ? (parseFloat(daily_cash.opening_cash ?? 0) + parseFloat(today_stats?.total_sales ?? 0) - parseFloat(today_stats?.total_change ?? 0))
        : 0;

    return (
        <AuthenticatedLayout title="Kasir">
            <Head title="Kasir" />

            <style>{`
                @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-slideUp { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                @keyframes fadeScale { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
                .animate-fadeScale { animation: fadeScale 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
            `}</style>

            <div className="flex flex-col gap-4">
                {/* ── Kas Awal Banner ── */}
                {showKas && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5">
                        <div className="flex items-start gap-3">
                            <Wallet size={20} className="text-amber-400 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="text-amber-400 font-semibold text-sm">Input Kas Awal Hari Ini</p>
                                <div className="flex items-center gap-3 mt-3">
                                    <div className="flex items-center bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 gap-2">
                                        <span className="text-gray-500 dark:text-gray-400 text-sm">Rp</span>
                                        <input type="number" value={openingCash} onChange={e => setOpeningCash(e.target.value)}
                                            placeholder="0" className="bg-transparent text-gray-900 dark:text-white text-sm outline-none w-32" />
                                    </div>
                                    <button onClick={handleSaveKas} disabled={savingKas || !openingCash}
                                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-gray-900 dark:text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-60">
                                        {savingKas ? 'Menyimpan...' : 'Simpan Kas Awal'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── Stats Bar ── */}
                {daily_cash && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                            { label: 'Kas Awal', value: daily_cash.opening_cash, color: 'text-blue-400' },
                            { label: 'Total Penjualan', value: today_stats?.total_sales, color: 'text-emerald-400' },
                            { label: 'Total Kembalian', value: today_stats?.total_change, color: 'text-red-400' },
                            { label: 'Kas Saat Ini', value: currentCash, color: 'text-violet-400' },
                        ].map(({ label, value, color }) => (
                            <div key={label} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3">
                                <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">{label}</p>
                                <p className={`font-bold text-sm ${color}`}>{fmtCur(value)}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* ══════════════════════════════════ */}
                {/*  VIEW: Category Grid (home)       */}
                {/* ══════════════════════════════════ */}
                {activeCategory === null && (
                    <div className="animate-fadeScale">
                        <div className="flex items-center gap-2 mb-4">
                            <Grid3X3 size={20} className="text-violet-500" />
                            <h2 className="text-gray-900 dark:text-white font-bold text-lg">Pilih Kategori</h2>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-24">
                            {visibleCategories.map((cat, idx) => {
                                const c = getColor(idx);
                                const count = cat._uncategorized
                                    ? productsByCategory.uncategorized.length
                                    : (productsByCategory.map[cat.id]?.length ?? 0);
                                return (
                                    <button key={cat.id} onClick={() => { setActiveCategory(cat.id); setSearch(''); }}
                                        className="group relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-5 text-left transition-all duration-200 hover:shadow-xl hover:scale-[1.02] active:scale-95 overflow-hidden">
                                        {/* Gradient accent top */}
                                        <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${c.gradient} rounded-t-2xl`} />
                                        {/* Icon */}
                                        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${c.iconBg} flex items-center justify-center mb-3 transition-transform duration-200 group-hover:scale-110`}>
                                            {cat._uncategorized
                                                ? <Package size={24} className="text-gray-500" />
                                                : <Layers size={24} className={c.text} />
                                            }
                                        </div>
                                        {/* Name */}
                                        <p className="text-gray-900 dark:text-white font-bold text-sm leading-tight mb-1 line-clamp-2">{cat.name}</p>
                                        {/* Count */}
                                        <p className="text-gray-500 dark:text-gray-400 text-xs">{count} produk</p>
                                        {/* Hover arrow */}
                                        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-x-2 group-hover:translate-x-0">
                                            <ChevronLeft size={16} className="text-gray-400 rotate-180" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ══════════════════════════════════ */}
                {/*  VIEW: Product Catalog (per cat)  */}
                {/* ══════════════════════════════════ */}
                {activeCategory !== null && (
                    <div className="animate-fadeScale flex flex-col gap-4 pb-24">
                        {/* Back + Title */}
                        <div className="flex items-center gap-3">
                            <button onClick={() => { setActiveCategory(null); setSearch(''); }}
                                className="flex items-center justify-center w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 transition-colors flex-shrink-0">
                                <ArrowLeft size={18} className="text-gray-700 dark:text-white" />
                            </button>
                            <div className="min-w-0">
                                <p className="text-gray-500 dark:text-gray-400 text-[11px] uppercase tracking-wider font-medium">Kategori</p>
                                <h2 className="text-gray-900 dark:text-white font-bold text-lg leading-tight truncate">{activeCategoryName}</h2>
                            </div>
                        </div>

                        {/* Search within category */}
                        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-3">
                            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5">
                                <Search size={16} className="text-gray-500 dark:text-gray-400 flex-shrink-0" />
                                <input value={search} onChange={e => setSearch(e.target.value)}
                                    placeholder={`Cari di ${activeCategoryName}...`}
                                    className="bg-transparent text-gray-900 dark:text-white text-sm outline-none flex-1 placeholder-gray-500" />
                                {search && <button onClick={() => setSearch('')}><X size={14} className="text-gray-500" /></button>}
                            </div>
                        </div>

                        {/* Product Grid */}
                        {activeCategoryProducts.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
                                {activeCategoryProducts.map(p => (
                                    <button key={p.id} onClick={() => handleProductClick(p)}
                                        className="group bg-white dark:bg-gray-900 hover:bg-violet-600/5 border border-gray-200 dark:border-gray-800 hover:border-violet-500/50 rounded-xl p-2 sm:p-3 text-left transition-all duration-200 active:scale-95 shadow-sm hover:shadow-md relative overflow-hidden">
                                        {p.photo
                                            ? <img src={p.photo} alt={p.name} className="w-full aspect-[5/4] sm:aspect-square object-cover rounded-lg mb-2" />
                                            : <div className="w-full aspect-[5/4] sm:aspect-square bg-gray-100 dark:bg-gray-800 rounded-lg mb-2 flex items-center justify-center">
                                                <Package size={24} className="text-gray-400 dark:text-gray-500" />
                                              </div>
                                        }
                                        <p className="text-gray-900 dark:text-white text-[11px] sm:text-xs font-medium leading-tight mb-1 line-clamp-2">{p.name}</p>
                                        <p className="text-violet-600 dark:text-violet-400 text-xs sm:text-sm font-black mb-0.5">{fmtCur(p.sell_price)}</p>
                                        <div className="flex items-center gap-1">
                                            <p className="text-gray-500 dark:text-gray-400 text-[10px] sm:text-xs">Stok: {p.formatted_stock}</p>
                                            {p.satuan_type !== 'piece' && <Scale size={8} className="text-orange-400" />}
                                        </div>
                                        {/* Hover plus */}
                                        <div className="absolute inset-0 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200">
                                            <div className="bg-violet-600 text-white rounded-full p-1.5 shadow-lg transform scale-75 group-hover:scale-100 transition-transform duration-200">
                                                <Plus size={14} />
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-gray-400 dark:text-gray-500">
                                <Search size={40} className="mb-3 opacity-50" />
                                <p className="text-sm">{search ? `Produk "${search}" tidak ditemukan` : 'Tidak ada produk di kategori ini'}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Overlay Backdrop ── */}
                {showCart && (
                    <div className="fixed inset-0 bg-gray-900/40 dark:bg-black/60 z-[100] backdrop-blur-sm transition-opacity" onClick={() => setShowCart(false)} />
                )}

                {/* ── Drawer Checkout Panel ── */}
                <div className={`fixed top-0 right-0 h-screen z-[110] w-full sm:w-[400px] bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 shadow-2xl transform transition-transform duration-300 flex flex-col ${showCart ? 'translate-x-0' : 'translate-x-full'}`}>
                    <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900/50 backdrop-blur-md sticky top-0">
                        <div className="flex items-center gap-2">
                            <ShoppingCart size={20} className="text-violet-400" />
                            <span className="text-gray-900 dark:text-white font-bold text-lg">Keranjang</span>
                            <span className="bg-violet-600 text-white text-xs px-2.5 py-1 rounded-full">{cart.length}</span>
                        </div>
                        <button className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800 p-2 rounded-xl transition-colors" onClick={() => setShowCart(false)}><X size={24} /></button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 opacity-50">
                                <ShoppingCart size={48} className="mb-4" /><p>Keranjang masih kosong</p>
                            </div>
                        ) : cart.map(item => (
                            <div key={item.cart_id} className="bg-gray-50 dark:bg-gray-800/40 border border-gray-300 dark:border-gray-700/50 rounded-2xl p-4">
                                <div className="flex items-start justify-between gap-3 mb-2">
                                    <div>
                                        <p className="text-gray-900 dark:text-white text-sm font-medium leading-tight">{item.name}</p>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                            {item.selected_fraction && (
                                                <span className="inline-flex items-center gap-1 text-[10px] bg-orange-500/10 text-orange-400 border border-orange-500/20 px-1.5 py-0.5 rounded-md">
                                                    <Scale size={8} /> {item.selected_fraction.label}
                                                </span>
                                            )}
                                            {item.product_unit_id && (
                                                <span className="inline-flex items-center text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-md">
                                                    {item.units.find(u => u.id == item.product_unit_id)?.unit_name || 'Unit'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-gray-500 mt-0.5">Stok: {item.formatted_stock}</p>
                                    </div>
                                    <button onClick={() => removeFromCart(item.cart_id)} className="text-gray-400 hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 bg-white dark:bg-gray-900/50 rounded-lg p-1">
                                        <button onClick={() => updateQty(item.cart_id, item.qty - 1)} className="w-8 h-8 rounded-md bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center transition-colors"><Minus size={14} className="text-gray-900 dark:text-white" /></button>
                                        <input type="number" min="0.01" step="any" value={item.qty} onChange={e => updateQty(item.cart_id, parseFloat(e.target.value) || 1)}
                                            className="w-12 text-center bg-transparent border-none focus:ring-0 text-gray-900 dark:text-white font-bold p-0 text-sm" />
                                        <button onClick={() => updateQty(item.cart_id, item.qty + 1)} className="w-8 h-8 rounded-md bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center transition-colors"><Plus size={14} className="text-gray-900 dark:text-white" /></button>
                                    </div>
                                    <div className="text-right ml-2">
                                        <p className="text-gray-400 text-[10px] uppercase tracking-wider mb-0.5">Subtotal</p>
                                        <p className="text-violet-400 font-bold">{fmtCur(item.qty * item.sell_price)}</p>
                                        <p className="text-[10px] text-gray-500">@{fmtCur(item.sell_price)}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-4 md:p-5 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/80 backdrop-blur-md space-y-3">
                        <div className="flex justify-between items-end">
                            <span className="text-gray-500 dark:text-gray-400 text-sm">Total Tagihan</span>
                            <span className="text-gray-900 dark:text-white font-black text-2xl">{fmtCur(total)}</span>
                        </div>
                        {payment && (
                            <div className="flex justify-between items-center py-2 px-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                <span className="text-emerald-600 dark:text-emerald-500/80 text-sm font-medium">Kembalian</span>
                                <span className={`font-bold text-base ${change < 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                    {change < 0 ? 'Kurang Pembayaran' : fmtCur(change)}
                                </span>
                            </div>
                        )}
                        <div className="flex items-end gap-3">
                            <div className="flex-1">
                                <label className="text-[11px] text-gray-500 dark:text-gray-400 font-medium mb-1 block">Uang Pembayaran</label>
                                <div className="flex items-center bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2.5 gap-2 focus-within:ring-2 focus-within:ring-violet-500 transition-all">
                                    <Banknote size={16} className="text-gray-400 flex-shrink-0" />
                                    <input type="number" value={payment} onChange={e => setPayment(e.target.value)}
                                        placeholder="Nominal..." className="bg-transparent text-gray-900 dark:text-white text-base outline-none flex-1 font-mono p-0 border-none focus:ring-0" />
                                </div>
                            </div>
                            <button onClick={handleCheckout} disabled={!isValid || processing}
                                className="w-[110px] sm:w-[130px] h-[46px] bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-violet-900/20 disabled:opacity-40 flex items-center justify-center gap-1.5 flex-shrink-0">
                                {processing ? '...' : <><Check size={18} /> Bayar</>}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Floating Cart Button ── */}
            <div className="fixed bottom-8 right-8 z-[55]">
                <button onClick={() => setShowCart(true)}
                    className={`flex items-center justify-center w-16 h-16 text-white rounded-full shadow-2xl transition-all relative group ${animateCart ? 'scale-110 ring-4 ring-violet-500/50 bg-violet-400' : 'bg-violet-600 shadow-violet-600/40 hover:bg-violet-500 hover:scale-110 active:scale-95'}`}>
                    <ShoppingCart size={28} />
                    {cart.length > 0 && (
                        <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[24px] h-6 px-1 bg-red-500 text-white text-[10px] font-black rounded-full border-4 border-gray-950">{cart.length}</span>
                    )}
                    <span className="absolute right-20 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white text-xs px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap border border-gray-300 dark:border-gray-700">Buka Keranjang</span>
                </button>
            </div>

            {/* ── Product Detail Popup ── */}
            {selectedProduct && (
                <ProductPopup product={selectedProduct} onConfirm={handlePopupConfirm} onClose={() => setSelectedProduct(null)} />
            )}

            {/* ── Receipt Modal ── */}
            {showReceipt && lastSale && (
                <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-white/90 dark:bg-black/90 backdrop-blur-md" onClick={() => setShowReceipt(false)} />
                    <div className="relative bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
                        <div className="text-center p-8 bg-emerald-500/10 border-b border-emerald-500/20">
                            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto mb-4"><Check size={32} className="text-emerald-400" /></div>
                            <h3 className="text-gray-900 dark:text-white font-black text-xl mb-2">Transaksi Berhasil!</h3>
                            <p className="text-emerald-400 font-medium bg-emerald-900/40 py-1.5 px-3 rounded-lg inline-block text-sm">{lastSale.invoice_no}</p>
                            <p className="text-gray-500 dark:text-gray-400 text-sm mt-3">Apakah Anda ingin mencetak nota transaksi ini?</p>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-2 bg-white dark:bg-gray-900/50">
                                <div className="flex justify-between text-base"><span className="text-gray-500 dark:text-gray-400">Total Harga</span><span className="text-gray-900 dark:text-white font-bold">{fmtCur(lastSale.total)}</span></div>
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Uang Dibayar</span><span className="text-emerald-400 font-medium">{fmtCur(lastSale.payment)}</span></div>
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Kembalian</span><span className="text-emerald-400 font-bold">{fmtCur(lastSale.change)}</span></div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => { window.open(`/kasir/print/${lastSale.id}`, '_blank'); setShowReceipt(false); }}
                                    className="flex-1 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm"><Receipt size={18} /> Ya, Cetak Nota</button>
                                <button onClick={() => setShowReceipt(false)}
                                    className="flex-1 py-3 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-bold transition-colors text-sm">Tidak, Selesai</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}