import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import JobRequestsPage from './pages/JobRequestsPage';
import StockListPage from './pages/StockListPage';
import PeriodicChecks from './pages/PeriodicChecks';
import EquipmentListPage from './pages/EquipmentListPage';
import EquipmentDetailPage from './pages/EquipmentDetailPage';
import QrScannerPage from './pages/QrScannerPage';
import AdminPanelPage from './pages/AdminPanelPage';
import ReportsPage from './pages/ReportsPage';
import MaintenanceRecordsPage from './pages/MaintenanceRecordsPage';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Korumalı Rota (Protected Route) Bileşeni
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Admin'e özel rota — ADMIN değilse dashboard'a at
const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />;
  return children;
};


function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
      
      {/* KORUMALI ROTALAR */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/job-requests" element={<JobRequestsPage />} />
        <Route path="/breakdown-create" element={<JobRequestsPage />} />
        <Route path="/stock" element={<StockListPage />} />
        <Route path="/periodic" element={<PeriodicChecks />} />
        <Route path="/equipment" element={<EquipmentListPage />} />
        <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
        <Route path="/qr-scanner" element={<QrScannerPage />} />
        <Route path="/admin" element={<AdminRoute><AdminPanelPage /></AdminRoute>} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/maintenance-records" element={<MaintenanceRecordsPage />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;