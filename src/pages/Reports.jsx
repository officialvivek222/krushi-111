import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  FileSpreadsheet,
  Printer,
  ShoppingCart,
  TrendingUp,
  Coins,
  FileText,
  Users,
  Trophy,
  Bell,
  ChevronRight,
  Layers,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { formatINR, getStockStatus } from '../utils/formatters';
import { exportToExcel } from '../utils/excel';

const TREND_DATA = [
  { date: '01 Jan', sales: 8000, purchase: 5200, profit: 2800 },
  { date: '02 Jan', sales: 13500, purchase: 9100, profit: 4400 },
  { date: '03 Jan', sales: 19200, purchase: 13000, profit: 6200 },
  { date: '04 Jan', sales: 14800, purchase: 9800, profit: 5000 },
  { date: '05 Jan', sales: 24000, purchase: 16200, profit: 7800 },
  { date: '06 Jan', sales: 29500, purchase: 19400, profit: 10100 },
  { date: '07 Jan', sales: 24500, purchase: 16500, profit: 8000 },
  { date: '08 Jan', sales: 33200, purchase: 22000, profit: 11200 },
  { date: '09 Jan', sales: 33000, purchase: 21500, profit: 11500 },
  { date: '10 Jan', sales: 42800, purchase: 28400, profit: 14400 },
];

const CATEGORY_DATA = [
  { name: 'Fertilizers', value: 120600, pct: 42.1, color: '#22A447' },
  { name: 'Pesticides', value: 76780, pct: 26.8, color: '#2563EB' },
  { name: 'Seeds', value: 43830, pct: 15.3, color: '#F59E0B' },
  { name: 'Micronutrients', value: 25490, pct: 8.9, color: '#8B5CF6' },
  { name: 'Others', value: 19800, pct: 6.9, color: '#94A3B8' },
];

