import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Sprout,
  FileSpreadsheet,
  Plus,
  Users,
  Map,
  Bell,
  Search,
  Phone,
  MapPin,
  Sparkles,
  MessageCircle,
  BarChart3,
  FileText,
  User,
  Bot,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';
import { exportToExcel } from '../utils/excel';

export default function SathiManagement() {
  const navigate = useNavigate();
  const { addToast } = useAppStore();

  const farmers = useLiveQuery(() => db.farmers.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];

  const [search, setSearch] = useState('');
  const [villageFilter, setVillageFilter] = useState('All');
  const [cropFilter, setCropFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(2);

  const [showAddFarmer, setShowAddFarmer] = useState(false);
  const [farmerForm, setFarmerForm] = useState({
    name: '',
    mobile: '',
    village: 'Bhadgaon',
    mainCrop: 'Soybean',
    areaAcres: 5,
  });

  const villages = useMemo(
    () => ['All', ...Array.from(new Set(farmers.map((f) => f.village).filter(Boolean)))],
    [farmers]
  );
  const crops = useMemo(
    () => ['All', ...Array.from(new Set(farmers.map((f) => f.mainCrop).filter(Boolean)))],
    [farmers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return farmers.filter((f) => {
      if (villageFilter !== 'All' && f.village !== villageFilter) return false;
      if (cropFilter !== 'All' && f.mainCrop !== cropFilter) return false;
      if (statusFilter !== 'All' && f.status !== statusFilter) return false;
      if (
        q &&
        !f.name.toLowerCase().includes(q) &&
        !(f.mobile || '').includes(q) &&
        !(f.village || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [farmers, search, villageFilter, cropFilter, statusFilter]);

  const selectedFarmer = useMemo(
    () => farmers.find((f) => f.id === selectedId) || filtered[0] || farmers[0] || null,
    [farmers, filtered, selectedId]
  );

  const totalArea = useMemo(
    () => farmers.reduce((s, f) => s + (Number(f.areaAcres) || 0), 0).toFixed(1),
    [farmers]
  );

  const handleAddFarmer = async (e) => {
    e.preventDefault();
    if (!farmerForm.name.trim()) return;
    const newId = await db.farmers.add({
      name: farmerForm.name.trim(),
      mobile: farmerForm.mobile.trim(),
      village: farmerForm.village.trim(),
      mainCrop: farmerForm.mainCrop.trim(),
      areaAcres: Number(farmerForm.areaAcres) || 1,
      status: 'Active',
      crops: [
        {
          crop: farmerForm.mainCrop.trim(),
          area: Number(farmerForm.areaAcres) || 1,
          sowingDate: '2025-06-20',
          stage: 'Growing',
        },
      ],
      recommendation: 'Monitor crop moisture and apply balanced NPK as per soil test.',
    });
    setSelectedId(newId);
    setShowAddFarmer(false);
    setFarmerForm({ name: '', mobile: '', village: 'Bhadgaon', mainCrop: 'Soybean', areaAcres: 5 });
    addToast('Registered new farmer in SATHI');
  };

  const handleExport = async () => {
    await exportToExcel(filtered, 'SATHI_Farmers', 'Nisarg_Agro_SATHI_Farmers.xlsx');
    addToast('Exported SATHI farmers to Excel');
  };

  const handleSendAdvisory = () => {
    if (!selectedFarmer) return;
    const msg = `नमस्कार ${selectedFarmer.name},\n\nSATHI कृषी सल्ला (${selectedFarmer.mainCrop}):\n${selectedFarmer.recommendation}\n\n- Nisarg Agro, Bhadgaon`;
    const phone = (selectedFarmer.mobile || '').replace(/\D/g, '');
    const waPhone = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    addToast(`Advisory opened in WhatsApp for ${selectedFarmer.name}`);
  };

  const handleOpenProfile = () => {
    if (!selectedFarmer) return;
    const matchedCust = customers.find((c) => c.name === selectedFarmer.name);
    if (matchedCust) navigate(`/customers/${matchedCust.id}`);
    else navigate('/parties');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight flex items-center gap-2">
            <Sprout className="w-6 h-6 text-[#1B5E32]" />
            <span>SATHI Management</span>
          </h1>
          <p className="text-xs text-slate-600 font-medium">
            Manage farmer registrations, crop details, and SATHI recommendations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/sathi/helper')}
            className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl text-xs font-bold text-[#1B5E32] flex items-center gap-1.5 cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>SATHI AI Assistant</span>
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
            onClick={() => setShowAddFarmer(true)}
            className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Farmer</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Registered Farmers', val: farmers.length, icon: Users, bg: 'bg-[#EEF8F0] border-[#D3EAD8]', iconCls: 'bg-emerald-100 text-emerald-700' },
          { label: 'Active Crops', val: farmers.filter((f) => f.status === 'Active').length, icon: Sprout, bg: 'bg-[#EFF6FF] border-[#D6E6FD]', iconCls: 'bg-blue-100 text-blue-700' },
          { label: 'Total Area', val: `${totalArea} Acres`, icon: Map, bg: 'bg-[#FFFBEB] border-[#FDE8B4]', iconCls: 'bg-amber-100 text-amber-700' },
          { label: 'Pending Advisories', val: farmers.filter((f) => f.status === 'Active').length, icon: Bell, bg: 'bg-[#FEF2F2] border-[#FAD4D4]', iconCls: 'bg-rose-100 text-rose-700' },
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
      <div className="bg-white rounded-xl border border-[#DCE8DF] p-3 flex flex-wrap items-center gap-2.5 shadow-2xs text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search farmer by name, mobile or village..."
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg focus:outline-none focus:border-[#1B5E32]"
          />
        </div>
        <select
          value={villageFilter}
          onChange={(e) => setVillageFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg font-semibold text-slate-700"
        >
          {villages.map((v) => (
            <option key={v} value={v}>
              {v === 'All' ? 'All Villages' : v}
            </option>
          ))}
        </select>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg font-semibold text-slate-700"
        >
          {crops.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Crops' : c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 bg-white border border-[#D7E4DB] rounded-lg font-semibold text-slate-700"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Table (Desktop) & Cards (Mobile) */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#DCE8DF] overflow-hidden shadow-2xs">
          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map((f) => {
              const isSelected = selectedFarmer?.id === f.id;
              return (
                <div
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  className={`p-3.5 cursor-pointer text-xs space-y-1 ${isSelected ? 'bg-[#E5F4E9]' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{f.name}</span>
                    <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${f.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {f.status}
                    </span>
                  </div>
                  <div className="text-slate-600">{f.mobile} • {f.village}</div>
                  <div className="flex justify-between text-slate-700 font-semibold pt-0.5">
                    <span>Crop: {f.mainCrop}</span>
                    <span>{f.areaAcres} Acres</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                <tr>
                  <th className="py-3 px-3 font-bold">#</th>
                  <th className="py-3 px-3 font-bold">Farmer Name</th>
                  <th className="py-3 px-3 font-bold">Mobile No.</th>
                  <th className="py-3 px-3 font-bold">Village</th>
                  <th className="py-3 px-3 font-bold">Main Crop</th>
                  <th className="py-3 px-3 font-bold text-right">Area (Acres)</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((f, idx) => {
                  const isSelected = selectedFarmer?.id === f.id;
                  return (
                    <tr
                      key={f.id}
                      onClick={() => setSelectedId(f.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#E5F4E9]' : 'hover:bg-emerald-50/50'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{f.name}</td>
                      <td className="py-2.5 px-3 text-slate-700">{f.mobile}</td>
                      <td className="py-2.5 px-3 text-slate-600">{f.village}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{f.mainCrop}</td>
                      <td className="py-2.5 px-3 text-right font-semibold">{f.areaAcres}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] ${
                            f.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Farmer Details Panel */}
        <div className="lg:col-span-4 space-y-3">
          {selectedFarmer && (
            <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#E8F5EC] text-[#1B5E32] font-extrabold text-lg flex items-center justify-center shrink-0">
                  {selectedFarmer.name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-base text-[#112A1B] truncate">
                    {selectedFarmer.name}
                  </div>
                  <div className="text-slate-600 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#1B5E32]" />
                    <span>{selectedFarmer.mobile}</span>
                  </div>
                  <div className="text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#1B5E32]" />
                    <span>{selectedFarmer.village}, Jalgaon</span>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5 text-[#1B5E32]" />
                  <span>Crop Details</span>
                </div>
                <div className="border border-slate-100 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="py-1.5 px-2">Crop</th>
                        <th className="py-1.5 px-2">Area</th>
                        <th className="py-1.5 px-2">Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedFarmer.crops || []).map((c, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 px-2 font-bold">{c.crop}</td>
                          <td className="py-1.5 px-2">{c.area} Acres</td>
                          <td className="py-1.5 px-2">
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                              {c.stage}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>SATHI Recommendation</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/sathi/helper')}
                    className="text-[11px] font-bold text-[#1B5E32] hover:underline cursor-pointer"
                  >
                    Ask AI
                  </button>
                </div>
                <div className="font-bold text-[#112A1B]">{selectedFarmer.mainCrop}</div>
                <p className="text-slate-700 leading-relaxed">{selectedFarmer.recommendation}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleSendAdvisory}
                  className="py-2 px-2.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-xl font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>Send Advisory</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/sathi/helper')}
                  className="py-2 px-2.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-xl font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-[#1B5E32]" />
                  <span>AI Helper</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/ledger')}
                  className="py-2 px-2.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-xl font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-[#1B5E32]" />
                  <span>Ledger</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenProfile}
                  className="py-2 px-2.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-xl font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#1B5E32]" />
                  <span>Full Profile</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Farmer Modal (full screen sheet on mobile) */}
      {showAddFarmer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-md sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Register Farmer in SATHI</span>
              <button type="button" onClick={() => setShowAddFarmer(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddFarmer} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Farmer Name *</label>
                <input
                  required
                  value={farmerForm.name}
                  onChange={(e) => setFarmerForm({ ...farmerForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile</label>
                  <input
                    value={farmerForm.mobile}
                    onChange={(e) => setFarmerForm({ ...farmerForm, mobile: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Village</label>
                  <input
                    value={farmerForm.village}
                    onChange={(e) => setFarmerForm({ ...farmerForm, village: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Main Crop</label>
                  <input
                    value={farmerForm.mainCrop}
                    onChange={(e) => setFarmerForm({ ...farmerForm, mainCrop: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area (Acres)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={farmerForm.areaAcres}
                    onChange={(e) => setFarmerForm({ ...farmerForm, areaAcres: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddFarmer(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Farmer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
