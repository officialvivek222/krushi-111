import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Printer,
  FileSpreadsheet,
  Filter,
  Search,
  Phone,
  MapPin,
  ShoppingCart,
  Wallet,
  Scale,
  FileText,
  BookOpen,
  BarChart3,
  Zap,
  IndianRupee,
  FilePlus2,
  MessageCircle,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate } from '../utils/formatters';
import { exportToExcel } from '../utils/excel';

export default function PartyLedger() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const bills = useLiveQuery(() => db.bills.toArray(), []) || [];
  const purchases = useLiveQuery(() => db.purchases.toArray(), []) || [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) || [];

  const [selectedKey, setSelectedKey] = useState('customer:1');
  const [fromDate, setFromDate] = useState('2024-01-01');
  const [toDate, setToDate] = useState('2026-12-31');
  const [outstandingOnly, setOutstandingOnly] = useState(false);

  const [partyType, rawId] = selectedKey.split(':');
  const partyId = Number(rawId);

  const party = useMemo(() => {
    if (partyType === 'supplier') {
      return suppliers.find((s) => s.id === partyId) || suppliers[0] || null;
    }
    return customers.find((c) => c.id === partyId) || customers[0] || null;
  }, [partyType, partyId, customers, suppliers]);

  const ledgerRows = useMemo(() => {
    if (!party) return [];
    let rows = [];

    if (partyType === 'customer') {
      const partyBills = bills
        .filter((b) => b.customerId === party.id || b.customerName === party.name)
        .map((b) => ({
          key: `b-${b.id}`,
          date: b.date,
          type: 'Purchase',
          refNo: b.billNo,
          particulars: (b.items || []).map((i) => `${i.name} (${i.qty} ${i.unit})`).join(', '),
          debit: b.totalAmount,
          credit: 0,
        }));
      const partyPays = payments
        .filter((p) => p.partyType === 'customer' && (p.partyId === party.id || p.partyName === party.name))
        .map((p) => ({
          key: `p-${p.id}`,
          date: p.date,
          type: 'Payment',
          refNo: p.paymentNo,
          particulars: `${p.mode} Received`,
          debit: 0,
          credit: p.amount,
        }));
      rows = [...partyBills, ...partyPays];
    } else {
      const partyPurs = purchases
        .filter((pu) => pu.supplierId === party.id || pu.supplierName === party.name)
        .map((pu) => ({
          key: `pu-${pu.id}`,
          date: pu.date,
          type: 'Purchase',
          refNo: pu.purchaseNo,
          particulars: (pu.items || []).map((i) => `${i.name} (${i.qty})`).join(', '),
          debit: pu.netAmount,
          credit: 0,
        }));
      const partyPays = payments
        .filter((p) => p.partyType === 'supplier' && (p.partyId === party.id || p.partyName === party.name))
        .map((p) => ({
          key: `ps-${p.id}`,
          date: p.date,
          type: 'Payment',
          refNo: p.paymentNo,
          particulars: `${p.mode} Paid`,
          debit: 0,
          credit: p.amount,
        }));
      rows = [...partyPurs, ...partyPays];
    }

    rows = rows
      .filter((r) => (!fromDate || r.date >= fromDate) && (!toDate || r.date <= toDate))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    let bal = 0;
    const withBal = rows.map((r) => {
      bal += r.debit - r.credit;
      return { ...r, balance: bal };
    });

    if (outstandingOnly) {
      return withBal.filter((r) => r.balance > 0).reverse();
    }
    return withBal.reverse();
  }, [party, partyType, bills, purchases, payments, fromDate, toDate, outstandingOnly]);

  if (!party) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-8 text-center text-sm text-slate-600">
        Loading party ledger...
      </div>
    );
  }

  const totalPurchase = partyType === 'customer' ? party.totalPurchase || 0 : party.totalPurchased || 0;
  const totalPaid = party.totalPaid || 0;
  const currentBalance = partyType === 'customer' ? party.udhariBalance || 0 : party.balancePayable || 0;
  const initials = party.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleExport = async () => {
    await exportToExcel(ledgerRows, 'Ledger', `${party.name.replace(/\s+/g, '_')}_Ledger.xlsx`);
    addToast('Exported party ledger to Excel');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Party Ledger</h1>
          <p className="text-xs text-slate-600 font-medium">
            View detailed account statement (ledger) of customers and suppliers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Print Ledger</span>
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
            onClick={() => setOutstandingOnly((o) => !o)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              outstandingOnly
                ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
                : 'bg-white text-slate-800 border-[#D7E4DB]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Outstanding Only</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print bg-white rounded-xl border border-[#DCE8DF] p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs shadow-2xs">
        <div className="sm:col-span-5">
          <label className="block font-semibold text-slate-700 mb-1">
            Select Party <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold focus:outline-none focus:border-[#1B5E32]"
          >
            <optgroup label="Customers">
              {customers.map((c) => (
                <option key={`c-${c.id}`} value={`customer:${c.id}`}>
                  {c.name} (Customer) — {formatINR(c.udhariBalance)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Suppliers">
              {suppliers.map((s) => (
                <option key={`s-${s.id}`} value={`supplier:${s.id}`}>
                  {s.name} (Supplier) — {formatINR(s.balancePayable)}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="button"
            onClick={() => addToast(`Viewing ledger for ${party.name}`)}
            className="w-full py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>View Ledger</span>
          </button>
        </div>
      </div>

      {/* Party Banner */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F5EC] border border-[#C6E6CE] text-[#1B5E32] font-extrabold text-xl flex items-center justify-center">
            {initials}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#112A1B]">{party.name}</h2>
            <p className="text-xs text-slate-600 flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#1B5E32]" />
              <span>{party.mobile}</span>
            </p>
            <p className="text-xs text-slate-600 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#1B5E32]" />
              <span>{partyType === 'customer' ? `${party.village}, Jalgaon` : party.city}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-8 text-xs">
          <div>
            <div className="text-slate-500">Party Type</div>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold capitalize">
              {partyType}
            </span>
          </div>
          <div>
            <div className="text-slate-500">Credit Limit</div>
            <div className="font-bold text-slate-900 mt-1">₹50,000</div>
          </div>
          <div>
            <div className="text-slate-500">
              {partyType === 'customer' ? 'Udhari Balance' : 'Balance Payable'}
            </div>
            <div className="font-extrabold text-base text-red-600 mt-0.5">
              {formatINR(currentBalance)}
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Purchase', val: formatINR(totalPurchase), icon: ShoppingCart, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700', valCls: 'text-[#112A1B]' },
          { label: 'Total Payment', val: formatINR(totalPaid), icon: Wallet, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700', valCls: 'text-[#112A1B]' },
          { label: 'Balance (Due)', val: formatINR(currentBalance), icon: Scale, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700', valCls: 'text-red-600' },
          { label: 'Entries Shown', val: ledgerRows.length, icon: FileText, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700', valCls: 'text-[#112A1B]' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-600">{c.label}</div>
                <div className={`text-xl font-extrabold ${c.valCls}`}>{c.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Ledger Table + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-[#E5EFE8] flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <BookOpen className="w-4 h-4 text-[#1B5E32]" />
            <span>Ledger Transactions</span>
          </div>

          {/* Mobile Ledger Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {ledgerRows.map((r) => (
              <div key={r.key} className="p-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{r.refNo}</span>
                  <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${r.type === 'Purchase' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                    {r.type}
                  </span>
                </div>
                <div className="text-slate-600">{formatDisplayDate(r.date)} • {r.particulars}</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-600">
                    {r.debit > 0 ? `Dr: ${formatINR(r.debit)}` : `Cr: ${formatINR(r.credit)}`}
                  </span>
                  <span className={`font-extrabold ${r.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                    Bal: {formatINR(r.balance)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                <tr>
                  <th className="py-2.5 px-3 font-bold">#</th>
                  <th className="py-2.5 px-3 font-bold">Date</th>
                  <th className="py-2.5 px-3 font-bold">Type</th>
                  <th className="py-2.5 px-3 font-bold">Bill / Ref. No.</th>
                  <th className="py-2.5 px-3 font-bold">Particulars</th>
                  <th className="py-2.5 px-3 font-bold text-right">Debit (₹)</th>
                  <th className="py-2.5 px-3 font-bold text-right">Credit (₹)</th>
                  <th className="py-2.5 px-3 font-bold text-right">Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledgerRows.map((r, idx) => (
                  <tr key={r.key} className="hover:bg-emerald-50/40">
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 text-slate-700">{formatDisplayDate(r.date)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                          r.type === 'Purchase'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {r.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">{r.refNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{r.particulars}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      {r.debit > 0 ? formatINR(r.debit) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
                      {r.credit > 0 ? formatINR(r.credit) : '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-bold ${
                        r.balance > 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(r.balance)}
                    </td>
                  </tr>
                ))}
                {ledgerRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No ledger entries found in this date range.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Summary & Quick Actions */}
        <div className="no-print lg:col-span-3 space-y-4">
          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
              <BarChart3 className="w-4 h-4 text-[#1B5E32]" />
              <span>Ledger Summary</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Opening Balance</span>
              <span className="font-bold">₹0</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Total Purchase</span>
              <span className="font-bold">{formatINR(totalPurchase)}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Total Payment</span>
              <span className="font-bold">{formatINR(totalPaid)}</span>
            </div>
            <div className="bg-[#E3F3E7] border border-[#BFE2C6] rounded-xl px-3 py-2 flex justify-between items-center mt-1">
              <span className="font-bold text-[#112A1B]">Closing Balance</span>
              <span className="font-extrabold text-sm text-red-600">{formatINR(currentBalance)}</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B] mb-1">
              <Zap className="w-4 h-4 text-[#1B5E32]" />
              <span>Quick Actions</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/payments')}
              className="w-full py-2 px-3 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-slate-800 flex items-center gap-2 cursor-pointer"
            >
              <IndianRupee className="w-3.5 h-3.5 text-[#1B5E32]" />
              <span>Record Payment</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/new-bill')}
              className="w-full py-2 px-3 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-slate-800 flex items-center gap-2 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-[#1B5E32]" />
              <span>New Bill (F2)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2 px-3 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-slate-800 flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#1B5E32]" />
              <span>Print Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/whatsapp-share')}
              className="w-full py-2 px-3 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-emerald-700 flex items-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Share on WhatsApp</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
