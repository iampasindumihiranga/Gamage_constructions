import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import GoodsPage from './pages/GoodsPage';
import CustomersPage from './pages/CustomersPage';
import RentalsPage from './pages/RentalsPage';
import StockManagementPage from './pages/StockManagementPage';
import ReturnsPage from './pages/ReturnsPage';
import ReturnHistoryPage from './pages/ReturnHistoryPage';
import PlaceholderPage from './pages/PlaceholderPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import authService from './services/authService';

import { GoodsProvider } from './context/GoodsContext';
import { CustomerProvider } from './context/CustomerContext';
import { RentalProvider } from './context/RentalContext';

function ProtectedRoute({ children }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <GoodsProvider>
      <CustomerProvider>
        <RentalProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Admin Login Route */}
              <Route path="/login" element={<LoginPage />} />

              {/* Protected Admin Routes within Shared Responsive MainLayout */}
              <Route
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Navigate to="/goods" replace />} />
                <Route path="/dashboard" element={<Navigate to="/goods" replace />} />

                {/* 1. Goods Fleet Management */}
                <Route path="/goods" element={<GoodsPage />} />

                {/* 2. Customers Directory & Auto ID Management */}
                <Route path="/customers" element={<CustomersPage />} />

                {/* 3. Assign Goods / Rentals Cart & Sum Calculator */}
                <Route path="/rentals" element={<RentalsPage />} />

                {/* 4. Stock Management & Warehouse Fleet Tracking */}
                <Route path="/stock" element={<StockManagementPage />} />

                {/* Redirect /payments */}
                <Route path="/payments" element={<Navigate to="/goods" replace />} />

                {/* 6. Returns Inspection & Stock Condition Check-In */}
                <Route path="/returns" element={<ReturnsPage />} />

                {/* 7. Dedicated Return History */}
                <Route path="/return-history" element={<ReturnHistoryPage />} />

                {/* Auxiliary / Phase Modules */}
                <Route
                  path="/categories"
                  element={
                    <PlaceholderPage
                      title="Equipment Categories"
                      moduleName="Categories"
                      phase="Phase 2"
                      dbTable="equipment_categories"
                      endpoints={[
                        { method: 'GET', path: '/api/categories' },
                        { method: 'POST', path: '/api/categories' },
                        { method: 'PUT', path: '/api/categories/{id}' }
                      ]}
                    />
                  }
                />

                <Route
                  path="/maintenance"
                  element={
                    <PlaceholderPage
                      title="Equipment Maintenance Records"
                      moduleName="Maintenance"
                      phase="Phase 5"
                      dbTable="maintenance_records"
                      endpoints={[
                        { method: 'GET', path: '/api/maintenance' },
                        { method: 'POST', path: '/api/maintenance' },
                        { method: 'PUT', path: '/api/maintenance/{id}' }
                      ]}
                    />
                  }
                />

                <Route
                  path="/reports"
                  element={
                    <PlaceholderPage
                      title="Reports & Analytics"
                      moduleName="Reports"
                      phase="Phase 6"
                      dbTable="vw_rental_balances, vw_overdue_rentals, vw_goods_inventory_summary"
                      endpoints={[
                        { method: 'GET', path: '/api/reports/dashboard' },
                        { method: 'GET', path: '/api/reports/balances' },
                        { method: 'GET', path: '/api/reports/overdue' }
                      ]}
                    />
                  }
                />
              </Route>

              {/* 404 Catch-All Route */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </RentalProvider>
      </CustomerProvider>
    </GoodsProvider>
  );
}
