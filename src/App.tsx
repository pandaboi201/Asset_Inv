import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { useSession } from '@/lib/store';
import { AppLayout } from '@/components/layout/AppLayout';
import { Toaster } from '@/components/ui/toast';
import { ConfirmHost } from '@/components/ui/confirm';
import { Login } from '@/pages/Login';
import { Dashboard } from '@/pages/Dashboard';
import { Assets } from '@/pages/Assets';
import { AssetDetail } from '@/pages/AssetDetail';
import { Inventory } from '@/pages/Inventory';
import { Suppliers } from '@/pages/Suppliers';
import { Issues } from '@/pages/Issues';
import { Maintenance } from '@/pages/Maintenance';
import { Repairs } from '@/pages/Repairs';
import { Parts } from '@/pages/Parts';
import { CCTV } from '@/pages/CCTV';
import { Reports } from '@/pages/Reports';
import { HistoryPage } from '@/pages/History';
import { UsersPage } from '@/pages/Users';
import { Notifications } from '@/pages/Notifications';
import { SettingsPage } from '@/pages/Settings';
import { SearchX } from 'lucide-react';

function NotFound() {
  return (
    <div className="p-8 grid place-items-center min-h-[70vh]">
      <div className="text-center text-muted">
        <SearchX size={52} className="mx-auto mb-4 opacity-50" />
        <h4 className="text-content text-lg font-semibold">Page not found</h4>
        <p className="mb-4">The page you're looking for doesn't exist.</p>
        <Link to="/" className="inline-flex h-10 items-center px-4 rounded-lg bg-primary text-white font-semibold">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  const session = useSession();

  return (
    <BrowserRouter>
      {session ? (
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/assets" element={<Assets />} />
            <Route path="/assets/:id" element={<AssetDetail />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/issues" element={<Issues />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/repairs" element={<Repairs />} />
            <Route path="/parts" element={<Parts />} />
            <Route path="/cctv" element={<CCTV />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      ) : (
        <Login />
      )}
      <Toaster />
      <ConfirmHost />
    </BrowserRouter>
  );
}
