
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/customer/LandingPage';
import { UploadPage } from './pages/customer/UploadPage';
import { SettingsPage } from './pages/customer/SettingsPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { TrackingPage } from './pages/customer/TrackingPage';
import { Dashboard } from './pages/admin/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Customer Routes */}
          <Route index element={<LandingPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="tracking" element={<TrackingPage />} />
          
          {/* Admin Routes */}
          <Route path="admin" element={<Dashboard />} />
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
