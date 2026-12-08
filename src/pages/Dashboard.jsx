import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ShoppingCart,
  Wallet,
  Smartphone,
  Handshake,
  AlertTriangle,
  ArrowRight,
  ListChecks,
  FilePlus2,
  PackageCheck,
  BarChart3,
  MessageCircle,
  Settings as SettingsIcon,
  TrendingUp,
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
import { translations } from '../i18n/translations';
import { formatINR, formatDisplayDate } from '../utils/formatters';
import { TopUtilityBar } from '../components/layout/DesktopShell';

const SPARK_SALES = [{ v: 18 }, { v: 24 }, { v: 21 }, { v: 32 }, { v: 29 }, { v: 42 }, { v: 48 }];
const SPARK_CASH = [{ v: 12 }, { v: 18 }, { v: 15 }, { v: 22 }, { v: 20 }, { v: 28 }, { v: 32 }];
const SPARK_UPI = [{ v: 6 }, { v: 9 }, { v: 8 }, { v: 12 }, { v: 11 }, { v: 15 }, { v: 16 }];
const SPARK_UDHARI = [{ v: 4 }, { v: 6 }, { v: 5 }, { v: 8 }, { v: 6 }, { v: 9 }, { v: 7.5 }];

const WEEKLY_DATA_THIS = [
  { day: 'Mon', sales: 21000 },
  { day: 'Tue', sales: 33000 },
  { day: 'Wed', sales: 48500 },
  { day: 'Thu', sales: 31000 },
  { day: 'Fri', sales: 43500 },
  { day: 'Sat', sales: 60500 },
  { day: 'Sun', sales: 44000 },
];

