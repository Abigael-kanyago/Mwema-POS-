import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Wheat,
  Factory,
  Package,
  History,
  Users,
  Wallet,
  Receipt,
  BarChart3,
  Settings as SettingsIcon,
  KeyRound,
  X
} from 'lucide-react';
import ChangePinModal from './ChangePinModal';

export default function Sidebar({
  activeTab,
  setActiveTab,
  lowStockCount = 0,
  isAdmin = true,
  isOpen = false,
  onClose
}) {
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'maize', label: 'Maize Purchases', icon: Wheat },
    { id: 'production', label: 'Milling & Production', icon: Factory },
    { id: 'products', label: 'Products & Stock', icon: Package, count: lowStockCount },
    { id: 'sales', label: 'Sales & Invoices', icon: History },
    { id: 'customers', label: 'Customers & Debtors', icon: Users },
    { id: 'wages', label: 'Staff & Wages', icon: Wallet },
    { id: 'expenses', label: 'Operating Expenses', icon: Receipt },
    { id: 'reports', label: 'Financial Statements', icon: BarChart3 },
    ...(isAdmin ? [{ id: 'settings', label: 'Settings', icon: SettingsIcon }] : []),
  ];

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-xs transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 md:w-64 bg-[#0d2e1c] text-emerald-100 flex flex-col shrink-0 no-print border-r border-[#14422b] shadow-2xl md:shadow-xl md:static transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand Header with Real Logo */}
        <div className="p-4 border-b border-[#184e32] flex items-center justify-between bg-[#0a2416]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-11 rounded-xl bg-[#0b1114] shadow-md shadow-black/20 flex items-center justify-center shrink-0 overflow-hidden border border-amber-400/50">
              <img
                src="/logo.jpeg"
                alt="Jenma Millers Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-black text-white text-base tracking-wide leading-tight">JENMA</h1>
              <p className="text-[11px] text-[#f3a818] font-bold tracking-wider uppercase truncate">
                Millers Ltd
              </p>
              <p className="text-[9px] text-emerald-300/80 italic truncate">Quality Flour & Feeds</p>
            </div>
          </div>

          {/* Close Button on Mobile Drawer */}
          <button
            onClick={onClose}
            className="md:hidden p-1.5 text-emerald-300 hover:text-white hover:bg-[#14422b] rounded-lg transition"
            title="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (onClose) onClose();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition text-left group ${
                  isActive
                    ? 'bg-[#f3a818] text-[#0d2e1c] font-black shadow-lg shadow-amber-500/20'
                    : 'hover:bg-[#14422b] hover:text-white text-emerald-200/90'
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition ${
                    isActive ? 'text-[#0d2e1c]' : 'text-emerald-400 group-hover:text-[#f3a818]'
                  }`}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge && !isActive && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-[#f3a818]/20 text-[#f3a818] rounded-md border border-[#f3a818]/30">
                    {item.badge}
                  </span>
                )}
                {item.count > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      isActive ? 'bg-[#0d2e1c] text-[#f3a818]' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

      {/* Admin Security Quick Action (Visible on the side when Admin logs in) */}
      {isAdmin && (
        <div className="mx-3 mb-2 p-3 bg-[#0a2416] border border-[#184e32] rounded-xl shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-[#f3a818] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#f3a818]" />
              Admin Security
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>
          <p className="text-[10px] text-emerald-300/80 mb-2">Change your 4-digit passcode</p>
          <button
            onClick={() => setShowChangePinModal(true)}
            className="w-full py-1.5 px-2 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] text-xs font-black rounded-lg transition text-center shadow-xs flex items-center justify-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change Admin PIN</span>
          </button>
        </div>
      )}

      {/* Footer Info */}
      <div className="p-4 border-t border-[#184e32] text-xs text-emerald-300/70 bg-[#0a2416]/50">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white text-[11px]">Jenma Millers ERP</span>
          <span className="text-[10px] text-emerald-400 font-mono">v1.0</span>
        </div>
      </div>

      {/* Change PIN Modal */}
      <ChangePinModal
        isOpen={showChangePinModal}
        onClose={() => setShowChangePinModal(false)}
      />
    </aside>
    </>
  );
}
