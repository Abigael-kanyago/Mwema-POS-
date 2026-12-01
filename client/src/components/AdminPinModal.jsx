import React, { useState } from 'react';
import { ShieldCheck, Lock, X, AlertCircle } from 'lucide-react';
import { fetchJson } from '../api';

export default function AdminPinModal({ isOpen, onClose, onSuccess, title = 'Admin Authorization Required' }) {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim()) {
      setErrorMsg('Please enter your 4-digit Admin PIN.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetchJson('/admin/verify', {
        method: 'POST',
        body: JSON.stringify({ pin: pin.trim() })
      });

      if (res.authorized) {
        setPin('');
        onSuccess();
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Incorrect Admin PIN. (Default: 1234)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-emerald-900/10">
        <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#f3a818]" />
            <h3 className="font-bold text-sm tracking-wide">{title}</h3>
          </div>
          <button
            onClick={() => {
              setPin('');
              setErrorMsg('');
              onClose();
            }}
            className="p-1 text-emerald-200 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 bg-emerald-50 text-[#165b37] rounded-full flex items-center justify-center mx-auto mb-2 border border-emerald-200">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm">Enter Admin Passcode</h4>
            <p className="text-slate-500 text-[11px]">
              Only authorized management can record inventory, milling, staff payroll, and operational expenses.
            </p>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1 text-center">4-Digit Security PIN</label>
            <input
              type="password"
              maxLength={6}
              autoFocus
              required
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-full text-center tracking-[0.5em] text-2xl font-black py-2.5 border-2 border-slate-200 rounded-xl focus:outline-none focus:border-[#165b37] text-slate-900 bg-slate-50/50"
            />
            <p className="text-[10px] text-center text-slate-400 mt-1">Default PIN: 1234</p>
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPin('');
                setErrorMsg('');
                onClose();
              }}
              className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-[#165b37] hover:bg-[#124c2e] disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition"
            >
              {loading ? 'Verifying...' : 'Unlock Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
