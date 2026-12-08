import React, { useState, useMemo, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Truck,
  FileText,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Save,
  ClipboardList,
  Phone,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate, todayISO } from '../utils/formatters';

export default function PurchaseEntry() {
  const { addToast } = useAppStore();

  const items = useLiveQuery(() => db.items.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const purchases = useLiveQuery(() => db.purchases.orderBy('id').reverse().toArray(), []) || [];

  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [purchaseNo, setPurchaseNo] = useState('PUR-00756');
  const [purchaseDate, setPurchaseDate] = useState(todayISO());
  const [invoiceNo, setInvoiceNo] = useState('INV-88421');
  const [billDate, setBillDate] = useState(todayISO());

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [cart, setCart] = useState([]);
  const [seededCart, setSeededCart] = useState(false);

  const [discountPct, setDiscountPct] = useState(2);
  const [remarks, setRemarks] = useState('Regular purchase for seasonal stock.');
  const [updateStockNow, setUpdateStockNow] = useState(true);
  const [showPurchaseList, setShowPurchaseList] = useState(false);

  useEffect(() => {
    if (suppliers.length > 0 && !selectedSupplierId) {
      setSelectedSupplierId(String(suppliers[0].id));
    }
  }, [suppliers, selectedSupplierId]);

  useEffect(() => {
    if (!seededCart && items.length >= 5 && cart.length === 0) {
      const urea = items.find((i) => i.name === 'Urea');
      const dap = items.find((i) => i.name === 'DAP');
      const mop = items.find((i) => i.name === 'MOP');
      if (urea && dap && mop) {
        setCart([
          { itemId: urea.id, name: urea.name, unit: urea.unit, qty: 20, purchaseRate: urea.purchaseRate },
          { itemId: dap.id, name: dap.name, unit: dap.unit, qty: 10, purchaseRate: dap.purchaseRate },
          { itemId: mop.id, name: mop.name, unit: mop.unit, qty: 15, purchaseRate: mop.purchaseRate },
        ]);
      }
      setSeededCart(true);
    }
  }, [items, seededCart, cart.length]);

  useEffect(() => {
    setPurchaseNo(`PUR-${String(755 + purchases.length).padStart(5, '0')}`);
  }, [purchases.length]);

  const activeSupplier = useMemo(
    () => suppliers.find((s) => String(s.id) === String(selectedSupplierId)),
    [suppliers, selectedSupplierId]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !(it.marathiName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, search, catFilter]);

  const addItemToPurchase = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        return prev.map((c) => (c.itemId === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          unit: item.unit,
          qty: 5,
          purchaseRate: item.purchaseRate,
        },
      ];
    });
  };

  const updateCartField = (itemId, field, val) => {
    const num = Math.max(0, Number(val) || 0);
    setCart((prev) =>
      prev.map((c) => (c.itemId === itemId ? { ...c, [field]: num } : c))
    );
  };

  const removeCartItem = (itemId) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  const totalAmount = useMemo(
    () => cart.reduce((s, c) => s + c.qty * c.purchaseRate, 0),
    [cart]
  );
  const discountAmount = Math.round((totalAmount * (Number(discountPct) || 0)) / 100);
  const netAmount = Math.max(0, totalAmount - discountAmount);

  const handleReset = () => {
    setCart([]);
    setInvoiceNo('');
    setRemarks('');
    setDiscountPct(0);
  };

  const handleSavePurchase = async () => {
    if (!activeSupplier) {
      addToast('Please select a supplier.', 'error');
      return;
    }
    if (cart.length === 0) {
      addToast('Please add at least one item to the purchase cart.', 'error');
      return;
    }

    await db.purchases.add({
      purchaseNo,
      date: purchaseDate,
      supplierId: activeSupplier.id,
      supplierName: activeSupplier.name,
      invoiceNo,
      billDate,
      items: cart.map((c) => ({ ...c, amount: c.qty * c.purchaseRate })),
      totalAmount,
      discountPercent: Number(discountPct) || 0,
      discountAmount,
      netAmount,
      remarks,
    });

    if (updateStockNow) {
      for (const line of cart) {
        const dbItem = await db.items.get(line.itemId);
        if (dbItem) {
          const nextStock = (dbItem.currentStock || 0) + line.qty;
          await db.items.update(line.itemId, {
            currentStock: nextStock,
            purchaseRate: line.purchaseRate,
          });
          await db.stockMovements.add({
            itemId: line.itemId,
            batchId: null,
            date: purchaseDate,
            type: 'Purchase',
            reference: purchaseNo,
            qty: line.qty,
            balance: nextStock,
          });
        }
      }
    }

    await db.suppliers.update(activeSupplier.id, {
      totalPurchased: (activeSupplier.totalPurchased || 0) + netAmount,
    });

    addToast(`Purchase ${purchaseNo} saved & stock updated!`);
    handleReset();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Purchase Entry</h1>
          <p className="text-xs text-slate-600 font-medium">
            Add purchase from suppliers and update stock.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPurchaseList(true)}
            className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#1B5E32]" />
            <span>Purchase List ({purchases.length})</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#1B5E32]" />
            <span>New Purchase</span>
          </button>
        </div>
      </div>

      {/* Top Row: Supplier Details & Purchase Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <Truck className="w-4 h-4 text-[#1B5E32]" />
            <span>Supplier Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Supplier Name <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold focus:outline-none focus:border-[#1B5E32]"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact No.</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#1B5E32] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  readOnly
                  value={activeSupplier?.mobile || ''}
                  className="w-full pl-8 pr-3 py-2 border border-slate-200 bg-slate-50 rounded-lg font-medium"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Address</label>
            <input
              readOnly
              value={activeSupplier?.city || ''}
              className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-lg"
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <FileText className="w-4 h-4 text-[#1B5E32]" />
            <span>Purchase Details</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Purchase No.</label>
              <input
                value={purchaseNo}
                readOnly
                className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-lg font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Purchase Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bill / Invoice No.</label>
              <input
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="e.g. INV-88421"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bill Date</label>
              <input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Add Items & Purchase Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Add Items */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <Plus className="w-4 h-4 text-[#1B5E32]" />
            <span>Add Items</span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item by name or Marathi name..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1B5E32]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', 'Seeds', 'Fertilizers', 'Pesticides'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  catFilter === cat
                    ? 'bg-[#1B5E32] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-[250px] overflow-y-auto divide-y divide-slate-100">
            {filteredItems.map((it) => (
              <div
                key={it.id}
                onClick={() => addItemToPurchase(it)}
                className="py-2 px-2 flex items-center justify-between hover:bg-emerald-50 rounded-lg cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{it.name}</div>
                  <div className="text-[11px] text-slate-500">{it.marathiName}</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] text-slate-600">
                    Stock: {it.currentStock} {it.unit}s
                  </span>
                  <span className="w-6 h-6 rounded-md border border-[#C6DEC9] text-[#1B5E32] flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Purchase Cart + Remarks + Summary */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-[#E5EFE8] flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <ShoppingCart className="w-4 h-4 text-[#1B5E32]" />
              <span>Purchase Cart</span>
            </div>

            {/* Mobile Purchase Cart Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {cart.map((c) => (
                <div key={c.itemId} className="p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => removeCartItem(c.itemId)}
                      className="p-1.5 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 items-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Qty ({c.unit})</span>
                      <input
                        type="number"
                        min="1"
                        value={c.qty}
                        onChange={(e) => updateCartField(c.itemId, 'qty', e.target.value)}
                        className="w-full min-h-[40px] text-center border border-slate-300 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Rate (₹)</span>
                      <input
                        type="number"
                        min="0"
                        value={c.purchaseRate}
                        onChange={(e) => updateCartField(c.itemId, 'purchaseRate', e.target.value)}
                        className="w-full min-h-[40px] text-right border border-slate-300 rounded-lg px-2 font-semibold"
                      />
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block">Amount</span>
                      <span className="font-extrabold text-sm text-[#1B5E32]">
                        {formatINR(c.qty * c.purchaseRate)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Unit</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Purchase Rate</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cart.map((c, idx) => (
                    <tr key={c.itemId}>
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{c.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{c.unit}</td>
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="number"
                          min="1"
                          value={c.qty}
                          onChange={(e) => updateCartField(c.itemId, 'qty', e.target.value)}
                          className="w-16 text-center border border-slate-300 rounded-md py-1 font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min="0"
                          value={c.purchaseRate}
                          onChange={(e) => updateCartField(c.itemId, 'purchaseRate', e.target.value)}
                          className="w-24 text-right border border-slate-300 rounded-md py-1 px-2 font-semibold"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {formatINR(c.qty * c.purchaseRate, 2)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeCartItem(c.itemId)}
                          className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Select items from the left panel to add to purchase cart.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Remarks & Summary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs text-xs">
              <label className="block font-bold text-slate-800 mb-2">Remarks (Optional)</label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Notes about this supplier invoice..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>

            <div className="md:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs text-xs space-y-2.5">
              <div className="flex justify-between text-slate-700">
                <span className="font-semibold">Total Amount</span>
                <span className="font-bold">{formatINR(totalAmount, 2)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Discount</span>
                  <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[11px] font-bold">%</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    className="w-14 text-right border border-slate-300 rounded px-1.5 py-0.5 font-bold"
                  />
                </div>
                <span className="text-red-600 font-bold">- {formatINR(discountAmount, 2)}</span>
              </div>
              <div className="bg-[#E3F3E7] border border-[#BFE2C6] rounded-xl px-3.5 py-2.5 flex justify-between items-center">
                <span className="font-extrabold text-sm text-[#112A1B]">Net Purchase Amount</span>
                <span className="font-extrabold text-lg text-[#1B5E32]">{formatINR(netAmount, 2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Action Bar */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={updateStockNow}
            onChange={(e) => setUpdateStockNow(e.target.checked)}
            className="w-4 h-4 accent-[#1B5E32] rounded"
          />
          <span>Update stock immediately</span>
        </label>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSavePurchase}
            className="px-6 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Purchase</span>
          </button>
        </div>
      </div>

      {/* Purchase List Modal (full screen sheet on mobile) */}
      {showPurchaseList && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-2xl sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Saved Purchases</span>
              <button type="button" onClick={() => setShowPurchaseList(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[400px] overflow-y-auto p-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Purchase No.</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Supplier</th>
                    <th className="py-2 px-3">Invoice</th>
                    <th className="py-2 px-3 text-right">Net Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-bold text-[#1B5E32]">{p.purchaseNo}</td>
                      <td className="py-2.5 px-3">{formatDisplayDate(p.date)}</td>
                      <td className="py-2.5 px-3 font-medium">{p.supplierName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.invoiceNo || '—'}</td>
                      <td className="py-2.5 px-3 text-right font-bold">{formatINR(p.netAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