const WEEKLY_DATA_LAST = [
  { day: 'Mon', sales: 18000 },
  { day: 'Tue', sales: 27000 },
  { day: 'Wed', sales: 39000 },
  { day: 'Thu', sales: 29500 },
  { day: 'Fri', sales: 37000 },
  { day: 'Sat', sales: 51000 },
  { day: 'Sun', sales: 36000 },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, language, addToast } = useAppStore();
  const t = translations[language] || translations.en;

  const [weekRange, setWeekRange] = useState('this');

  const bills = useLiveQuery(() => db.bills.orderBy('id').reverse().toArray(), []) || [];
  const items = useLiveQuery(() => db.items.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];

  // Compute live KPI totals (combining baseline + newly created bills in IndexedDB)
  const kpis = useMemo(() => {
    const newBills = bills.filter((b) => b.id > 3);
    const extraSales = newBills.reduce((s, b) => s + (b.totalAmount || 0), 0);
    const extraCash = newBills.reduce((s, b) => s + (b.cashAmount || 0), 0);
    const extraUpi = newBills.reduce((s, b) => s + (b.upiAmount || 0), 0);
    const extraUdhari = newBills.reduce((s, b) => s + (b.udhariAmount || 0), 0);

    const totalSales = 48250 + extraSales;
    const cashReceived = 32100 + extraCash;
    const upiReceived = 16150 + extraUpi;
    const udhariGiven = 7500 + extraUdhari;

    const cashPct = Math.round((cashReceived / totalSales) * 100) || 67;
    const upiPct = Math.round((upiReceived / totalSales) * 100) || 33;
    const udhariPct = Math.max(0, 100 - cashPct - upiPct);

    const udhariAccounts = customers.filter((c) => c.udhariBalance > 0).length;

    return {
      totalSales,
      cashReceived,
      upiReceived,
      udhariGiven,
      cashPct,
      upiPct,
      udhariPct,
      udhariAccounts: udhariAccounts || 3,
    };
  }, [bills, customers]);

  const lowStockItems = useMemo(
    () => items.filter((it) => it.currentStock <= (it.minStock || 5)),
    [items]
  );

  const totalUdhariBalance = useMemo(
    () => customers.reduce((s, c) => s + (c.udhariBalance || 0), 0),
    [customers]
  );

  const topUdhariCustomers = useMemo(() => {
    return [...customers]
      .filter((c) => c.udhariBalance > 0)
      .sort((a, b) => b.udhariBalance - a.udhariBalance)
      .slice(0, 3);
  }, [customers]);

  const paymentMixData = [
    { name: 'Cash', value: kpis.cashReceived, color: '#22A447', pct: kpis.cashPct },
    { name: 'UPI', value: kpis.upiReceived, color: '#2563EB', pct: kpis.upiPct },
    { name: 'Udhari', value: kpis.udhariGiven > 7500 ? kpis.udhariGiven - 7500 : 0, color: '#F59E0B', pct: kpis.udhariPct },
  ];

  const weeklyData = weekRange === 'this' ? WEEKLY_DATA_THIS : WEEKLY_DATA_LAST;

  const kpiCards = [
    {
      title: t.dashboard.todaysSales,
      value: formatINR(kpis.totalSales),
      sub: '↑ +12% vs yesterday',
      subColor: 'text-emerald-700',
      icon: ShoppingCart,
      iconBg: 'bg-emerald-600',
      sparkColor: '#16A34A',
      sparkData: SPARK_SALES,
    },
    {
      title: t.dashboard.cashReceived,
      value: formatINR(kpis.cashReceived),
      sub: `${kpis.cashPct}% of total`,
      subColor: 'text-slate-600',
      icon: Wallet,
      iconBg: 'bg-blue-600',
      sparkColor: '#2563EB',
      sparkData: SPARK_CASH,
    },
    {
      title: t.dashboard.upiReceived,
      value: formatINR(kpis.upiReceived),
      sub: `${kpis.upiPct}% of total`,
      subColor: 'text-slate-600',
      icon: Smartphone,
      iconBg: 'bg-indigo-600',
      sparkColor: '#2563EB',
      sparkData: SPARK_UPI,
    },
    {
      title: t.dashboard.udhariGiven,
      value: formatINR(kpis.udhariGiven),
      sub: `${kpis.udhariAccounts} accounts`,
      subColor: 'text-slate-600',
      icon: Handshake,
      iconBg: 'bg-amber-500',
      sparkColor: '#F59E0B',
      sparkData: SPARK_UDHARI,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight">
            {language === 'mr' ? t.dashboard.welcome : `Welcome, ${user?.name || 'Ritesh Rajput'}!`}
          </h1>
          <p className="text-xs text-slate-600 font-medium mt-0.5">{t.dashboard.subtitle}</p>
        </div>
        <TopUtilityBar
          alertCount={lowStockItems.length > 0 ? 3 : 0}
          onBellClick={() => addToast(`${lowStockItems.length} low-stock & expiry alerts active`, 'warning')}
        />
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-xl border border-[#DCE8DF] p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-3 min-w-0 w-full">
                <div className="flex items-center gap-2.5">
                  <div className={`w-10 h-10 lg:w-11 lg:h-11 rounded-full ${card.iconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold text-slate-600 lg:hidden">{card.title}</div>
                </div>
                <div className="min-w-0 w-full">
                  <div className="hidden lg:block text-xs font-semibold text-slate-600 truncate">{card.title}</div>
                  <div className="text-2xl lg:text-xl font-extrabold text-[#112A1B] leading-tight mt-0.5 break-words">
                    {card.value}
                  </div>
                  <div className={`text-[11px] font-semibold mt-0.5 ${card.subColor}`}>
                    {card.sub}
                  </div>
                </div>
              </div>
              <div className="w-full lg:w-20 h-12 lg:h-11 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={card.sparkData}>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={card.sparkColor}
                      strokeWidth={2}
                      fill={card.sparkColor}
                      fillOpacity={0.15}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Weekly Sales Overview & Payment Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Weekly Sales Overview */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="bg-[#1B5E32] text-white px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <TrendingUp className="w-4 h-4 text-emerald-200" />
              <span>{t.dashboard.weeklySales}</span>
            </div>
            <select
              value={weekRange}
              onChange={(e) => setWeekRange(e.target.value)}
              className="bg-white/15 text-white text-xs font-medium px-2.5 py-1 rounded-md border border-white/20 focus:outline-none cursor-pointer"
            >
              <option value="this" className="text-slate-900">This Week</option>
              <option value="last" className="text-slate-900">Last Week</option>
            </select>
          </div>
          <div className="p-4 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1B5E32" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#1B5E32" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F0EA" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `₹${v === 0 ? 0 : `${v / 1000}k`}`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [formatINR(value), 'Sales']}
                  contentStyle={{ borderRadius: '10px', borderColor: '#DCE8DF', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#1B5E32"
                  strokeWidth={2.5}
                  fill="url(#salesGrad)"
                  dot={{ r: 4, fill: '#1B5E32', strokeWidth: 2, stroke: '#fff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Mix */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs flex flex-col">
          <div className="bg-[#1B5E32] text-white px-4 py-2.5 font-bold text-sm">
            {t.dashboard.paymentMix}
          </div>
          <div className="flex-1 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentMixData.filter((d) => d.value > 0)}
                    dataKey="value"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {paymentMixData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-sm font-extrabold text-[#112A1B]">
                  {formatINR(kpis.totalSales)}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">Total</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3 text-xs">
              {paymentMixData.map((p) => (
                <div key={p.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <span className="font-semibold text-slate-700">{p.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-900">{formatINR(p.value)}</span>
                    <span className="text-slate-500 ml-1.5">({p.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Alerts, Recent Bills, Top Udhari List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Alerts */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs flex flex-col justify-between">
          <div>
            <div className="bg-amber-50 border-b border-amber-100 px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{t.dashboard.alerts}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/stock')}
                className="text-xs font-semibold text-[#1B5E32] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <ul className="p-4 space-y-2.5 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span>Seeds expiring in 30 days (2 items)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span>
                  Low Stock: {lowStockItems[0]?.name || 'DAP'} ({lowStockItems[0]?.currentStock ?? 5} bags left)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span>
                  Udhari Due: {customers.filter((c) => c.udhariBalance > 0).length} customers ({formatINR(totalUdhariBalance)})
                </span>
              </li>
            </ul>
          </div>
          <div className="px-4 pb-3.5">
            <button
              type="button"
              onClick={() => navigate('/purchase')}
              className="w-full py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ListChecks className="w-3.5 h-3.5 text-amber-700" />
              <span>Add to Purchase List</span>
            </button>
          </div>
        </div>

        {/* Recent Bills */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="bg-[#1B5E32] text-white px-4 py-2.5 flex items-center justify-between">
            <span className="font-bold text-sm">{t.dashboard.recentBills}</span>
            <button
              type="button"
              onClick={() => navigate('/new-bill')}
              className="text-xs font-medium text-emerald-100 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {bills.slice(0, 4).map((bill) => {
              const modeBadge =
                bill.paymentMode === 'Cash'
                  ? 'bg-emerald-100 text-emerald-800'
                  : bill.paymentMode === 'UPI'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-amber-100 text-amber-800';
              return (
                <div
                  key={bill.id}
                  onClick={() => navigate(`/bill-preview/${bill.id}`)}
                  className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-emerald-50/60 cursor-pointer transition-colors"
                >
                  <span className="font-bold text-slate-800 w-20">{bill.shortNo || bill.billNo}</span>
                  <span className="text-slate-600">{formatDisplayDate(bill.date)}</span>
                  <span className="font-bold text-slate-900">{formatINR(bill.totalAmount)}</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] min-w-[60px] text-center ${modeBadge}`}>
                    {bill.paymentMode}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Udhari List */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="bg-[#1B5E32] text-white px-4 py-2.5 font-bold text-sm">
            {t.dashboard.topUdhari}
          </div>
          <div className="divide-y divide-slate-100">
            {topUdhariCustomers.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate('/parties')}
                className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-emerald-50/60 cursor-pointer"
              >
                <span className="font-medium text-slate-800 truncate">{c.name}</span>
                <span className="font-bold text-slate-900">{formatINR(c.udhariBalance)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
        <div className="bg-[#1B5E32] text-white px-4 py-2 font-bold text-sm">
          {t.dashboard.quickActions}
        </div>
        <div className="p-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            type="button"
            onClick={() => navigate('/new-bill')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#1B5E32] hover:bg-[#154A27] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Bill (F2)</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/purchase')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-[#D7E4DB] text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <ShoppingCart className="w-4 h-4 text-[#1B5E32]" />
            <span>Purchase (F3)</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/stock')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-[#D7E4DB] text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <PackageCheck className="w-4 h-4 text-[#1B5E32]" />
            <span>Check Stock</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-[#D7E4DB] text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-[#1B5E32]" />
            <span>View Reports</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/whatsapp-share')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send on WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-[#D7E4DB] text-slate-800 text-xs font-bold cursor-pointer transition-colors"
          >
            <SettingsIcon className="w-4 h-4 text-[#1B5E32]" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
