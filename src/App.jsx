import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { seedDatabaseIfEmpty } from './db/database';
import { useAppStore } from './store/useAppStore';
import DesktopShell from './components/layout/DesktopShell';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const NewBill = lazy(() => import('./pages/NewBill'));
const BillPreview = lazy(() => import('./pages/BillPreview'));
const ItemsManagement = lazy(() => import('./pages/ItemsManagement'));
const AddEditItem = lazy(() => import('./pages/AddEditItem'));
const BatchStockDetails = lazy(() => import('./pages/BatchStockDetails'));
const PurchaseEntry = lazy(() => import('./pages/PurchaseEntry'));
const StockOverview = lazy(() => import('./pages/StockOverview'));
const CustomersSuppliers = lazy(() => import('./pages/CustomersSuppliers'));
const CustomerProfile = lazy(() => import('./pages/CustomerProfile'));
const Payments = lazy(() => import('./pages/Payments'));
const PartyLedger = lazy(() => import('./pages/PartyLedger'));
const WhatsAppSharing = lazy(() => import('./pages/WhatsAppSharing'));
const SathiManagement = lazy(() => import('./pages/SathiManagement'));
const SathiHelper = lazy(() => import('./pages/SathiHelper'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-xs font-semibold text-[#1B5E32]">
      <div className="flex items-center gap-2.5 bg-white border border-[#DCE8DF] rounded-xl px-4 py-2.5 shadow-2xs">
        <span className="w-3.5 h-3.5 rounded-full border-2 border-[#1B5E32] border-t-transparent animate-spin" />
        <span>Loading screen...</span>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedDatabaseIfEmpty().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#F3F8F4] flex items-center justify-center text-sm font-semibold text-[#1B5E32]">
        Loading Nisarg Agro — Krushi Seva Kendra...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DesktopShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="new-bill" element={<NewBill />} />
            <Route path="bill-preview/:id?" element={<BillPreview />} />
            <Route path="whatsapp-share/:id?" element={<WhatsAppSharing />} />
            <Route path="items" element={<ItemsManagement />} />
            <Route path="items/new" element={<AddEditItem />} />
            <Route path="items/edit/:id" element={<AddEditItem />} />
            <Route path="batches/:id" element={<BatchStockDetails />} />
            <Route path="purchase" element={<PurchaseEntry />} />
            <Route path="stock" element={<StockOverview />} />
            <Route path="parties" element={<CustomersSuppliers />} />
            <Route path="customers/:id" element={<CustomerProfile />} />
            <Route path="payments" element={<Payments />} />
            <Route path="ledger" element={<PartyLedger />} />
            <Route path="reports" element={<Reports />} />
            <Route path="sathi" element={<SathiManagement />} />
            <Route path="sathi/helper" element={<SathiHelper />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
