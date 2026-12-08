import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Search,
  Sprout,
  FlaskConical,
  ShieldCheck,
  Plus,
  Minus,
  Trash2,
  XCircle,
  Tag,
  Percent,
  RefreshCw,
  Banknote,
  Smartphone,
  Users,
  Split,
  Printer,
  UserCheck,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { translations } from '../i18n/translations';
import { formatINR, todayISO } from '../utils/formatters';
import { TopUtilityBar } from '../components/layout/DesktopShell';
import ProductThumbnail from '../components/common/ProductThumbnail';

export default function NewBill() {
  const navigate = useNavigate();
  const { language, addToast } = useAppStore();
  const t = translations[language] || translations.en;

  const items = useLiveQuery(() => db.items.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [seededCart, setSeededCart] = useState(false);

  const [discountType, setDiscountType] = useState('flat'); // 'flat' | 'percent'
  const [discountInput, setDiscountInput] = useState('50');
  const [appliedDiscount, setAppliedDiscount] = useState(50);
  const [concession, setConcession] = useState(0);
  const [roundOffEnabled, setRoundOffEnabled] = useState(true);

  const [paymentMode, setPaymentMode] = useState('Cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [splitCash, setSplitCash] = useState(0);
  const [splitUpi, setSplitUpi] = useState(0);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // Pre-populate sample cart once on initial load to mirror reference demo feel
  useEffect(() => {
    if (!seededCart && items.length >= 4 && cart.length === 0) {
      const bajra = items.find((i) => i.name === 'Bajra Seeds');
      const urea = items.find((i) => i.name === 'Urea');
      const dap = items.find((i) => i.name === 'DAP');
      if (bajra && urea && dap) {
        setCart([
          { ...bajra, qty: 2 },
          { ...urea, qty: 1 },
          { ...dap, qty: 1 },
        ]);
      }
      setSeededCart(true);
    }
  }, [items, seededCart, cart.length]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const matchCat = category === 'All' || it.category === category;
      const matchQuery =
        !q ||
        it.name.toLowerCase().includes(q) ||
        (it.marathiName || '').toLowerCase().includes(q) ||
        (it.company || '').toLowerCase().includes(q) ||
        (it.barcode || '').includes(q);
      return matchCat && matchQuery;
    });
  }, [items, search, category]);

  const addToCart = (item) => {
    if (item.currentStock <= 0) {
      addToast(`${item.name} is Out of Stock!`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        if (existing.qty + 1 > item.currentStock) {
          addToast(`Only ${item.currentStock} ${item.unit} available in stock`, 'warning');
          return prev;
        }
        return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.id !== itemId) return c;
          const nextQty = c.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > c.currentStock) {
            addToast(`Max available stock is ${c.currentStock} ${c.unit}`, 'warning');
            return c;
          }
          return { ...c, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, c) => sum + c.saleRate * c.qty, 0),
    [cart]
  );

  const handleApplyDiscount = () => {
    const val = Number(discountInput) || 0;
    if (discountType === 'percent') {
      setAppliedDiscount(Math.round((subtotal * Math.min(val, 100)) / 100));
    } else {
      setAppliedDiscount(Math.min(val, subtotal));
    }
    addToast('Discount applied');
  };

  const effectiveDiscount = Math.min(appliedDiscount, subtotal);
  const effectiveConcession = Math.min(Number(concession) || 0, Math.max(0, subtotal - effectiveDiscount));
  const rawTotal = Math.max(0, subtotal - effectiveDiscount - effectiveConcession);
  const roundedTotal = roundOffEnabled ? Math.round(rawTotal) : rawTotal;
  const roundOffDiff = Number((roundedTotal - rawTotal).toFixed(2));

  const handleGenerateBill = useCallback(async () => {
    if (cart.length === 0) {
      addToast('Please add at least one item to generate a bill.', 'error');
      return;
    }

    if ((paymentMode === 'Udhari' || paymentMode === 'Split') && !selectedCustomerId) {
      addToast('Please select a customer for Udhari / Split payment.', 'warning');
      return;
    }

    const billCount = await db.bills.count();
    const nextNum = 1059 + billCount;
    const billNo = `NSAG-2025-${String(nextNum).padStart(5, '0')}`;
    const shortNo = `#${nextNum}`;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const customer = customers.find((c) => String(c.id) === String(selectedCustomerId));

    let cashAmount = 0;
    let upiAmount = 0;
    let udhariAmount = 0;
    if (paymentMode === 'Cash') cashAmount = roundedTotal;
    else if (paymentMode === 'UPI') upiAmount = roundedTotal;
    else if (paymentMode === 'Udhari') udhariAmount = roundedTotal;
    else if (paymentMode === 'Split') {
      cashAmount = Number(splitCash) || 0;
      upiAmount = Number(splitUpi) || 0;
      udhariAmount = Math.max(0, roundedTotal - cashAmount - upiAmount);
    }

    const billRecord = {
      billNo,
      shortNo,
      date: todayISO(),
      time: timeStr,
      customerId: customer ? customer.id : null,
      customerName: customer ? customer.name : 'Walk-in Customer',
      customerMobile: customer ? customer.mobile : '',
      items: cart.map((c) => ({
        itemId: c.id,
        name: c.name,
        marathiName: c.marathiName,
        unit: c.unit,
        qty: c.qty,
        rate: c.saleRate,
        amount: c.saleRate * c.qty,
      })),
      subtotal,
      discount: effectiveDiscount,
      concession: effectiveConcession,
      roundOff: roundOffDiff,
      totalAmount: roundedTotal,
      paymentMode,
      cashAmount,
      upiAmount,
      udhariAmount,
    };

    const newBillId = await db.bills.add(billRecord);

    // Deduct stock & log movement
    for (const line of cart) {
      const dbItem = await db.items.get(line.id);
      if (dbItem) {
        const nextStock = Math.max(0, (dbItem.currentStock || 0) - line.qty);
        await db.items.update(line.id, { currentStock: nextStock });
        await db.stockMovements.add({
          itemId: line.id,
          batchId: null,
          date: todayISO(),
          type: 'Sale',
          reference: billNo,
          qty: -line.qty,
          balance: nextStock,
        });
      }
    }

    // Update customer udhari if applicable
    if (customer) {
      const paidNow = cashAmount + upiAmount;
      const nextUdhari = (customer.udhariBalance || 0) + udhariAmount;
      await db.customers.update(customer.id, {
        totalPurchase: (customer.totalPurchase || 0) + roundedTotal,
        totalPaid: (customer.totalPaid || 0) + paidNow,
        udhariBalance: nextUdhari,
        status: nextUdhari > 0 ? 'Udhari' : 'Cleared',
      });
    }

    addToast(`Bill ${billNo} generated!`);
    navigate(`/bill-preview/${newBillId}`);
  }, [
    cart,
    paymentMode,
    selectedCustomerId,
    customers,
    roundedTotal,
    splitCash,
    splitUpi,
    subtotal,
    effectiveDiscount,
    effectiveConcession,
    roundOffDiff,
    addToast,
    navigate,
  ]);

  // Bind F5 to Generate Bill
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F5') {
        e.preventDefault();
        handleGenerateBill();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerateBill]);

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">{t.billing.title}</h1>
          <p className="text-xs text-slate-600 font-medium">{t.billing.subtitle}</p>
        </div>
        <TopUtilityBar />
      </div>

      {/* Search & Category Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative w-full lg:flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.billing.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-[#D7E4DB] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B5E32]/25 focus:border-[#1B5E32]"
          />
        </div>
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {[
            { key: 'All', label: t.common.all, icon: null },
            { key: 'Seeds', label: t.common.seeds, icon: Sprout },
            { key: 'Fertilizers', label: t.common.fertilizers, icon: FlaskConical },
            { key: 'Pesticides', label: t.common.pesticides, icon: ShieldCheck },
          ].map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-all shrink-0 ${
                  active
                    ? 'bg-[#1B5E32] text-white border-[#1B5E32] shadow-xs'
                    : 'bg-white text-slate-700 border-[#D7E4DB] hover:bg-emerald-50'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Catalog */}
        <div className="lg:col-span-7 space-y-3">
          {/* Mobile Catalog Cards */}
          <div className="md:hidden space-y-2">
            {filteredItems.map((it) => (
              <div
                key={it.id}
                onClick={() => addToCart(it)}
                className="bg-white rounded-xl border border-[#DCE8DF] p-3 flex items-center justify-between gap-3 active:bg-emerald-50 cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProductThumbnail item={it} size="sm" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">{it.name}</div>
                    <div className="text-xs text-slate-600 truncate">
                      {it.marathiName} • {it.company}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Stock: {it.currentStock} {it.unit}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <div className="font-extrabold text-sm text-[#1B5E32]">{formatINR(it.saleRate)}</div>
                    <div className="text-[10px] text-slate-400 line-through">{formatINR(it.mrp)}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      addToCart(it);
                    }}
                    className="w-11 h-11 rounded-xl border border-[#C6DEC9] bg-emerald-50 text-[#1B5E32] flex items-center justify-center cursor-pointer"
                    aria-label={`Add ${it.name}`}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
            {filteredItems.length === 0 && (
              <div className="bg-white rounded-xl border border-[#DCE8DF] py-8 text-center text-xs text-slate-400">
                No matching agricultural items found.
              </div>
            )}
          </div>

          {/* Desktop Catalog Table */}
          <div className="hidden md:block bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
            <div className="max-h-[380px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#1B5E32] text-white text-xs sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Item Name</th>
                    <th className="py-2.5 px-3 font-semibold">Marathi Name</th>
                    <th className="py-2.5 px-3 font-semibold">Company</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Rate (₹)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">MRP (₹)</th>
                    <th className="py-2.5 px-3 text-center w-14">Add</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.map((it) => (
                    <tr
                      key={it.id}
                      onClick={() => addToCart(it)}
                      className="hover:bg-emerald-50/70 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <ProductThumbnail item={it} size="sm" />
                          <div>
                            <div className="font-bold text-slate-900">{it.name}</div>
                            <div className="text-[10px] text-slate-500">
                              Stock: {it.currentStock} {it.unit}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">{it.marathiName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{it.company}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {formatINR(it.saleRate)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        {formatINR(it.mrp)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addToCart(it);
                          }}
                          className="w-7 h-7 rounded-lg border border-[#C6DEC9] bg-white hover:bg-[#1B5E32] hover:text-white text-[#1B5E32] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No matching agricultural items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Discount / Concession / Round Off Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-[#DCE8DF] px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#1B5E32]" />
                <div>
                  <div className="text-xs font-bold text-slate-800">Discount</div>
                  <div className="text-[10px] text-slate-500">(on bill / item)</div>
                </div>
              </div>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1 focus:outline-none"
              >
                <option value="flat">₹ Flat</option>
                <option value="percent">% Pct</option>
              </select>
            </div>

            <div className="bg-white rounded-xl border border-[#DCE8DF] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#1B5E32]" />
                <div>
                  <div className="text-xs font-bold text-slate-800">Concession</div>
                  <div className="text-[10px] text-slate-500">(on bill)</div>
                </div>
              </div>
              <input
                type="number"
                min="0"
                value={concession}
                onChange={(e) => setConcession(e.target.value)}
                className="w-16 text-right text-xs font-bold border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#1B5E32]"
              />
            </div>

            <div className="bg-white rounded-xl border border-[#DCE8DF] px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#1B5E32]" />
                <span className="text-xs font-bold text-slate-800">Round Off</span>
              </div>
              <button
                type="button"
                onClick={() => setRoundOffEnabled((r) => !r)}
                className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer ${
                  roundOffEnabled ? 'bg-[#1B5E32]' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                    roundOffEnabled ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right Bill Items Panel */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="bg-[#1B5E32] text-white px-4 py-2.5 flex items-center justify-between">
            <span className="font-bold text-sm">{t.billing.billItems}</span>
            <button
              type="button"
              onClick={() => {
                setCart([]);
                setAppliedDiscount(0);
                setDiscountInput('0');
              }}
              className="text-xs font-medium text-emerald-100 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.billing.clearAll}</span>
            </button>
          </div>

          {/* Customer Selector */}
          <div className="px-3.5 py-2 bg-[#F6FBF7] border-b border-[#E5EFE8] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#1B5E32] shrink-0" />
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="flex-1 text-xs font-semibold text-slate-800 bg-white border border-[#D7E4DB] rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#1B5E32]"
            >
              <option value="">Walk-in Customer (Cash / UPI)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.village} (Udhari: {formatINR(c.udhariBalance)})
                </option>
              ))}
            </select>
          </div>

          {/* Mobile Cart Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {cart.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {formatINR(c.saleRate)} / {c.unit}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQty(c.id, -1)}
                      className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-xs min-w-[38px] text-center">
                      {c.qty} {c.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(c.id, 1)}
                      className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-right min-w-[60px]">
                    <div className="font-extrabold text-xs text-slate-900">
                      {formatINR(c.saleRate * c.qty)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(c.id)}
                    className="p-1.5 text-red-500 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {cart.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                Tap items above to add them to the bill.
              </div>
            )}
          </div>

          {/* Desktop Cart Table */}
          <div className="hidden md:block max-h-[210px] overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2 px-3">#</th>
                  <th className="py-2 px-2">Item</th>
                  <th className="py-2 px-2 text-center">Qty</th>
                  <th className="py-2 px-2 text-right">Rate (₹)</th>
                  <th className="py-2 px-2 text-right">Amount (₹)</th>
                  <th className="py-2 px-2 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cart.map((c, idx) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-2 font-bold text-slate-900">{c.name}</td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateQty(c.id, -1)}
                          className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-semibold min-w-[44px] text-center">
                          {c.qty} {c.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(c.id, 1)}
                          className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">{formatINR(c.saleRate)}</td>
                    <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                      {formatINR(c.saleRate * c.qty)}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.id)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {cart.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Click items on the left to add them to the bill.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Apply Discount Row */}
          <div className="p-3 bg-[#F6FBF7] border-y border-[#E5EFE8] flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 shrink-0">Add Discount:</span>
            <input
              type="number"
              min="0"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="flex-1 bg-white border border-[#D7E4DB] rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-[#1B5E32]"
            />
            <button
              type="button"
              onClick={handleApplyDiscount}
              className="px-3.5 py-1.5 bg-[#1B5E32] hover:bg-[#154A27] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Apply
            </button>
          </div>

          {/* Totals */}
          <div className="p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-700">
              <span>{t.billing.subtotal}</span>
              <span className="font-semibold">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-red-600">
              <span>{t.billing.discount}</span>
              <span className="font-semibold">- {formatINR(effectiveDiscount + effectiveConcession)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t.billing.roundOff}</span>
              <span>{roundOffDiff >= 0 ? `+ ₹ ${roundOffDiff}` : `- ₹ ${Math.abs(roundOffDiff)}`}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-base font-extrabold text-[#112A1B]">{t.billing.totalAmount}</span>
              <span className="text-2xl font-extrabold text-[#1B5E32]">{formatINR(roundedTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Bottom Payment Mode & Generate Bill */}
      <div className="hidden lg:flex bg-white rounded-xl border border-[#DCE8DF] p-3.5 shadow-2xs flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-slate-700 mr-1">{t.billing.paymentMode}</span>
          {[
            { key: 'Cash', icon: Banknote, activeClass: 'bg-emerald-600 text-white border-emerald-600', idleClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
            { key: 'UPI', icon: Smartphone, activeClass: 'bg-blue-600 text-white border-blue-600', idleClass: 'bg-blue-50 text-blue-800 border-blue-200' },
            { key: 'Udhari', icon: Users, activeClass: 'bg-amber-500 text-white border-amber-500', idleClass: 'bg-amber-50 text-amber-800 border-amber-200' },
            { key: 'Split', icon: Split, activeClass: 'bg-purple-600 text-white border-purple-600', idleClass: 'bg-purple-50 text-purple-800 border-purple-200' },
          ].map((mode) => {
            const Icon = mode.icon;
            const active = paymentMode === mode.key;
            return (
              <button
                key={mode.key}
                type="button"
                onClick={() => setPaymentMode(mode.key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-all ${
                  active ? `${mode.activeClass} shadow-sm scale-[1.02]` : mode.idleClass
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{mode.key}</span>
              </button>
            );
          })}

          {paymentMode === 'Split' && (
            <div className="flex items-center gap-2 ml-2 text-xs">
              <input
                type="number"
                placeholder="Cash ₹"
                value={splitCash || ''}
                onChange={(e) => setSplitCash(e.target.value)}
                className="w-24 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold"
              />
              <input
                type="number"
                placeholder="UPI ₹"
                value={splitUpi || ''}
                onChange={(e) => setSplitUpi(e.target.value)}
                className="w-24 border border-slate-300 rounded-lg px-2 py-1.5 font-semibold"
              />
              <span className="text-amber-700 font-semibold">
                Udhari: {formatINR(Math.max(0, roundedTotal - (Number(splitCash) || 0) - (Number(splitUpi) || 0)))}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleGenerateBill}
          className="px-6 py-3 bg-[#1B5E32] hover:bg-[#144726] text-white font-extrabold text-sm rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>{t.billing.generateBill}</span>
        </button>
      </div>

      {/* Mobile Sticky Bottom Summary Bar + Expandable Sheet */}
      {mobileSummaryOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50 flex flex-col justify-end">
          <div className="bg-white rounded-t-2xl p-4 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="font-extrabold text-base text-[#112A1B]">Bill Summary &amp; Payment</span>
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(false)}
                className="p-2 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-700">
                <span>{t.billing.subtotal}</span>
                <span className="font-semibold">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>{t.billing.discount}</span>
                <span className="font-semibold">- {formatINR(effectiveDiscount + effectiveConcession)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.billing.roundOff}</span>
                <span>{roundOffDiff >= 0 ? `+ ₹ ${roundOffDiff}` : `- ₹ ${Math.abs(roundOffDiff)}`}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-base font-extrabold text-[#112A1B]">{t.billing.totalAmount}</span>
                <span className="text-2xl font-extrabold text-[#1B5E32]">{formatINR(roundedTotal)}</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-700 mb-2">{t.billing.paymentMode}</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'Cash', icon: Banknote },
                  { key: 'UPI', icon: Smartphone },
                  { key: 'Udhari', icon: Users },
                  { key: 'Split', icon: Split },
                ].map((mode) => {
                  const Icon = mode.icon;
                  const active = paymentMode === mode.key;
                  return (
                    <button
                      key={mode.key}
                      type="button"
                      onClick={() => setPaymentMode(mode.key)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{mode.key}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateBill}
              className="w-full min-h-[44px] py-3 bg-[#1B5E32] text-white font-extrabold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Save &amp; Generate Bill</span>
            </button>
          </div>
        </div>
      )}

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#DCE8DF] px-4 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="flex items-center gap-2 text-left cursor-pointer min-h-[44px]"
        >
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total ({cart.length} items) • {paymentMode}
            </div>
            <div className="text-xl font-extrabold text-[#1B5E32] leading-tight">
              {formatINR(roundedTotal)}
            </div>
          </div>
          <ChevronUp className="w-4 h-4 text-slate-500" />
        </button>

        <button
          type="button"
          onClick={handleGenerateBill}
          className="min-h-[44px] px-5 py-2.5 bg-[#1B5E32] hover:bg-[#144726] text-white font-extrabold text-sm rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Save</span>
        </button>
      </div>
    </div>
  );
}