export default function Reports() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const items = useLiveQuery(() => db.items.toArray(), []) || [];
  const bills = useLiveQuery(() => db.bills.toArray(), []) || [];
  const purchases = useLiveQuery(() => db.purchases.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];

  const [reportTab, setReportTab] = useState('sales');
  const [trendMetric, setTrendMetric] = useState('sales');

  const kpis = useMemo(() => {
    const newBillsTotal = bills.filter((b) => b.id > 3).reduce((s, b) => s + (b.totalAmount || 0), 0);
    const newPurchasesTotal = purchases.filter((p) => p.id > 1).reduce((s, p) => s + (p.netAmount || 0), 0);
    const totalSales = 286500 + newBillsTotal;
    const totalPurchase = 192000 + newPurchasesTotal;
    const grossProfit = Math.max(0, totalSales - totalPurchase);
    return {
      totalSales,
      totalPurchase,
      grossProfit,
      totalBills: 181 + bills.length,
      newCustomers: 14 + customers.length,
    };
  }, [bills, purchases, customers]);

  const alertItems = useMemo(
    () => items.filter((it) => getStockStatus(it.currentStock, it.minStock) !== 'In Stock'),
    [items]
  );

  const handleExport = async () => {
    const rows = items.map((it) => ({
      Item: it.name,
      Category: it.category,
      'Current Stock': it.currentStock,
      'Purchase Rate': it.purchaseRate,
      'Sale Rate': it.saleRate,
      'Stock Value': (it.currentStock || 0) * (it.purchaseRate || 0),
    }));
    await exportToExcel(rows, 'Report', `Nisarg_Agro_${reportTab}_Report.xlsx`);
    addToast('Exported report to Excel');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-[#1B5E32]" />
            <span>Reports</span>
          </h1>
          <p className="text-xs text-slate-600 font-medium">
            Non-GST business reports and insights for your Krushi Seva Kendra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-[#D7E4DB] rounded-xl text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#1B5E32]" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="no-print flex flex-wrap items-center gap-2">
        {[
          { key: 'sales', label: 'Sales Summary', icon: BarChart3 },
          { key: 'purchase', label: 'Purchase Summary', icon: ShoppingCart },
          { key: 'stock', label: 'Stock Report', icon: Layers },
          { key: 'udhari', label: 'Udhari Report', icon: Users },
          { key: 'pnl', label: 'Profit & Loss', icon: TrendingUp },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setReportTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                reportTab === t.key
                  ? 'bg-[#1B5E32] text-white border-[#1B5E32]'
                  : 'bg-white text-slate-700 border-[#D7E4DB] hover:bg-emerald-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Sales', val: formatINR(kpis.totalSales), sub: '↑ +12.5% vs last period', icon: ShoppingCart, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Total Purchase', val: formatINR(kpis.totalPurchase), sub: '↑ +8.2%', icon: Wallet, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
          { label: 'Gross Profit', val: formatINR(kpis.grossProfit), sub: '32.9% margin', icon: Coins, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
          { label: 'Total Bills', val: kpis.totalBills, sub: 'Sales Bills', icon: FileText, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
          { label: 'Active Customers', val: kpis.newCustomers, sub: 'Registered', icon: Users, bg: 'bg-[#F5F3FF] border-[#DDD6FE]', iconCls: 'bg-purple-100 text-purple-700' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-xl border p-3.5 flex items-center gap-3 ${c.bg}`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.iconCls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-600 truncate">{c.label}</div>
                <div className="text-lg font-extrabold text-[#112A1B] truncate">{c.val}</div>
                <div className="text-[10px] font-semibold text-emerald-700 truncate">{c.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Trend Chart, Category Donut, Quick Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div className="font-bold text-sm text-[#112A1B] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#1B5E32]" />
              <span>Sales Trend</span>
            </div>
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 text-[11px] font-bold">
              {['sales', 'purchase', 'profit'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMetric(m)}
                  className={`px-2.5 py-1 rounded-md capitalize cursor-pointer ${
                    trendMetric === m ? 'bg-[#1B5E32] text-white' : 'text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_DATA} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F0EA" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `${v / 1000}K`}
                  tick={{ fontSize: 10, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area
                  type="monotone"
                  dataKey={trendMetric}
                  stroke="#1B5E32"
                  strokeWidth={2.5}
                  fill="#1B5E32"
                  fillOpacity={0.14}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs">
          <div className="font-bold text-sm text-[#112A1B] mb-2">Sales by Category</div>
          <div className="flex items-center justify-between gap-2">
            <div className="relative w-36 h-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={CATEGORY_DATA} dataKey="value" innerRadius={40} outerRadius={62} paddingAngle={2}>
                    {CATEGORY_DATA.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-xs font-extrabold text-[#112A1B]">{formatINR(kpis.totalSales)}</span>
                <span className="text-[10px] text-slate-500">Total Sales</span>
              </div>
            </div>
            <div className="flex-1 space-y-2 text-[11px]">
              {CATEGORY_DATA.map((c) => (
                <div key={c.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                    {c.name}
                  </span>
                  <span className="font-bold text-slate-900">{c.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-1.5 text-xs">
          <div className="font-bold text-sm text-[#112A1B] mb-2">Quick Reports</div>
          {[
            { label: 'Sales Report', to: '/new-bill' },
            { label: 'Purchase Report', to: '/purchase' },
            { label: 'Stock Report', to: '/stock' },
            { label: 'Udhari (Party) Report', to: '/parties' },
            { label: 'Payment Mode Report', to: '/payments' },
            { label: 'Party Ledger Statement', to: '/ledger' },
          ].map((qr) => (
            <button
              key={qr.label}
              type="button"
              onClick={() => navigate(qr.to)}
              className="w-full py-1.5 px-2.5 rounded-lg hover:bg-emerald-50 flex items-center justify-between text-slate-700 font-semibold cursor-pointer"
            >
              <span>{qr.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Row: Top Selling Items & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs overflow-hidden">
          <div className="font-bold text-sm text-[#112A1B] flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Top Selling Items</span>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
              <tr>
                <th className="py-2 px-2.5">#</th>
                <th className="py-2 px-2.5">Item Name</th>
                <th className="py-2 px-2.5">Category</th>
                <th className="py-2 px-2.5">Qty Sold</th>
                <th className="py-2 px-2.5 text-right">Sales (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                { name: 'DAP (50 Kg)', cat: 'Fertilizer', qty: '86 Bags', sales: 107500 },
                { name: 'Urea (45 Kg)', cat: 'Fertilizer', qty: '72 Bags', sales: 41760 },
                { name: 'MOP (50 Kg)', cat: 'Fertilizer', qty: '38 Bags', sales: 49400 },
                { name: 'Confidor (250 ml)', cat: 'Pesticide', qty: '56 Bottle', sales: 28000 },
                { name: 'Cotton Seeds (BG-II)', cat: 'Seeds', qty: '18 Pack', sales: 24300 },
              ].map((r, i) => (
                <tr key={r.name}>
                  <td className="py-2 px-2.5 text-slate-500">{i + 1}</td>
                  <td className="py-2 px-2.5 font-bold text-slate-900">{r.name}</td>
                  <td className="py-2 px-2.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                      {r.cat}
                    </span>
                  </td>
                  <td className="py-2 px-2.5">{r.qty}</td>
                  <td className="py-2 px-2.5 text-right font-bold">{formatINR(r.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <div className="font-bold text-sm text-[#112A1B] flex items-center gap-2">
              <Bell className="w-4 h-4 text-red-500" />
              <span>Stock Alerts</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/stock')}
              className="text-xs font-bold text-[#1B5E32] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
              <tr>
                <th className="py-2 px-2.5">Item Name</th>
                <th className="py-2 px-2.5">Current Stock</th>
                <th className="py-2 px-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {alertItems.slice(0, 5).map((it) => {
                const st = getStockStatus(it.currentStock, it.minStock);
                return (
                  <tr key={it.id}>
                    <td className="py-2 px-2.5 font-semibold text-slate-900">{it.name}</td>
                    <td className="py-2 px-2.5">
                      {it.currentStock} {it.unit}s
                    </td>
                    <td className="py-2 px-2.5">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                          st === 'Out of Stock'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {st}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
