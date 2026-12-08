import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Pencil,
  Layers,
  Box,
  Calendar,
  AlertTriangle,
  Plus,
  Trash2,
  TrendingUp,
  BarChart3,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate, formatStockUnit, todayISO } from '../utils/formatters';
import ProductThumbnail from '../components/common/ProductThumbnail';

function getBatchStatus(expiryDate) {
  if (!expiryDate) return 'In Stock';
  const now = new Date();
  const exp = new Date(expiryDate);
  const diffDays = (exp - now) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'Expired';
  if (diffDays <= 120) return 'Expiring Soon';
  return 'In Stock';
}

export default function BatchStockDetails() {
  const { id } = useParams();
  const itemId = Number(id);
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const item = useLiveQuery(() => db.items.get(itemId), [itemId]);
  const batches = useLiveQuery(() => db.batches.where('itemId').equals(itemId).toArray(), [itemId]) || [];
  const movements = useLiveQuery(() => db.stockMovements.where('itemId').equals(itemId).toArray(), [itemId]) || [];

  const [showAddBatch, setShowAddBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({
    batchNo: '',
    mfgDate: todayISO(),
    expiryDate: '2027-06-30',
    openingStock: 10,
  });

  const stats = useMemo(() => {
    const totalBatches = batches.length;
    const sortedExp = [...batches]
      .filter((b) => b.expiryDate)
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    const nearestExpiry = sortedExp[0]?.expiryDate || null;
    const expiredCount = batches.filter((b) => getBatchStatus(b.expiryDate) === 'Expired').length;
    return { totalBatches, nearestExpiry, expiredCount };
  }, [batches]);

  const handleAddBatch = async (e) => {
    e.preventDefault();
    if (!batchForm.batchNo.trim() || !item) return;
    const qty = Number(batchForm.openingStock) || 0;
    await db.batches.add({
      itemId: item.id,
      batchNo: batchForm.batchNo.trim(),
      mfgDate: batchForm.mfgDate,
      expiryDate: batchForm.expiryDate,
      purchaseRate: item.purchaseRate,
      saleRate: item.saleRate,
      mrp: item.mrp,
      openingStock: qty,
      currentStock: qty,
    });
    const nextStock = (item.currentStock || 0) + qty;
    await db.items.update(item.id, { currentStock: nextStock });
    await db.stockMovements.add({
      itemId: item.id,
      batchId: null,
      date: todayISO(),
      type: 'Purchase',
      reference: `BATCH-${batchForm.batchNo.trim()}`,
      qty,
      balance: nextStock,
    });
    addToast(`Added batch ${batchForm.batchNo}`);
    setShowAddBatch(false);
    setBatchForm({ batchNo: '', mfgDate: todayISO(), expiryDate: '2027-06-30', openingStock: 10 });
  };

  const handleDeleteBatch = async (batch) => {
    if (!window.confirm(`Delete batch ${batch.batchNo}?`)) return;
    await db.batches.delete(batch.id);
    addToast(`Removed batch ${batch.batchNo}`);
  };

  if (!item) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-8 text-center">
        <p className="text-slate-600 text-sm">Loading item details...</p>
      </div>
    );
  }

  const totalPurchases = movements
    .filter((m) => m.qty > 0)
    .reduce((s, m) => s + m.qty, 0);
  const totalSales = movements
    .filter((m) => m.qty < 0)
    .reduce((s, m) => s + Math.abs(m.qty), 0);

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div>
        <button
          type="button"
          onClick={() => navigate('/items')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B5E32] mb-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Items Management</span>
          <span className="text-slate-400">&gt;</span>
          <span className="text-slate-900">Batch &amp; Stock Details</span>
        </button>
        <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
          Batch &amp; Stock Details
        </h1>
        <p className="text-xs text-slate-600 font-medium">
          View batch-wise stock, expiry, and other details for the selected item.
        </p>
      </div>

      {/* Item Summary Banner */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ProductThumbnail item={item} size="lg" />
          <div>
            <h2 className="text-xl font-extrabold text-[#112A1B]">{item.name}</h2>
            <p className="text-sm text-slate-600 font-medium">{item.marathiName}</p>
            <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold">
              {item.category}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-6 text-xs">
          <div>
            <div className="text-slate-500">Company</div>
            <div className="font-bold text-slate-900 mt-0.5">{item.company}</div>
          </div>
          <div>
            <div className="text-slate-500">Unit</div>
            <div className="font-bold text-slate-900 mt-0.5">{item.unit}</div>
          </div>
          <div>
            <div className="text-slate-500">Purchase Rate</div>
            <div className="font-bold text-slate-900 mt-0.5">{formatINR(item.purchaseRate)}</div>
          </div>
          <div>
            <div className="text-slate-500">Sale Rate</div>
            <div className="font-bold text-slate-900 mt-0.5">{formatINR(item.saleRate)}</div>
          </div>
          <div>
            <div className="text-slate-500">MRP</div>
            <div className="font-bold text-slate-900 mt-0.5">{formatINR(item.mrp)}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/items/edit/${item.id}`)}
          className="px-4 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-[#1B5E32] flex items-center gap-1.5 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit Item</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Stock', val: formatStockUnit(item.currentStock, item.unit), icon: Layers, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Total Batches', val: stats.totalBatches, icon: Box, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
          { label: 'Nearest Expiry', val: stats.nearestExpiry ? formatDisplayDate(stats.nearestExpiry) : 'N/A', icon: Calendar, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
          { label: 'Expired Batches', val: stats.expiredCount, icon: AlertTriangle, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">{c.label}</div>
                <div className="text-xl font-extrabold text-[#112A1B]">{c.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Batch-wise Stock Details Table */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-[#E5EFE8] flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <Box className="w-4 h-4 text-[#1B5E32]" />
            <span>Batch-wise Stock Details</span>
          </div>
          <button
            type="button"
            onClick={() => setShowAddBatch(true)}
            className="px-3.5 py-1.5 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Batch</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
              <tr>
                <th className="py-2.5 px-3 font-bold">#</th>
                <th className="py-2.5 px-3 font-bold">Batch No.</th>
                <th className="py-2.5 px-3 font-bold">Mfg. Date</th>
                <th className="py-2.5 px-3 font-bold">Expiry Date</th>
                <th className="py-2.5 px-3 font-bold text-right">Purchase Rate</th>
                <th className="py-2.5 px-3 font-bold text-right">Sale Rate</th>
                <th className="py-2.5 px-3 font-bold text-right">MRP</th>
                <th className="py-2.5 px-3 font-bold">Opening Stock</th>
                <th className="py-2.5 px-3 font-bold">Current Stock</th>
                <th className="py-2.5 px-3 font-bold">Status</th>
                <th className="py-2.5 px-3 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b, i) => {
                const status = getBatchStatus(b.expiryDate);
                return (
                  <tr key={b.id} className="hover:bg-emerald-50/40">
                    <td className="py-2.5 px-3 text-slate-500">{i + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{b.batchNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{formatDisplayDate(b.mfgDate)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          status === 'Expiring Soon'
                            ? 'bg-amber-100 text-amber-800'
                            : status === 'Expired'
                            ? 'bg-red-100 text-red-800'
                            : 'text-slate-700'
                        }`}
                      >
                        {formatDisplayDate(b.expiryDate)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">{formatINR(b.purchaseRate)}</td>
                    <td className="py-2.5 px-3 text-right font-bold">{formatINR(b.saleRate)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600">{formatINR(b.mrp)}</td>
                    <td className="py-2.5 px-3">{formatStockUnit(b.openingStock, item.unit)}</td>
                    <td className="py-2.5 px-3 font-bold">{formatStockUnit(b.currentStock, item.unit)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          status === 'In Stock'
                            ? 'bg-emerald-50 text-emerald-700'
                            : status === 'Expiring Soon'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            status === 'In Stock'
                              ? 'bg-emerald-500'
                              : status === 'Expiring Soon'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          }`}
                        />
                        {status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteBatch(b)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {batches.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-6 text-center text-slate-400">
                    No batches recorded for this item yet. Click &quot;+ Add New Batch&quot; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Row: Stock Movement & Stock Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-[#E5EFE8] flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <TrendingUp className="w-4 h-4 text-[#1B5E32]" />
            <span>Stock Movement</span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F6FBF7] text-slate-600 border-b border-[#E5EFE8]">
              <tr>
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Reference</th>
                <th className="py-2 px-3 text-right">Qty</th>
                <th className="py-2 px-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 px-3 text-slate-700">{formatDisplayDate(m.date)}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                        m.type === 'Purchase'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {m.type}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-medium text-slate-800">{m.reference}</td>
                  <td
                    className={`py-2 px-3 text-right font-bold ${
                      m.qty >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {m.qty >= 0 ? `+${m.qty}` : m.qty} {item.unit}s
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-slate-800">
                    {formatStockUnit(m.balance, item.unit)}
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No recent stock movements logged.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <BarChart3 className="w-4 h-4 text-[#1B5E32]" />
            <span>Stock Summary</span>
          </div>
          <div className="space-y-2.5">
            <div className="flex justify-between text-slate-700">
              <span>Opening Stock</span>
              <span className="font-bold">{formatStockUnit(item.openingStock, item.unit)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Total Purchases</span>
              <span className="font-bold">+{formatStockUnit(totalPurchases, item.unit)}</span>
            </div>
            <div className="flex justify-between text-red-600">
              <span>Total Sales</span>
              <span className="font-bold">-{formatStockUnit(totalSales, item.unit)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Adjustment</span>
              <span className="font-bold">+0 {item.unit}s</span>
            </div>
            <div className="mt-2 bg-[#E3F3E7] border border-[#BFE2C6] rounded-xl px-3.5 py-2.5 flex justify-between items-center">
              <span className="font-extrabold text-sm text-[#112A1B]">Current Stock</span>
              <span className="font-extrabold text-base text-[#1B5E32]">
                {formatStockUnit(item.currentStock, item.unit)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Batch Modal (full screen sheet on mobile) */}
      {showAddBatch && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-md sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Add New Batch — {item.name}</span>
              <button type="button" onClick={() => setShowAddBatch(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddBatch} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Batch No. *</label>
                <input
                  required
                  value={batchForm.batchNo}
                  onChange={(e) => setBatchForm({ ...batchForm, batchNo: e.target.value })}
                  placeholder="e.g. SYB-2501D"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mfg. Date</label>
                  <input
                    type="date"
                    value={batchForm.mfgDate}
                    onChange={(e) => setBatchForm({ ...batchForm, mfgDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={batchForm.expiryDate}
                    onChange={(e) => setBatchForm({ ...batchForm, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity ({item.unit})</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={batchForm.openingStock}
                  onChange={(e) => setBatchForm({ ...batchForm, openingStock: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBatch(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
