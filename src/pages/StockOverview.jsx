import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  AlertTriangle,
  FileSpreadsheet,
  Layers,
  Box,
  Ban,
  Search,
  Eye,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatNumberIN, formatStockUnit, getStockStatus, todayISO } from '../utils/formatters';
import { exportToExcel } from '../utils/excel';

export default function StockOverview() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const items = useLiveQuery(() => db.items.toArray(), []) || [];

  const [catFilter, setCatFilter] = useState('All');
  const [compFilter, setCompFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustQty, setAdjustQty] = useState(0);

  const companies = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.company).filter(Boolean)))],
    [items]
  );

  const summary = useMemo(() => {
    let totalValue = 0;
    let totalUnits = 0;
    let lowCount = 0;
    let outCount = 0;
    const catTotals = { Seeds: 0, Fertilizers: 0, Pesticides: 0 };

    for (const it of items) {
      const val = (it.currentStock || 0) * (it.purchaseRate || 0);
      totalValue += val;
      totalUnits += it.currentStock || 0;
      const st = getStockStatus(it.currentStock, it.minStock);
      if (st === 'Low Stock') lowCount++;
      if (st === 'Out of Stock') outCount++;
      if (catTotals[it.category] !== undefined) {
        catTotals[it.category] += val;
      }
    }

    const catChart = [
      { name: 'Seeds', value: catTotals.Seeds, color: '#1B5E32' },
      { name: 'Fertilizers', value: catTotals.Fertilizers, color: '#D97706' },
      { name: 'Pesticides', value: catTotals.Pesticides, color: '#2563EB' },
    ];

    return { totalValue, totalUnits, lowCount, outCount, catChart };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const status = getStockStatus(it.currentStock, it.minStock);
      if (catFilter !== 'All' && it.category !== catFilter) return false;
      if (compFilter !== 'All' && it.company !== compFilter) return false;
      if (statusFilter === 'Alerts' && status === 'In Stock') return false;
      if (statusFilter !== 'All' && statusFilter !== 'Alerts' && status !== statusFilter) return false;
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !(it.marathiName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, catFilter, compFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const alertItems = useMemo(
    () => items.filter((it) => getStockStatus(it.currentStock, it.minStock) !== 'In Stock'),
    [items]
  );

  const handleExport = async () => {
    const rows = filtered.map((it, idx) => ({
      '#': idx + 1,
      'Item Name': it.name,
      'Marathi Name': it.marathiName,
      Company: it.company,
      Category: it.category,
      Unit: it.unit,
      'Current Stock': it.currentStock,
      'Min. Stock': it.minStock,
      'Stock Value (INR)': (it.currentStock || 0) * (it.purchaseRate || 0),
      Status: getStockStatus(it.currentStock, it.minStock),
    }));
    await exportToExcel(rows, 'StockOverview', 'Nisarg_Agro_Stock_Overview.xlsx');
    addToast('Exported stock overview to Excel');
  };

  const handleSaveAdjust = async (e) => {
    e.preventDefault();
    if (!adjustItem) return;
    const nextStock = Math.max(0, Number(adjustQty) || 0);
    const diff = nextStock - (adjustItem.currentStock || 0);
    await db.items.update(adjustItem.id, { currentStock: nextStock });
    await db.stockMovements.add({
      itemId: adjustItem.id,
      batchId: null,
      date: todayISO(),
      type: diff >= 0 ? 'Purchase' : 'Sale',
      reference: 'MANUAL-ADJ',
      qty: diff,
      balance: nextStock,
    });
    addToast(`Adjusted ${adjustItem.name} stock to ${nextStock} ${adjustItem.unit}`);
    setAdjustItem(null);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Stock Overview</h1>
          <p className="text-xs text-slate-600 font-medium">
            Check current stock, batch-wise stock, and stock value.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Stock Summary</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('Alerts');
              setPage(1);
            }}
            className="px-3.5 py-2 bg-white hover:bg-amber-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Stock Alerts ({alertItems.length})</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Stock Value', val: formatINR(summary.totalValue), icon: Layers, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Total Stock', val: `${formatNumberIN(summary.totalUnits)} Units`, icon: Box, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
          { label: 'Low Stock Items', val: summary.lowCount, icon: AlertTriangle, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
          { label: 'Out of Stock Items', val: summary.outCount, icon: Ban, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">{c.label}</div>
                <div className="text-2xl font-extrabold text-[#112A1B]">{c.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-3 flex flex-wrap items-center gap-2.5 shadow-2xs">
        <select
          value={catFilter}
          onChange={(e) => {
            setCatFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
        >
          <option value="All">All Categories</option>
          <option value="Seeds">Seeds</option>
          <option value="Fertilizers">Fertilizers</option>
          <option value="Pesticides">Pesticides</option>
        </select>

        <select
          value={compFilter}
          onChange={(e) => {
            setCompFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
        >
          {companies.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Companies' : c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
        >
          <option value="All">All Stock Status</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
          <option value="Alerts">Alerts (Low &amp; Out)</option>
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by item name or Marathi name..."
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs focus:outline-none focus:border-[#1B5E32]"
          />
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {paginated.map((it) => {
          const status = getStockStatus(it.currentStock, it.minStock);
          const stockVal = (it.currentStock || 0) * (it.purchaseRate || 0);
          return (
            <div key={it.id} className="bg-white rounded-xl border border-[#DCE8DF] p-3.5 shadow-2xs space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{it.name}</div>
                  <div className="text-xs text-slate-600 truncate">
                    {it.marathiName} • {it.company}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-sm text-[#1B5E32]">{formatINR(stockVal)}</div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {formatStockUnit(it.currentStock, it.unit)}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    status === 'In Stock'
                      ? 'bg-emerald-50 text-emerald-700'
                      : status === 'Low Stock'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {status}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/batches/${it.id}`)}
                    className="p-2 rounded-lg bg-blue-50 text-blue-700 cursor-pointer"
                    aria-label="View Batch"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustItem(it);
                      setAdjustQty(it.currentStock || 0);
                    }}
                    className="p-2 rounded-lg bg-emerald-50 text-[#1B5E32] cursor-pointer"
                    aria-label="Adjust Stock"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
              <tr>
                <th className="py-3 px-3 font-bold">#</th>
                <th className="py-3 px-3 font-bold">Item Name</th>
                <th className="py-3 px-3 font-bold">Marathi Name</th>
                <th className="py-3 px-3 font-bold">Company</th>
                <th className="py-3 px-3 font-bold">Category</th>
                <th className="py-3 px-3 font-bold">Unit</th>
                <th className="py-3 px-3 font-bold">Current Stock</th>
                <th className="py-3 px-3 font-bold">Min. Stock</th>
                <th className="py-3 px-3 font-bold text-right">Stock Value (₹)</th>
                <th className="py-3 px-3 font-bold">Status</th>
                <th className="py-3 px-3 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((it, idx) => {
                const status = getStockStatus(it.currentStock, it.minStock);
                const stockVal = (it.currentStock || 0) * (it.purchaseRate || 0);
                const catClass =
                  it.category === 'Seeds'
                    ? 'bg-emerald-100 text-emerald-800'
                    : it.category === 'Fertilizers'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800';
                const statusClass =
                  status === 'In Stock'
                    ? 'bg-emerald-50 text-emerald-700'
                    : status === 'Low Stock'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-red-50 text-red-700';
                const dotClass =
                  status === 'In Stock'
                    ? 'bg-emerald-500'
                    : status === 'Low Stock'
                    ? 'bg-amber-500'
                    : 'bg-red-500';

                return (
                  <tr key={it.id} className="hover:bg-emerald-50/40">
                    <td className="py-2.5 px-3 text-slate-500">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{it.name}</td>
                    <td className="py-2.5 px-3 text-slate-700">{it.marathiName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{it.company}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${catClass}`}>
                        {it.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{it.unit}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {formatStockUnit(it.currentStock, it.unit)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {formatStockUnit(it.minStock, it.unit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {formatNumberIN(stockVal)}.00
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                        {status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/batches/${it.id}`)}
                          title="View Batch Details"
                          className="p-1.5 rounded-lg hover:bg-blue-100 text-slate-600 hover:text-blue-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustItem(it);
                            setAdjustQty(it.currentStock || 0);
                          }}
                          title="Adjust Stock"
                          className="p-1.5 rounded-lg hover:bg-emerald-100 text-slate-600 hover:text-[#1B5E32] cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#E5EFE8] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1} –{' '}
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} items
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="border border-slate-300 rounded-md px-2 py-1 bg-white font-semibold"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-bold text-slate-800">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Stock Alerts & Category-wise Stock Value */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Stock Alerts</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('Alerts');
                setPage(1);
              }}
              className="text-xs font-semibold text-[#1B5E32] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All Alerts</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <ul className="space-y-2.5 text-xs">
            {alertItems.slice(0, 4).map((it) => {
              const isOut = (it.currentStock || 0) <= 0;
              return (
                <li key={it.id} className="flex items-center gap-2.5 text-slate-800">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOut ? 'bg-red-500' : 'bg-amber-500'}`} />
                  <span>
                    <strong>{it.name}</strong> –{' '}
                    {isOut
                      ? 'Out of stock'
                      : `Low stock (${formatStockUnit(it.currentStock, it.unit)} left, Min: ${formatStockUnit(it.minStock, it.unit)})`}
                  </span>
                </li>
              );
            })}
            {alertItems.length === 0 && (
              <li className="text-emerald-700 font-medium">All items are sufficiently stocked!</li>
            )}
          </ul>
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B] mb-2">
            <Layers className="w-4 h-4 text-[#1B5E32]" />
            <span>Category-wise Stock Value</span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="relative w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.catChart.filter((c) => c.value > 0)}
                    dataKey="value"
                    innerRadius={44}
                    outerRadius={68}
                    paddingAngle={2}
                  >
                    {summary.catChart.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-xs font-extrabold text-[#112A1B]">
                  {formatINR(summary.totalValue)}
                </span>
                <span className="text-[10px] text-slate-500">Total Value</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 text-xs">
              {summary.catChart.map((c) => {
                const pct = summary.totalValue
                  ? ((c.value / summary.totalValue) * 100).toFixed(1)
                  : '0.0';
                return (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-xs shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="font-semibold text-slate-700">{c.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-900">{formatINR(c.value)}</span>
                      <span className="text-slate-500 ml-1.5">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Adjust Stock Modal (full screen sheet on mobile) */}
      {adjustItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-sm sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Adjust Stock — {adjustItem.name}</span>
              <button type="button" onClick={() => setAdjustItem(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAdjust} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Stock Quantity ({adjustItem.unit})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustItem(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
