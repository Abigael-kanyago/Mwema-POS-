import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  Wheat,
  Factory,
  Package,
  Wallet,
  Receipt,
  Users,
  AlertCircle,
  DollarSign
} from 'lucide-react';
import { fetchJson } from '../api';
import AdminPinModal from './AdminPinModal';

export default function Settings({ settings, onSaveSettings, isAdmin, setIsAdmin, setActiveTab }) {
  const [formData, setFormData] = useState({
    business_name: 'Jenma Millers Ltd',
    business_tagline: 'Quality Sifted Maize Flour & Animal Feeds',
    currency_symbol: 'KES',
    phone: '+254 700 000 000',
    address: 'Industrial Area, Mill Road',
    receipt_footer: 'Thank you for choosing Jenma Millers Ltd! Quality guaranteed.'
  });

  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);

  // Change PIN state
  const [pinForm, setPinForm] = useState({
    currentPin: '',
    newPin: '',
    confirmPin: ''
  });
  const [pinMsg, setPinMsg] = useState({ type: '', text: '' });
  const [pinSubmitting, setPinSubmitting] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData((prev) => ({
        ...prev,
        ...settings
      }));
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) {
      setShowPinModal(true);
      return;
    }
    setSubmitting(true);
    try {
      await fetchJson('/settings', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      if (onSaveSettings) onSaveSettings();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    if (pinForm.newPin !== pinForm.confirmPin) {
      setPinMsg({ type: 'error', text: 'New PIN and Confirm PIN do not match.' });
      return;
    }

    setPinSubmitting(true);
    setPinMsg({ type: '', text: '' });

    try {
      const res = await fetchJson('/admin/change-pin', {
        method: 'POST',
        body: JSON.stringify({
          currentPin: pinForm.currentPin,
          newPin: pinForm.newPin
        })
      });
      setPinMsg({ type: 'success', text: res.message || 'Admin PIN changed successfully!' });
      setPinForm({ currentPin: '', newPin: '', confirmPin: '' });
    } catch (err) {
      setPinMsg({ type: 'error', text: err.message || 'Failed to change PIN.' });
    } finally {
      setPinSubmitting(false);
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* 1. ADMIN AUTHORIZATION & SECURITY HUB */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Admin Status & Data Recording Console */}
        <div className="lg:col-span-2 bg-gradient-to-r from-[#0d2e1c] to-[#165b37] text-white rounded-3xl p-6 border border-[#247047] shadow-md flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#f3a818] text-[#0d2e1c] flex items-center justify-center font-bold shadow-sm shrink-0">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-[#f3a818] border border-white/20">
                    Admin Mode Active
                  </span>
                  <h2 className="text-xl font-black mt-0.5">Admin Management Console</h2>
                </div>
              </div>

              <button
                onClick={() => setIsAdmin(false)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 transition shadow-xs"
              >
                <Lock className="w-3.5 h-3.5 text-[#f3a818]" />
                <span>Lock Admin Mode</span>
              </button>
            </div>

            <p className="text-xs text-emerald-100/90 mb-5">
              Full privileges active: record maize purchases, milling runs, staff wages, operational costs, and dispatches.
            </p>
          </div>

          {/* Quick Action Grid */}
          <div className="pt-4 border-t border-white/15">
            <span className="text-[10px] uppercase font-bold text-[#f3a818] tracking-wider block mb-2.5">
              Quick Recording Modules
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <button
                onClick={() => setActiveTab('maize')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <Wheat className="w-4 h-4 text-[#f3a818] mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Maize</span>
                <span className="text-[9px] text-emerald-200/80">Stock-in</span>
              </button>

              <button
                onClick={() => setActiveTab('production')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <Factory className="w-4 h-4 text-emerald-300 mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Milling</span>
                <span className="text-[9px] text-emerald-200/80">Yield run</span>
              </button>

              <button
                onClick={() => setActiveTab('products')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <Package className="w-4 h-4 text-blue-300 mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Stock</span>
                <span className="text-[9px] text-emerald-200/80">Catalog</span>
              </button>

              <button
                onClick={() => setActiveTab('wages')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <Wallet className="w-4 h-4 text-amber-300 mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Wages</span>
                <span className="text-[9px] text-emerald-200/80">Payroll</span>
              </button>

              <button
                onClick={() => setActiveTab('expenses')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <Receipt className="w-4 h-4 text-rose-300 mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Expenses</span>
                <span className="text-[9px] text-emerald-200/80">Bills</span>
              </button>

              <button
                onClick={() => setActiveTab('sales')}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-left border border-white/10 transition group"
              >
                <DollarSign className="w-4 h-4 text-emerald-300 mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-xs block text-white">Sales</span>
                <span className="text-[9px] text-emerald-200/80">Invoice</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right 1 Col: VISIBLE CHANGE ADMIN PIN SIDE-CARD (Visible when Admin logs in) */}
        <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200 shadow-md p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-100">
              <div className="p-2 bg-amber-50 rounded-xl text-[#d97706] border border-amber-200">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Change Admin PIN</h3>
                <p className="text-[11px] text-slate-500">Security passcode settings</p>
              </div>
            </div>

            <form onSubmit={handleChangePin} className="space-y-3 text-xs pt-1">
              {pinMsg.text && (
                <div
                  className={`p-2 rounded-xl flex items-center gap-1.5 text-xs font-semibold ${
                    pinMsg.type === 'success'
                      ? 'bg-emerald-50 text-[#165b37] border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {pinMsg.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="text-[11px]">{pinMsg.text}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Current PIN *</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  placeholder="Default: 1234"
                  value={pinForm.currentPin}
                  onChange={(e) => setPinForm({ ...pinForm, currentPin: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl font-mono font-bold text-xs focus:ring-1 focus:ring-[#165b37]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">New 4-Digit PIN *</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  placeholder="New PIN"
                  value={pinForm.newPin}
                  onChange={(e) => setPinForm({ ...pinForm, newPin: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl font-mono font-bold text-xs focus:ring-1 focus:ring-[#165b37]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Confirm New PIN *</label>
                <input
                  type="password"
                  required
                  maxLength={6}
                  placeholder="Confirm New PIN"
                  value={pinForm.confirmPin}
                  onChange={(e) => setPinForm({ ...pinForm, confirmPin: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl font-mono font-bold text-xs focus:ring-1 focus:ring-[#165b37]"
                />
              </div>

              <button
                type="submit"
                disabled={pinSubmitting}
                className="w-full py-2.5 bg-[#165b37] hover:bg-[#124c2e] text-white font-black text-xs rounded-xl shadow-xs transition disabled:opacity-50 mt-1"
              >
                {pinSubmitting ? 'Updating...' : 'Update Admin PIN'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 2. BUSINESS & RECEIPT PROFILE CONFIGURATION */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-11 rounded-xl bg-[#0b1114] border border-amber-300 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
              <img
                src="/logo.jpeg"
                alt="Jenma Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Business & Receipt Profile</h3>
              <p className="text-xs text-slate-500">Configure business identity, contact details, and receipt footer notes</p>
            </div>
          </div>
          {saved && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-lg">
              <CheckCircle2 className="w-4 h-4" /> Changes saved
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Business Name</label>
              <input
                type="text"
                required
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-1 focus:ring-[#165b37]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Business Tagline</label>
              <input
                type="text"
                value={formData.business_tagline}
                onChange={(e) => setFormData({ ...formData, business_tagline: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#165b37]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Currency Symbol</label>
              <input
                type="text"
                required
                value={formData.currency_symbol}
                onChange={(e) => setFormData({ ...formData, currency_symbol: e.target.value })}
                placeholder="KES, KSh, $, UGX, TZS"
                className="w-full p-2.5 border border-slate-200 rounded-xl font-bold focus:ring-1 focus:ring-[#165b37]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number / Helpline</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#165b37]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Physical Mill / Factory Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#165b37]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">POS Receipt Footer Message</label>
            <textarea
              rows="2"
              value={formData.receipt_footer}
              onChange={(e) => setFormData({ ...formData, receipt_footer: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#165b37]"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#165b37] hover:bg-[#124c2e] text-white font-bold rounded-xl shadow-xs transition"
            >
              <Save className="w-4 h-4 text-[#f3a818]" />
              <span>{submitting ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Admin PIN Unlock Modal */}
      <AdminPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => setIsAdmin(true)}
        title="Admin Mode Authorization"
      />
    </div>
  );
}
