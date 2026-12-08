import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Settings as SettingsIcon,
  Store,
  Users,
  Sliders,
  CloudUpload,
  Info,
  Save,
  Plus,
  Trash2,
  ShieldCheck,
  Globe,
  Leaf,
  Download,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { useAppStore } from '../store/useAppStore';

export default function Settings() {
  const { language, setLanguage, addToast } = useAppStore();

  const savedSettings = useLiveQuery(() => db.settings.get('business'), []);
  const systemUsers = useLiveQuery(() => db.systemUsers.toArray(), []) || [];

  const [activeTab, setActiveTab] = useState('business');
  const [form, setForm] = useState({
    businessName: 'Nisarg Agro',
    displayName: 'Krushi Seva Kendra - Nisarg Agro',
    ownerName: 'Ritesh Rajput',
    mobile: '+91 98230 11223',
    address: 'Bhadgaon, Tal. Bhadgaon, Dist. Jalgaon - 424101, Maharashtra',
    seedsLicence: 'RJ-12345',
    fertilizerLicence: 'F-67890',
    state: 'Maharashtra',
    currency: 'INR',
    financialYearStart: '01 Apr',
    showSuggestions: true,
    lowStockAlerts: true,
    autoPrintAfterSave: false,
    lastBackup: 'Today, 9:02 AM',
  });

  const [showAddUser, setShowAddUser] = useState(false);
  const [userForm, setUserForm] = useState({ name: '', role: 'Billing', pin: '1234' });

  useEffect(() => {
    if (savedSettings) {
      setForm((prev) => ({ ...prev, ...savedSettings }));
    }
  }, [savedSettings]);

  const handleSaveSettings = async (e) => {
    e?.preventDefault();
    await db.settings.put({ id: 'business', ...form });
    addToast('Business settings saved!');
  };

  const handleBackupNow = async () => {
    const dump = {
      exportedAt: new Date().toISOString(),
      items: await db.items.toArray(),
      batches: await db.batches.toArray(),
      bills: await db.bills.toArray(),
      purchases: await db.purchases.toArray(),
      customers: await db.customers.toArray(),
      suppliers: await db.suppliers.toArray(),
      payments: await db.payments.toArray(),
      farmers: await db.farmers.toArray(),
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Nisarg_Agro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    const nowLabel = `Today, ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    setForm((f) => ({ ...f, lastBackup: nowLabel }));
    await db.settings.update('business', { lastBackup: nowLabel });
    addToast('Full offline backup downloaded!');
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!userForm.name.trim()) return;
    await db.systemUsers.add({
      name: userForm.name.trim(),
      role: userForm.role,
      pin: userForm.pin || '1234',
      status: 'Active',
      permissions: {
        billing: true,
        purchase: userForm.role !== 'Billing',
        items: userForm.role !== 'Billing',
        reports: userForm.role === 'Owner' || userForm.role === 'Manager',
        settings: userForm.role === 'Owner',
        deleteRecords: userForm.role === 'Owner',
      },
    });
    setShowAddUser(false);
    setUserForm({ name: '', role: 'Billing', pin: '1234' });
    addToast('User added');
  };

  const togglePermission = async (user, permKey) => {
    const nextPerms = {
      ...(user.permissions || {}),
      [permKey]: !user.permissions?.[permKey],
    };
    await db.systemUsers.update(user.id, { permissions: nextPerms });
    addToast(`Updated ${permKey} permission for ${user.name}`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-[#112A1B] tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-[#1B5E32]" />
          <span>Settings</span>
        </h1>
        <p className="text-xs text-slate-600 font-medium">
          Manage your business, users, permissions, preferences and data.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'business', label: 'Business', icon: Store },
          { key: 'users', label: 'Users & Access', icon: Users },
          { key: 'preferences', label: 'Preferences', icon: Sliders },
          { key: 'backup', label: 'Backup & Data', icon: CloudUpload },
          { key: 'about', label: 'About', icon: Info },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                activeTab === t.key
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

      {/* Business Tab */}
      {activeTab === 'business' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-4">
            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm text-[#112A1B]">
                  <Store className="w-4 h-4 text-[#1B5E32]" />
                  <span>Business Information</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#1B5E32] font-bold text-[11px]">
                  Non-GST Mode
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Business Name *</label>
                <input
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Display Name (App)</label>
                <input
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner Name *</label>
                  <input
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address *</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seeds Licence No.</label>
                  <input
                    value={form.seedsLicence}
                    onChange={(e) => setForm({ ...form, seedsLicence: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fertilizer Licence No.</label>
                  <input
                    value={form.fertilizerLicence}
                    onChange={(e) => setForm({ ...form, fertilizerLicence: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>

            {/* User Management Summary */}
            <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-[#112A1B] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1B5E32]" />
                  <span>User Management</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddUser(true)}
                  className="px-3 py-1.5 border border-[#D7E4DB] hover:bg-emerald-50 rounded-lg font-bold text-[#1B5E32] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add User</span>
                </button>
              </div>

              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                  <tr>
                    <th className="py-2 px-2.5">#</th>
                    <th className="py-2 px-2.5">User Name</th>
                    <th className="py-2 px-2.5">Role</th>
                    <th className="py-2 px-2.5">Status</th>
                    <th className="py-2 px-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {systemUsers.map((u, idx) => (
                    <tr key={u.id}>
                      <td className="py-2 px-2.5 text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-2.5 font-bold text-slate-900">{u.name}</td>
                      <td className="py-2 px-2.5">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold text-[11px]">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-2 px-2.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                          {u.status}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-center">
                        <button
                          type="button"
                          onClick={async () => {
                            await db.systemUsers.delete(u.id);
                            addToast(`Removed ${u.name}`);
                          }}
                          className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-4 text-xs">
            {/* Business Logo */}
            <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3">
              <div className="font-bold text-sm text-[#112A1B]">Business Logo</div>
              <div className="bg-[#EEF8F0] border border-[#D3EAD8] rounded-xl p-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#1B5E32] text-white flex items-center justify-center shrink-0">
                  <Leaf className="w-6 h-6 text-lime-300" />
                </div>
                <div>
                  <div className="text-lg font-extrabold text-[#19542E]">{form.businessName}</div>
                  <div className="text-xs font-semibold text-[#2E6F44]">Krushi Seva Kendra</div>
                </div>
              </div>
            </div>

            {/* Regional Settings */}
            <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-3">
              <div className="font-bold text-sm text-[#112A1B] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#1B5E32]" />
                <span>Regional &amp; Business Settings</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    value={form.state}
                    readOnly
                    className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Currency</label>
                  <input
                    value="₹ Indian Rupee (INR)"
                    readOnly
                    className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                  >
                    <option value="en">English</option>
                    <option value="mr">मराठी (Marathi)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Financial Year Start</label>
                  <input
                    value={form.financialYearStart}
                    onChange={(e) => setForm({ ...form, financialYearStart: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Data Backup */}
            <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-[#112A1B]">Data Backup</div>
                <div className="text-slate-500 mt-0.5">Last Backup: {form.lastBackup}</div>
              </div>
              <button
                type="button"
                onClick={handleBackupNow}
                className="px-4 py-2 bg-[#1B5E32] hover:bg-[#144726] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Backup Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users & Permissions Tab (Screen 20) */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-[#DCE8DF] p-4 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm text-[#112A1B] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1B5E32]" />
                <span>Users &amp; Role Permissions</span>
              </h2>
              <p className="text-slate-500">Control module-level access for each staff member.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser(true)}
              className="px-3.5 py-2 bg-[#1B5E32] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add User</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F6FBF7] border-b border-[#DCE8DF] text-slate-700">
                <tr>
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3 text-center">New Bill</th>
                  <th className="py-2.5 px-3 text-center">Purchase</th>
                  <th className="py-2.5 px-3 text-center">Items &amp; Stock</th>
                  <th className="py-2.5 px-3 text-center">Reports</th>
                  <th className="py-2.5 px-3 text-center">Settings</th>
                  <th className="py-2.5 px-3 text-center">Delete Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {systemUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{u.name}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700">{u.role}</td>
                    {['billing', 'purchase', 'items', 'reports', 'settings', 'deleteRecords'].map((perm) => (
                      <td key={perm} className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(u.permissions?.[perm])}
                          onChange={() => togglePermission(u, perm)}
                          className="w-4 h-4 accent-[#1B5E32] cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="bg-white rounded-xl border border-[#DCE8DF] p-5 shadow-2xs max-w-xl space-y-3 text-xs">
          <div className="font-bold text-sm text-[#112A1B]">App Preferences</div>
          {[
            { key: 'showSuggestions', label: 'Show item suggestions while billing' },
            { key: 'lowStockAlerts', label: 'Enable low stock & expiry alerts' },
            { key: 'autoPrintAfterSave', label: 'Print bill automatically after saving' },
          ].map((pref) => (
            <label key={pref.key} className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[pref.key])}
                onChange={(e) => setForm({ ...form, [pref.key]: e.target.checked })}
                className="w-4 h-4 accent-[#1B5E32]"
              />
              <span className="font-medium text-slate-800">{pref.label}</span>
            </label>
          ))}
          <button
            type="button"
            onClick={handleSaveSettings}
            className="px-5 py-2 bg-[#1B5E32] text-white rounded-xl font-bold cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      )}

      {/* Backup Tab */}
      {activeTab === 'backup' && (
        <div className="bg-white rounded-xl border border-[#DCE8DF] p-5 shadow-2xs max-w-xl space-y-3 text-xs">
          <div className="font-bold text-sm text-[#112A1B]">Offline IndexedDB Backup</div>
          <p className="text-slate-600">
            All bills, stock, purchases, customers, suppliers, and SATHI records are stored locally in your browser&apos;s IndexedDB. Export a JSON snapshot anytime.
          </p>
          <button
            type="button"
            onClick={handleBackupNow}
            className="px-5 py-2.5 bg-[#1B5E32] text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Full JSON Backup</span>
          </button>
        </div>
      )}

      {/* About Tab */}
      {activeTab === 'about' && (
        <div className="bg-white rounded-xl border border-[#DCE8DF] p-6 shadow-2xs max-w-xl space-y-2 text-xs">
          <div className="text-lg font-extrabold text-[#112A1B]">
            Krushi Seva Kendra Billing &amp; Stock Software
          </div>
          <p className="text-slate-600">
            Built for <strong>Nisarg Agro</strong> (Owner: Ritesh Rajput), Bhadgaon, Jalgaon, Maharashtra.
          </p>
          <p className="text-slate-600">
            Developed by <strong>Rootmile Technologies</strong> • Offline-First • Strictly Non-GST.
          </p>
        </div>
      )}

      {/* Add User Modal (full screen sheet on mobile) */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-sm sm:rounded-2xl border border-[#DCE8DF] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#1B5E32] text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Add System User</span>
              <button type="button" onClick={() => setShowAddUser(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Owner">Owner</option>
                  <option value="Manager">Manager</option>
                  <option value="Billing">Billing</option>
                  <option value="Cashier">Cashier</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Login PIN</label>
                <input
                  value={userForm.pin}
                  onChange={(e) => setUserForm({ ...userForm, pin: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1B5E32] text-white rounded-lg font-bold cursor-pointer"
                >
                  Save User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
