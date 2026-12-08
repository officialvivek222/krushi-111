import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Pencil,
  IndianRupee,
  FilePlus2,
  Phone,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  Wallet,
  ShoppingCart,
  Scale,
  FileText,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate } from '../utils/formatters';
import { exportToExcel } from '../utils/excel';

export default function CustomerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const customer = useLiveQuery(async () => {
    if (id) {
      const found = await db.customers.get(Number(id));
      if (found) return found;
    }
    const all = await db.customers.toArray();
    return all[0] || null;
  }, [id]);

  const bills = useLiveQuery(() => db.bills.toArray(), []) || [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) || [];

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'purchases' | 'payments'
  const [typeFilter, setTypeFilter] = useState('All');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', mobile: '', village: '' });

  const transactions = useMemo(() => {
    if (!customer) return [];
    const custBills = bills
      .filter((b) => b.customerId === customer.id || b.customerName === customer.name)
      .map((b) => ({
        key: `b-${b.id}`,
        date: b.date,
        type: 'Purchase',
        refNo: b.billNo,
        description: (b.items || []).map((i) => i.name).join(', ') || 'Agri Inputs',
        purchase: b.totalAmount,
        payment: 0,
      }));

    const custPayments = payments
      .filter((p) => p.partyType === 'customer' && (p.partyId === customer.id || p.partyName === customer.name))
      .map((p) => ({
        key: `p-${p.id}`,
        date: p.date,
        type: 'Payment',
        refNo: p.paymentNo,
        description: `${p.mode} Received`,
        purchase: 0,
        payment: p.amount,
      }));

    const merged = [...custBills, ...custPayments].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    let running = 0;
    const withBal = merged.map((tx) => {
      running += tx.purchase - tx.payment;
      return { ...tx, balance: running };
    });

    return withBal.reverse();
  }, [customer, bills, payments]);

  const filteredTx = useMemo(() => {
    return transactions.filter((tx) => {
      if (activeTab === 'purchases' && tx.type !== 'Purchase') return false;
      if (activeTab === 'payments' && tx.type !== 'Payment') return false;
      if (activeTab === 'pending' && tx.balance <= 0) return false;
      if (typeFilter !== 'All' && tx.type !== typeFilter) return false;
      return true;
    });
  }, [transactions, activeTab, typeFilter]);

  if (!customer) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-8 text-center text-sm text-slate-600">
        Loading customer profile...
      </div>
    );
  }

  const initials = customer.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalBillsCount = bills.filter(
    (b) => b.customerId === customer.id || b.customerName === customer.name
  ).length;

  const handleOpenEdit = () => {
    setEditForm({ name: customer.name, mobile: customer.mobile || '', village: customer.village || '' });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    await db.customers.update(customer.id, {
      name: editForm.name.trim(),
      mobile: editForm.mobile.trim(),
      village: editForm.village.trim(),
    });
    addToast('Customer profile updated');
    setShowEditModal(false);
  };

  const handleExport = async () => {
    await exportToExcel(
      filteredTx,
      'CustomerTransactions',
      `${customer.name.replace(/\s+/g, '_')}_Statement.xlsx`
    );
    addToast('Exported customer transactions');
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate('/parties')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B5E32] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Customers &amp; Suppliers</span>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-900">Customer Profile</span>
          </button>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Customer Profile</h1>
          <p className="text-xs text-slate-600 font-medium">
            View and manage customer details, udhari, and transaction history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenEdit}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(`/payments?customerId=${customer.id}`)}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <IndianRupee className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Record Payment</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/new-bill')}
            className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Bill (F2)</span>
          </button>
        </div>
      </div>

      {/* Customer Identity Banner */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#E8F5EC] border border-[#C6E6CE] text-[#1B5E32] font-extrabold text-2xl flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#112A1B]">{customer.name}</h2>
            <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
              <Phone className="w-3.5 h-3.5 text-[#1B5E32]" />
              <span>{customer.mobile}</span>
            </p>
            <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[#1B5E32]" />
              <span>{customer.village}, Jalgaon, Maharashtra</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1B5E32]" />
            <div>
              <div className="text-slate-500">Customer Since</div>
              <div className="font-bold text-slate-900">12 Mar 2024</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1B5E32]" />
            <div>
              <div className="text-slate-500">Customer Type</div>
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                Regular
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1B5E32]" />
            <div>
              <div className="text-slate-500">Credit Limit</div>
              <div className="font-bold text-slate-900">₹50,000</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-red-600" />
            <div>
              <div className="text-slate-500">Udhari Balance</div>
              <div className="font-extrabold text-base text-red-600">
                {formatINR(customer.udhariBalance)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Purchase', val: formatINR(customer.totalPurchase), icon: ShoppingCart, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700', valCls: 'text-[#112A1B]' },
          { label: 'Total Paid', val: formatINR(customer.totalPaid), icon: Wallet, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700', valCls: 'text-[#112A1B]' },
          { label: 'Udhari Balance', val: formatINR(customer.udhariBalance), icon: Scale, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700', valCls: 'text-red-600' },
          { label: 'Total Bills', val: Math.max(totalBillsCount, 1), icon: FileText, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700', valCls: 'text-[#112A1B]' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">{c.label}</div>
                <div className={`text-2xl font-extrabold ${c.valCls}`}>{c.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'Transaction History' },
          { key: 'pending', label: 'Pending Udhari' },
          { key: 'purchases', label: 'Purchase Summary' },
          { key: 'payments', label: 'Payment History' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === tab.key
                ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
                : 'bg-white text-slate-700 border-[#D7E4DB] hover:bg-emerald-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter & Export */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700"
          >
            <option value="All">All Transactions</option>
            <option value="Purchase">Purchase</option>
            <option value="Payment">Payment</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-1.5 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-lg text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#1B5E32]" />
          <span>Export Excel</span>
        </button>
      </div>

      {/* Transactions Table (Desktop) & Cards (Mobile) */}
      <div className="md:hidden space-y-2">
        {filteredTx.map((tx) => (
          <div key={tx.key} className="bg-white rounded-xl border border-[#DCE8DF] p-3.5 shadow-2xs space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">{tx.refNo}</span>
              <span
                className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                  tx.type === 'Purchase' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                }`}
              >
                {tx.type}
              </span>
            </div>
            <div className="text-slate-600">{formatDisplayDate(tx.date)} • {tx.description}</div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <span className="text-slate-500">
                {tx.purchase > 0 ? `Purchase: ${formatINR(tx.purchase)}` : `Paid: ${formatINR(tx.payment)}`}
              </span>
              <span className={`font-extrabold ${tx.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                Bal: {formatINR(tx.balance)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
            <tr>
              <th className="py-3 px-3 font-bold">#</th>
              <th className="py-3 px-3 font-bold">Date</th>
              <th className="py-3 px-3 font-bold">Type</th>
              <th className="py-3 px-3 font-bold">Bill / Ref. No.</th>
              <th className="py-3 px-3 font-bold">Description</th>
              <th className="py-3 px-3 font-bold text-right">Purchase (₹)</th>
              <th className="py-3 px-3 font-bold text-right">Payment (₹)</th>
              <th className="py-3 px-3 font-bold text-right">Balance (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredTx.map((tx, idx) => (
              <tr key={tx.key} className="hover:bg-emerald-50/40">
                <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                <td className="py-2.5 px-3 text-slate-700">{formatDisplayDate(tx.date)}</td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${
                      tx.type === 'Purchase'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {tx.type}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-semibold text-slate-800">{tx.refNo}</td>
                <td className="py-2.5 px-3 text-slate-600">{tx.description}</td>
                <td className="py-2.5 px-3 text-right font-semibold">
                  {tx.purchase > 0 ? formatINR(tx.purchase) : '—'}
                </td>
                <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
                  {tx.payment > 0 ? formatINR(tx.payment) : '—'}
                </td>
                <td
                  className={`py-2.5 px-3 text-right font-bold ${
                    tx.balance > 0 ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(tx.balance)}
                </td>
              </tr>
            ))}
            {filteredTx.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400">
                  No transactions recorded for this customer yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Edit Profile Modal (full screen sheet on mobile) */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-md sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Edit Customer Profile</span>
              <button type="button" onClick={() => setShowEditModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Name</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile</label>
                <input
                  value={editForm.mobile}
                  onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Village</label>
                <input
                  value={editForm.village}
                  onChange={(e) => setEditForm({ ...editForm, village: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
