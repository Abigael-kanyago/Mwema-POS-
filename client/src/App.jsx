import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import MaizePurchases from './components/MaizePurchases';
import Production from './components/Production';
import Products from './components/Products';
import SalesHistory from './components/SalesHistory';
import Customers from './components/Customers';
import Wages from './components/Wages';
import Expenses from './components/Expenses';
import FinancialReports from './components/FinancialReports';
import Settings from './components/Settings';
import { fetchJson } from './api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({
    business_name: 'Jenma Millers Ltd',
    business_tagline: 'Quality Sifted Maize Flour & Animal Feeds',
    currency_symbol: 'KES',
    phone: '+254 700 000 000',
    address: 'Industrial Area, Mill Road',
    receipt_footer: 'Thank you for choosing Jenma Millers Ltd! Quality guaranteed.'
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Admin Mode state (defaults to false for staff mode, can be unlocked via Admin PIN)
  const [isAdmin, setIsAdminState] = useState(() => {
    const saved = sessionStorage.getItem('mwema_is_admin');
    return saved !== null ? saved === 'true' : false;
  });

  const setIsAdmin = (val) => {
    setIsAdminState(val);
    sessionStorage.setItem('mwema_is_admin', val ? 'true' : 'false');
  };

  const refreshData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [dashRes, prodRes, custRes, setRes] = await Promise.all([
        fetchJson('/dashboard'),
        fetchJson('/products'),
        fetchJson('/customers'),
        fetchJson('/settings')
      ]);

      setDashboardData(dashRes.data || null);
      setProducts(prodRes.products || []);
      setCustomers(custRes.customers || []);
      if (setRes.settings) {
        setSettings(setRes.settings);
      }
    } catch (err) {
      console.error('Data refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!isAdmin && activeTab === 'settings') {
      setActiveTab('dashboard');
    }
  }, [isAdmin, activeTab]);

  const lowStockCount = dashboardData?.lowStockAlerts?.length || 0;

  return (
    <div className="flex h-screen bg-[#f8faf7] overflow-hidden font-sans">
      {/* Left Sidebar (Desktop fixed, Mobile sliding drawer) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        isAdmin={isAdmin}
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onRefresh={refreshData}
          isRefreshing={isRefreshing}
          settings={settings}
          isAdmin={isAdmin}
          setIsAdmin={setIsAdmin}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />

        {/* View Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto w-full">
          {activeTab === 'dashboard' && (
            <Dashboard
              data={dashboardData}
              setActiveTab={setActiveTab}
              settings={settings}
              isAdmin={isAdmin}
            />
          )}

          {activeTab === 'maize' && (
            <MaizePurchases
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'production' && (
            <Production
              products={products}
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'products' && (
            <Products
              products={products}
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'sales' && (
            <SalesHistory
              settings={settings}
              products={products}
              customers={customers}
              onSaleComplete={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'customers' && (
            <Customers
              customers={customers}
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
            />
          )}

          {activeTab === 'wages' && (
            <Wages
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'expenses' && (
            <Expenses
              settings={settings}
              onDataChange={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          )}

          {activeTab === 'reports' && (
            <FinancialReports
              settings={settings}
            />
          )}

          {activeTab === 'settings' && isAdmin && (
            <Settings
              settings={settings}
              onSaveSettings={refreshData}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
              setActiveTab={setActiveTab}
            />
          )}
        </main>
      </div>
    </div>
  );
}
