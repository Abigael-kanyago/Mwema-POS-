import React, { useState } from 'react';
import { History, Wheat, Factory, RefreshCw, ShieldCheck, Lock, Unlock, KeyRound, Menu } from 'lucide-react';
import AdminPinModal from './AdminPinModal';
import ChangePinModal from './ChangePinModal';

export default function Header({
  activeTab,
  setActiveTab,
  onRefresh,
  isRefreshing,
  settings,
  isAdmin,
  setIsAdmin,
  onToggleMobileSidebar
}) {
  const [showPinModal, setShowPinModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const titles = {
    dashboard: { title: 'Operational Dashboard', subtitle: 'Overview of stock, production, and financials' },
    pos: { title: 'Point of Sale (POS)', subtitle: 'Fast counter sales, wholesale packaging & receipting' },
    maize: { title: 'Raw Maize Procurement', subtitle: 'Stock-in from grain farmers and suppliers' },
    production: { title: 'Milling & Production', subtitle: 'Grain conversion, extraction yield & bran tracking' },
    products: { title: 'Products & Finished Stock', subtitle: 'Inventory catalog, retail prices & stock alerts' },
    sales: { title: 'Sales & Invoices History', subtitle: 'All completed orders, credit balances & receipts' },
    customers: { title: 'Customers & Debtors', subtitle: 'Credit accounts, limits and balance settlements' },
    wages: { title: 'Staff Wages & Payroll', subtitle: 'Daily millers, piece-rate packers & monthly pay' },
    expenses: { title: 'Operating Expenses', subtitle: 'Power tokens, mill repairs, fuel & consumables' },
    reports: { title: 'Financial Statements & Yield Reports', subtitle: 'Profit & Loss, extraction analysis & balance sheet' },
    settings: { title: 'System Configuration', subtitle: 'Business name, currency, address and print settings' },
  };

  const current = titles[activeTab] || { title: 'Jenma Millers POS', subtitle: 'Business Management' };

  // Guard admin actions
  const handleAdminAction = (action) => {
    if (isAdmin) {
      action();
    } else {
      setPendingAction(() => action);
      setShowPinModal(true);
    }
  };

  return (
    <header className="bg-white border-b border-emerald-900/10 px-3.5 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between no-print sticky top-0 z-20 shadow-xs">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile Hamburger Toggle */}
        <button
          onClick={onToggleMobileSidebar}
          className="md:hidden p-1.5 -ml-1 text-slate-700 hover:text-[#165b37] hover:bg-slate-100 rounded-xl transition shrink-0"
          title="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-black text-[#0d2e1c] tracking-tight truncate max-w-[155px] sm:max-w-none">
            {current.title}
          </h2>
          <p className="hidden sm:block text-xs text-slate-500 mt-0.5 truncate">{current.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Admin Authorization Status Pill */}
        {isAdmin ? (
          <button
            onClick={() => setIsAdmin(false)}
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-50 text-[#165b37] border border-emerald-300 hover:bg-emerald-100 transition shadow-xs"
            title="Click to lock Admin mode"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#165b37]" />
            <span className="hidden sm:inline">Admin Mode</span>
            <span className="sm:hidden">Admin</span>
            <span className="text-[10px] text-slate-400 font-normal ml-0.5">(Lock)</span>
          </button>
        ) : (
          <button
            onClick={() => setShowPinModal(true)}
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition shadow-xs"
            title="Admin Login"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Admin Login</span>
            <span className="sm:hidden">Login</span>
          </button>
        )}

        {/* Change Admin PIN Quick Button (Visible when Admin is logged in) */}
        {isAdmin && (
          <button
            onClick={() => setShowChangePinModal(true)}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition shadow-xs"
            title="Change Admin Passcode PIN"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#f3a818]" />
            <span className="hidden md:inline">Change PIN</span>
          </button>
        )}

        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-1.5 sm:p-2 text-slate-500 hover:text-[#165b37] hover:bg-emerald-50 rounded-lg transition"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#165b37]' : ''}`} />
          </button>
        )}

        {/* Quick Admin Recording Shortcuts - Only visible on desktop */}
        {isAdmin && (
          <div className="hidden lg:flex items-center gap-1.5">
            {activeTab !== 'sales' && (
              <button
                onClick={() => setActiveTab('sales')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#165b37] hover:bg-[#11492b] text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                <History className="w-3.5 h-3.5 text-[#f3a818]" />
                <span>+ Sale</span>
              </button>
            )}

            {activeTab !== 'production' && (
              <button
                onClick={() => setActiveTab('production')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0d2e1c] hover:bg-[#14422b] text-white text-xs font-bold rounded-xl shadow-xs transition"
              >
                <Factory className="w-3.5 h-3.5 text-emerald-400" />
                <span>+ Batch</span>
              </button>
            )}

            {activeTab !== 'maize' && (
              <button
                onClick={() => setActiveTab('maize')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] text-xs font-black rounded-xl shadow-xs transition"
              >
                <Wheat className="w-3.5 h-3.5" />
                <span>+ Maize</span>
              </button>
            )}
          </div>
        )}
      </div>

      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingAction(null);
        }}
        onSuccess={() => {
          setIsAdmin(true);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
      />

      <ChangePinModal
        isOpen={showChangePinModal}
        onClose={() => setShowChangePinModal(false)}
      />
    </header>
  );
}
