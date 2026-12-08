import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Users,
  Truck,
  Upload,
  FileSpreadsheet,
  Plus,
  Search,
  IndianRupee,
  TrendingUp,
  CalendarClock,
  LayoutGrid,
  List,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/formatters';
import { exportToExcel, readExcelRows } from '../utils/excel';

export default function CustomersSuppliers() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();
  const fileInputRef = useRef(null);

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];

  const [activeTab, setActiveTab] = useState('customers'); // 'customers' | 'suppliers'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [villageFilter, setVillageFilter] = useState('All');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    location: '',
    openingBalance: 0,
  });

  const villages = useMemo(
    () => ['All', ...Array.from(new Set(customers.map((c) => c.village).filter(Boolean)))],
    [customers]
  );

  const customerKpis = useMemo(() => {
    const totalUdhari = customers.reduce((s, c) => s + (c.udhariBalance || 0), 0);
    const withUdhari = customers.filter((c) => (c.udhariBalance || 0) > 0).length;
    const overdue = customers.filter((c) => c.overdue && (c.udhariBalance || 0) > 0).length;
    return { total: customers.length, totalUdhari, withUdhari, overdue };
  }, [customers]);

  const supplierKpis = useMemo(() => {
    const totalPayable = suppliers.reduce((s, sp) => s + (sp.balancePayable || 0), 0);
    const totalPurchased = suppliers.reduce((s, sp) => s + (sp.totalPurchased || 0), 0);
    const totalPaid = suppliers.reduce((s, sp) => s + (sp.totalPaid || 0), 0);
    return { total: suppliers.length, totalPayable, totalPurchased, totalPaid };
  }, [suppliers]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (activeTab === 'customers') {
      return customers.filter((c) => {
        if (statusFilter !== 'All' && c.status !== statusFilter) return false;
        if (villageFilter !== 'All' && c.village !== villageFilter) return false;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !(c.mobile || '').includes(q) &&
          !(c.village || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
    }
    return suppliers.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !(s.mobile || '').includes(q) &&
        !(s.city || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, customers, suppliers, search, statusFilter, villageFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredList.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    setEditingParty(null);
    setForm({ name: '', mobile: '', location: '', openingBalance: 0 });
    setShowModal(true);
  };

  const openEditModal = (party) => {
    setEditingParty(party);
    setForm({
      name: party.name,
      mobile: party.mobile || '',
      location: activeTab === 'customers' ? party.village || '' : party.city || '',
      openingBalance: activeTab === 'customers' ? party.udhariBalance || 0 : party.balancePayable || 0,
    });
    setShowModal(true);
  };

  const handleSaveParty = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const bal = Number(form.openingBalance) || 0;

    if (activeTab === 'customers') {
      if (editingParty) {
        await db.customers.update(editingParty.id, {
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          village: form.location.trim() || 'Bhadgaon',
          udhariBalance: bal,
          status: bal > 0 ? 'Udhari' : 'Cleared',
        });
        addToast(`Updated customer ${form.name}`);
      } else {
        await db.customers.add({
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          village: form.location.trim() || 'Bhadgaon',
          totalPurchase: bal,
          totalPaid: 0,
          udhariBalance: bal,
          status: bal > 0 ? 'Udhari' : 'Cleared',
          overdue: false,
        });
        addToast(`Added customer ${form.name}`);
      }
    } else {
      if (editingParty) {
        await db.suppliers.update(editingParty.id, {
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          city: form.location.trim(),
          balancePayable: bal,
        });
        addToast(`Updated supplier ${form.name}`);
      } else {
        await db.suppliers.add({
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          city: form.location.trim() || 'Jalgaon',
          totalPurchased: bal,
          totalPaid: 0,
          balancePayable: bal,
        });
        addToast(`Added supplier ${form.name}`);
      }
    }
    setShowModal(false);
  };

  const handleDeleteParty = async (party) => {
    if (!window.confirm(`Delete "${party.name}"?`)) return;
    if (activeTab === 'customers') await db.customers.delete(party.id);
    else await db.suppliers.delete(party.id);
    addToast(`Deleted ${party.name}`);
  };

  const handleExport = async () => {
    await exportToExcel(filteredList, activeTab, `Nisarg_Agro_${activeTab}.xlsx`);
    addToast(`Exported ${activeTab} to Excel`);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await readExcelRows(file);
      let count = 0;
      for (const r of rows) {
        const name = r.name || r['Customer Name'] || r['Supplier Name'];
        if (!name) continue;
        if (activeTab === 'customers') {
          await db.customers.add({
            name: String(name),
            mobile: String(r.mobile || r['Mobile No.'] || ''),
            village: String(r.village || r.Village || 'Bhadgaon'),
            totalPurchase: Number(r.totalPurchase) || 0,
            totalPaid: Number(r.totalPaid) || 0,
            udhariBalance: Number(r.udhariBalance) || 0,
            status: Number(r.udhariBalance) > 0 ? 'Udhari' : 'Cleared',
            overdue: false,
          });
        } else {
          await db.suppliers.add({
            name: String(name),
            mobile: String(r.mobile || ''),
            city: String(r.city || 'Jalgaon'),
            totalPurchased: Number(r.totalPurchased) || 0,
            totalPaid: Number(r.totalPaid) || 0,
            balancePayable: Number(r.balancePayable) || 0,
          });
        }
        count++;
      }
      addToast(`Imported ${count} ${activeTab}`);
    } catch {
      addToast('Failed to import Excel file', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
            Customers &amp; Suppliers
          </h1>
          <p className="text-xs text-slate-600 font-medium">
            Manage your customers (udhari) and suppliers (purchase).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Import Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Party</span>
          </button>
        </div>
      </div>

      {/* Tabs: Customers vs Suppliers */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setActiveTab('customers');
            setPage(1);
          }}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-all ${
            activeTab === 'customers'
              ? 'bg-[#1B5E32] text-white border-[#1B5E32] shadow-xs'
              : 'bg-white text-slate-700 border-[#D7E4DB] hover:bg-emerald-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Customers ({customers.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('suppliers');
            setPage(1);
          }}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-all ${
            activeTab === 'suppliers'
              ? 'bg-[#1B5E32] text-white border-[#1B5E32] shadow-xs'
              : 'bg-white text-slate-700 border-[#D7E4DB] hover:bg-emerald-50'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Suppliers ({suppliers.length})</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      {activeTab === 'customers' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Customers', val: customerKpis.total, icon: Users, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
            { label: 'Total Udhari', val: formatINR(customerKpis.totalUdhari), icon: IndianRupee, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
            { label: 'Customers with Udhari', val: customerKpis.withUdhari, icon: TrendingUp, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
            { label: 'Overdue Udhari', val: customerKpis.overdue, icon: CalendarClock, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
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
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Total Suppliers', val: supplierKpis.total, icon: Truck, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
            { label: 'Total Payable', val: formatINR(supplierKpis.totalPayable), icon: IndianRupee, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
            { label: 'Total Purchased', val: formatINR(supplierKpis.totalPurchased), icon: TrendingUp, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
            { label: 'Total Paid', val: formatINR(supplierKpis.totalPaid), icon: CalendarClock, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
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
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-3 flex flex-wrap items-center gap-2.5 shadow-2xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, mobile or village..."
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs focus:outline-none focus:border-[#1B5E32]"
          />
        </div>

        {activeTab === 'customers' && (
          <>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="All">Udhari Status</option>
              <option value="Udhari">Udhari</option>
              <option value="Cleared">Cleared</option>
            </select>

            <select
              value={villageFilter}
              onChange={(e) => {
                setVillageFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700 focus:outline-none"
            >
              {villages.map((v) => (
                <option key={v} value={v}>
                  {v === 'All' ? 'All Villages' : v}
                </option>
              ))}
            </select>
          </>
        )}

        <div className="flex items-center border border-[#D7E4DB] rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`p-1.5 cursor-pointer ${viewMode === 'table' ? 'bg-[#1B5E32] text-white' : 'bg-white text-slate-600'}`}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 cursor-pointer ${viewMode === 'grid' ? 'bg-[#1B5E32] text-white' : 'bg-white text-slate-600'}`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table or Card Grid */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                <tr>
                  <th className="py-3 px-3 font-bold">#</th>
                  <th className="py-3 px-3 font-bold">
                    {activeTab === 'customers' ? 'Customer Name' : 'Supplier Name'}
                  </th>
                  <th className="py-3 px-3 font-bold">Mobile No.</th>
                  <th className="py-3 px-3 font-bold">
                    {activeTab === 'customers' ? 'Village' : 'City / Address'}
                  </th>
                  <th className="py-3 px-3 font-bold text-right">
                    {activeTab === 'customers' ? 'Total Purchase' : 'Total Purchased'}
                  </th>
                  <th className="py-3 px-3 font-bold text-right">Total Paid</th>
                  <th className="py-3 px-3 font-bold text-right">
                    {activeTab === 'customers' ? 'Udhari Balance' : 'Balance Payable'}
                  </th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-3 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((p, idx) => {
                  const bal = activeTab === 'customers' ? p.udhariBalance : p.balancePayable;
                  const isDue = (bal || 0) > 0;
                  return (
                    <tr key={p.id} className="hover:bg-emerald-50/40">
                      <td className="py-2.5 px-3 text-slate-500">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-3 text-slate-700">{p.mobile}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {activeTab === 'customers' ? p.village : p.city}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {formatINR(activeTab === 'customers' ? p.totalPurchase : p.totalPurchased)}
                      </td>
                      <td className="py-2.5 px-3 text-right">{formatINR(p.totalPaid)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {formatINR(bal)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isDue ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isDue ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          {activeTab === 'customers'
                            ? isDue
                              ? 'Udhari'
                              : 'Cleared'
                            : isDue
                            ? 'Payable'
                            : 'Settled'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              activeTab === 'customers' ? navigate(`/customers/${p.id}`) : openEditModal(p)
                            }
                            title={activeTab === 'customers' ? 'View Customer Profile' : 'View / Edit'}
                            className="p-1.5 rounded-lg hover:bg-blue-100 text-slate-600 hover:text-blue-700 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="Edit Party"
                            className="p-1.5 rounded-lg hover:bg-emerald-100 text-slate-600 hover:text-[#1B5E32] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteParty(p)}
                            title="Delete"
                            className="p-1.5 rounded-lg hover:bg-red-100 text-slate-400 hover:text-red-600 cursor-pointer"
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

          <div className="px-4 py-3 border-t border-[#E5EFE8] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              Showing {filteredList.length === 0 ? 0 : (safePage - 1) * pageSize + 1} –{' '}
              {Math.min(safePage * pageSize, filteredList.length)} of {filteredList.length} {activeTab}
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {paginated.map((p) => {
            const bal = activeTab === 'customers' ? p.udhariBalance : p.balancePayable;
            return (
              <div
                key={p.id}
                className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900">{p.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      bal > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {bal > 0 ? 'Balance Due' : 'Cleared'}
                  </span>
                </div>
                <div className="text-slate-600">
                  {p.mobile} • {activeTab === 'customers' ? p.village : p.city}
                </div>
                <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-slate-500">Balance</span>
                  <span className="font-extrabold text-sm text-[#1B5E32]">{formatINR(bal)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Party Modal (full screen sheet on mobile) */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-md sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">
                {editingParty ? 'Edit' : 'Add'} {activeTab === 'customers' ? 'Customer' : 'Supplier'}
              </span>
              <button type="button" onClick={() => setShowModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveParty} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Party Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile No.</label>
                <input
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {activeTab === 'customers' ? 'Village' : 'City / Address'}
                </label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder={activeTab === 'customers' ? 'e.g. Bhadgaon' : 'e.g. Jalgaon'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {activeTab === 'customers' ? 'Udhari Balance (₹)' : 'Payable Balance (₹)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.openingBalance}
                  onChange={(e) => setForm({ ...form, openingBalance: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Party
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
