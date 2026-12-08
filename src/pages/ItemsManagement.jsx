import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Package,
  Sprout,
  FlaskConical,
  ShieldAlert,
  Upload,
  FileSpreadsheet,
  Plus,
  Search,
  Pencil,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatStockUnit, getStockStatus } from '../utils/formatters';
import { exportToExcel, readExcelRows } from '../utils/excel';

export default function ItemsManagement() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();
  const fileInputRef = useRef(null);

  const items = useLiveQuery(() => db.items.toArray(), []) || [];

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const companies = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.company).filter(Boolean)))],
    [items]
  );

  const counts = useMemo(() => {
    return {
      total: items.length,
      seeds: items.filter((i) => i.category === 'Seeds').length,
      fertilizers: items.filter((i) => i.category === 'Fertilizers').length,
      pesticides: items.filter((i) => i.category === 'Pesticides').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const status = getStockStatus(it.currentStock, it.minStock);
      if (categoryFilter !== 'All' && it.category !== categoryFilter) return false;
      if (companyFilter !== 'All' && it.company !== companyFilter) return false;
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (
        q &&
        !it.name.toLowerCase().includes(q) &&
        !(it.marathiName || '').toLowerCase().includes(q) &&
        !(it.company || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, categoryFilter, companyFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExportExcel = async () => {
    const rows = filtered.map((it, idx) => ({
      '#': idx + 1,
      'Item Code': it.itemCode,
      'Item Name': it.name,
      'Marathi Name': it.marathiName,
      Company: it.company,
      Category: it.category,
      Unit: it.unit,
      'Pack Size': it.packSize,
      'Purchase Rate': it.purchaseRate,
      'Sale Rate': it.saleRate,
      MRP: it.mrp,
      'Available Stock': it.currentStock,
      Status: getStockStatus(it.currentStock, it.minStock),
    }));
    await exportToExcel(rows, 'Items', 'Nisarg_Agro_Items.xlsx');
    addToast('Exported items to Nisarg_Agro_Items.xlsx');
  };

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await readExcelRows(file);
      let imported = 0;
      for (const r of rows) {
        const name = r['Item Name'] || r.name || r.Name;
        if (!name) continue;
        await db.items.add({
          itemCode: r['Item Code'] || `ITM${String(items.length + imported + 1).padStart(4, '0')}`,
          name: String(name),
          marathiName: r['Marathi Name'] || String(name),
          company: r.Company || 'Local',
          category: r.Category || 'Seeds',
          unit: r.Unit || 'Bag',
          packSize: r['Pack Size'] || '10 kg',
          purchaseRate: Number(r['Purchase Rate']) || 100,
          saleRate: Number(r['Sale Rate']) || 120,
          mrp: Number(r.MRP) || 140,
          openingStock: Number(r['Available Stock']) || 10,
          currentStock: Number(r['Available Stock']) || 10,
          minStock: 5,
          batchTracking: false,
          barcode: String(8901234560000 + items.length + imported + 1),
          description: '',
          imageUrl: '',
        });
        imported++;
      }
      addToast(`Imported ${imported} items from Excel`);
    } catch {
      addToast('Could not parse Excel file', 'error');
    }
    e.target.value = '';
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from inventory?`)) return;
    await db.items.delete(item.id);
    addToast(`Deleted ${item.name}`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Items Management</h1>
          <p className="text-xs text-slate-600 font-medium">
            Manage seeds, fertilizers, pesticides, and their selling prices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportExcel}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Import Items</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/items/new')}
            className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Item</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Items', val: counts.total, icon: Package, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconColor: 'text-emerald-700 bg-emerald-100' },
          { label: 'Seeds', val: counts.seeds, icon: Sprout, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconColor: 'text-blue-700 bg-blue-100' },
          { label: 'Fertilizers', val: counts.fertilizers, icon: FlaskConical, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconColor: 'text-amber-700 bg-amber-100' },
          { label: 'Pesticides', val: counts.pesticides, icon: ShieldAlert, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconColor: 'text-rose-700 bg-rose-100' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.iconColor}`}>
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
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Seeds', 'Fertilizers', 'Pesticides'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategoryFilter(cat);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#1B5E32] text-white'
                  : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 border border-slate-200'
              }`}
            >
              {cat === 'All' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        <select
          value={companyFilter}
          onChange={(e) => {
            setCompanyFilter(e.target.value);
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
          <option value="All">Stock Status</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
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

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="md:hidden space-y-2.5">
        {paginated.map((it) => {
          const status = getStockStatus(it.currentStock, it.minStock);
          const statusClass =
            status === 'In Stock'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : status === 'Low Stock'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-red-50 text-red-700 border-red-200';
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
                  <div className="font-extrabold text-sm text-[#1B5E32]">{formatINR(it.saleRate)}</div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {formatStockUnit(it.currentStock, it.unit)}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusClass}`}>
                  {status}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/items/edit/${it.id}`)}
                    className="p-2 rounded-lg bg-emerald-50 text-[#1B5E32] cursor-pointer"
                    aria-label="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/batches/${it.id}`)}
                    className="p-2 rounded-lg bg-blue-50 text-blue-700 cursor-pointer"
                    aria-label="View Batches"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(it)}
                    className="p-2 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
                <th className="py-3 px-3 font-bold text-right">Purchase Rate</th>
                <th className="py-3 px-3 font-bold text-right">Sale Rate</th>
                <th className="py-3 px-3 font-bold text-right">MRP</th>
                <th className="py-3 px-3 font-bold">Available Stock</th>
                <th className="py-3 px-3 font-bold">Status</th>
                <th className="py-3 px-3 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((it, idx) => {
                const status = getStockStatus(it.currentStock, it.minStock);
                const catClass =
                  it.category === 'Seeds'
                    ? 'bg-emerald-100 text-emerald-800'
                    : it.category === 'Fertilizers'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800';
                const statusClass =
                  status === 'In Stock'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : status === 'Low Stock'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-red-50 text-red-700 border-red-200';
                const dotColor =
                  status === 'In Stock'
                    ? 'bg-emerald-500'
                    : status === 'Low Stock'
                    ? 'bg-amber-500'
                    : 'bg-red-500';

                return (
                  <tr key={it.id} className="hover:bg-emerald-50/40 transition-colors">
                    <td className="py-2.5 px-3 text-slate-500">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{it.name}</td>
                    <td className="py-2.5 px-3 text-slate-700 font-medium">{it.marathiName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{it.company}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${catClass}`}>
                        {it.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{it.unit}</td>
                    <td className="py-2.5 px-3 text-right text-slate-700">{formatINR(it.purchaseRate)}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatINR(it.saleRate)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600">{formatINR(it.mrp)}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {formatStockUnit(it.currentStock, it.unit)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        {status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/items/edit/${it.id}`)}
                          title="Edit Item"
                          className="p-1.5 rounded-lg hover:bg-emerald-100 text-slate-600 hover:text-[#1B5E32] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/batches/${it.id}`)}
                          title="Batch & Stock Details"
                          className="p-1.5 rounded-lg hover:bg-blue-100 text-slate-600 hover:text-blue-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(it)}
                          title="Delete Item"
                          className="p-1.5 rounded-lg hover:bg-red-100 text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Items per page:</span>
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
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-emerald-50 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={`w-7 h-7 rounded-lg font-bold text-xs cursor-pointer ${
                    pNum === safePage
                      ? 'bg-[#1B5E32] text-white'
                      : 'border border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-emerald-50 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
