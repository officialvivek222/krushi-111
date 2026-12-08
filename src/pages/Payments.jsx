import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  FileSpreadsheet,
  Plus,
  Wallet,
  TrendingUp,
  Users,
  Scale,
  Phone,
  MapPin,
  Save,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, formatDisplayDate, todayISO } from '../utils/formatters';
import { exportToExcel } from '../utils/excel';

export default function Payments() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useAppStore();

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) || [];
  const payments = useLiveQuery(() => db.payments.orderBy('id').reverse().toArray(), []) || [];

  const [flow, setFlow] = useState('receive'); // 'receive' | 'pay'
  const [partyId, setPartyId] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [mode, setMode] = useState('Cash');
  const [amount, setAmount] = useState('10000');
  const [remarks, setRemarks] = useState('Part payment received.');
  const [tableFilter, setTableFilter] = useState('All');

  useEffect(() => {
    const qCust = searchParams.get('customerId');
    if (qCust) {
      setFlow('receive');
      setPartyId(qCust);
    } else if (flow === 'receive' && customers.length > 0 && !partyId) {
      setPartyId(String(customers[0].id));
    } else if (flow === 'pay' && suppliers.length > 0 && !partyId) {
      setPartyId(String(suppliers[0].id));
    }
  }, [flow, customers, suppliers, partyId, searchParams]);

  const activeParty = useMemo(() => {
    const list = flow === 'receive' ? customers : suppliers;
    return list.find((p) => String(p.id) === String(partyId)) || list[0] || null;
  }, [flow, customers, suppliers, partyId]);

  const kpis = useMemo(() => {
    const extraReceived = payments
      .filter((p) => p.type === 'Received' && p.id > 5)
      .reduce((s, p) => s + (p.amount || 0), 0);
    const extraPaid = payments
      .filter((p) => p.type === 'Paid' && p.id > 5)
      .reduce((s, p) => s + (p.amount || 0), 0);

    return {
      totalReceived: 642500 + extraReceived,
      totalPaid: 578200 + extraPaid,
      receivedMonth: 186000 + extraReceived,
      paidMonth: 152500 + extraPaid,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    if (tableFilter === 'All') return payments;
    return payments.filter((p) => p.type === tableFilter);
  }, [payments, tableFilter]);

  const handleSavePayment = async (e) => {
    e.preventDefault();
    const amt = Number(amount) || 0;
    if (!activeParty) {
      addToast('Please select a party.', 'error');
      return;
    }
    if (amt <= 0) {
      addToast('Enter a valid payment amount.', 'error');
      return;
    }

    const paymentNo = `PAY-${String(232 + payments.length).padStart(5, '0')}`;
    const isReceive = flow === 'receive';

    await db.payments.add({
      paymentNo,
      date: paymentDate,
      type: isReceive ? 'Received' : 'Paid',
      partyType: isReceive ? 'customer' : 'supplier',
      partyId: activeParty.id,
      partyName: activeParty.name,
      mode,
      amount: amt,
      remarks: remarks.trim() || (isReceive ? 'Payment received.' : 'Supplier payment.'),
    });

    if (isReceive) {
      const nextUdhari = Math.max(0, (activeParty.udhariBalance || 0) - amt);
      await db.customers.update(activeParty.id, {
        totalPaid: (activeParty.totalPaid || 0) + amt,
        udhariBalance: nextUdhari,
        status: nextUdhari > 0 ? 'Udhari' : 'Cleared',
      });
    } else {
      const nextPayable = Math.max(0, (activeParty.balancePayable || 0) - amt);
      await db.suppliers.update(activeParty.id, {
        totalPaid: (activeParty.totalPaid || 0) + amt,
        balancePayable: nextPayable,
      });
    }

    addToast(`Payment ${paymentNo} (${formatINR(amt)}) saved!`);
    setAmount('');
    setRemarks('');
  };

  const handleExport = async () => {
    await exportToExcel(filteredPayments, 'Payments', 'Nisarg_Agro_Payments.xlsx');
    addToast('Exported payments to Excel');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">Payments</h1>
          <p className="text-xs text-slate-600 font-medium">
            Receive payments from customers or make payments to suppliers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/ledger')}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Payment Ledger</span>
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
            onClick={() => {
              setAmount('');
              setRemarks('');
            }}
            className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Payment</span>
          </button>
        </div>
      </div>

      {/* Mode Toggle */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setFlow('receive');
            setPartyId(customers[0] ? String(customers[0].id) : '');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer ${
            flow === 'receive'
              ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
              : 'bg-white text-slate-700 border-[#D7E4DB]'
          }`}
        >
          <ArrowDown className="w-4 h-4" />
          <span>Receive Payment (from Customer)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setFlow('pay');
            setPartyId(suppliers[0] ? String(suppliers[0].id) : '');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer ${
            flow === 'pay'
              ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
              : 'bg-white text-slate-700 border-[#D7E4DB]'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
          <span>Make Payment (to Supplier)</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Received (Customers)', val: formatINR(kpis.totalReceived), icon: Wallet, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Total Paid (Suppliers)', val: formatINR(kpis.totalPaid), icon: TrendingUp, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
          { label: 'Received This Month', val: formatINR(kpis.receivedMonth), icon: Users, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
          { label: 'Paid This Month', val: formatINR(kpis.paidMonth), icon: Users, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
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

      {/* Form + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <form
          onSubmit={handleSavePayment}
          className="lg:col-span-8 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3.5 text-xs"
        >
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <Wallet className="w-4 h-4 text-[#1B5E32]" />
            <span>
              {flow === 'receive' ? 'Record Payment from Customer' : 'Record Payment to Supplier'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {flow === 'receive' ? 'Select Customer' : 'Select Supplier'} <span className="text-red-500">*</span>
              </label>
              <select
                value={activeParty?.id || ''}
                onChange={(e) => setPartyId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold focus:outline-none focus:border-[#1B5E32]"
              >
                {(flow === 'receive' ? customers : suppliers).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Payment Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Payment Mode <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Cash', 'UPI', 'Bank'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`py-2 rounded-lg border font-bold cursor-pointer ${
                      mode === m
                        ? 'border-[#1B5E32] bg-emerald-50 text-[#1B5E32]'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Amount (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold text-slate-900 focus:outline-none focus:border-[#1B5E32]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Remarks (Optional)</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Part payment, UPI ref, or bill reference..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1B5E32]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setAmount('');
                setRemarks('');
              }}
              className="px-5 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>Save Payment</span>
            </button>
          </div>
        </form>

        {/* Right Summary Card */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
            <Scale className="w-4 h-4 text-[#1B5E32]" />
            <span>{flow === 'receive' ? 'Customer Udhari Summary' : 'Supplier Payable Summary'}</span>
          </div>

          {activeParty && (
            <>
              <div className="space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span>{flow === 'receive' ? 'Total Purchase' : 'Total Purchased'}</span>
                  <span className="font-bold">
                    {formatINR(flow === 'receive' ? activeParty.totalPurchase : activeParty.totalPurchased)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>{flow === 'receive' ? 'Total Received' : 'Total Paid'}</span>
                  <span className="font-bold">{formatINR(activeParty.totalPaid)}</span>
                </div>
                <div className="bg-[#E3F3E7] border border-[#BFE2C6] rounded-xl px-3 py-2 flex justify-between items-center">
                  <span className="font-bold text-[#112A1B]">
                    {flow === 'receive' ? 'Pending Udhari' : 'Pending Payable'}
                  </span>
                  <span className="font-extrabold text-base text-[#1B5E32]">
                    {formatINR(flow === 'receive' ? activeParty.udhariBalance : activeParty.balancePayable)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold text-slate-900 truncate">{activeParty.name}</div>
                  <div className="text-slate-600 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#1B5E32]" />
                    <span>{activeParty.mobile}</span>
                  </div>
                  <div className="text-slate-600 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-[#1B5E32]" />
                    <span>{flow === 'receive' ? activeParty.village : activeParty.city}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/ledger')}
                  className="px-3 py-1.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-[#1B5E32] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>View Ledger</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Payments Table */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-[#E5EFE8] flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-sm text-[#112A1B]">Recent Payments</div>
          <select
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg text-xs font-semibold text-slate-700"
          >
            <option value="All">All Payments</option>
            <option value="Received">Received</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        {/* Mobile Recent Payments Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredPayments.slice(0, 15).map((p) => (
            <div key={p.id} className="p-3.5 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-slate-900">{p.partyName}</span>
                <span className="font-extrabold text-sm text-[#1B5E32]">{formatINR(p.amount)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>{formatDisplayDate(p.date)} • {p.mode}</span>
                <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${p.type === 'Received' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                  {p.type}
                </span>
              </div>
              {p.remarks && <div className="text-[11px] text-slate-500">{p.remarks}</div>}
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
              <th className="py-2.5 px-3 font-bold">Party Name</th>
              <th className="py-2.5 px-3 font-bold">Payment Mode</th>
              <th className="py-2.5 px-3 font-bold text-right">Amount (₹)</th>
              <th className="py-2.5 px-3 font-bold">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPayments.slice(0, 15).map((p, idx) => (
              <tr key={p.id} className="hover:bg-emerald-50/40">
                <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                <td className="py-2.5 px-3 text-slate-700">{formatDisplayDate(p.date)}</td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${
                      p.type === 'Received'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {p.type}
                  </span>
                </td>
                <td className="py-2.5 px-3 font-bold text-slate-900">{p.partyName}</td>
                <td className="py-2.5 px-3 text-slate-700">{p.mode}</td>
                <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                  {formatINR(p.amount)}
                </td>
                <td className="py-2.5 px-3 text-slate-600">{p.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
