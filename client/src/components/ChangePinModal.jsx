import React, { useState } from 'react';
import { KeyRound, X, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { fetchJson } from '../api';

export default function ChangePinModal({ isOpen, onClose, onSuccess }) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentPin) {
      setMsg({ type: 'error', text: 'Please enter your current Admin PIN.' });
      return;
    }

    if (!newPin || newPin.length < 4) {
      setMsg({ type: 'error', text: 'New PIN must be at least 4 digits.' });
      return;
    }

    if (newPin !== confirmPin) {
      setMsg({ type: 'error', text: 'New PIN and Confirm PIN do not match.' });
      return;
    }

    setSubmitting(true);
    setMsg({ type: '', text: '' });

    try {
      const res = await fetchJson('/admin/change-pin', {
        method: 'POST',
        body: JSON.stringify({
          currentPin: currentPin.trim(),
          newPin: newPin.trim()
        })
      });

      setMsg({ type: 'success', text: res.message || 'Admin PIN changed successfully!' });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');

      if (onSuccess) onSuccess();

      setTimeout(() => {
        onClose();
        setMsg({ type: '', text: '' });
      }, 1500);
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to change PIN. Verify your current PIN.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setMsg({ type: '', text: '' });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden border border-emerald-900/10">
        {/* Header */}
        <div className="p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#f3a818]" />
            <h3 className="font-bold text-sm tracking-wide">Change Admin PIN</h3>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-emerald-200 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="text-center space-y-1 pb-1">
            <div className="w-11 h-11 bg-emerald-50 text-[#165b37] rounded-full flex items-center justify-center mx-auto mb-1 border border-emerald-200">
              <Lock className="w-5 h-5 text-[#165b37]" />
            </div>
            <h4 className="font-bold text-slate-900 text-sm">Update Admin Passcode</h4>
            <p className="text-slate-500 text-[11px]">
              Set a new 4-digit security PIN for authorized management recording actions.
            </p>
          </div>

          {msg.text && (
            <div
              className={`p-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                msg.type === 'success'
                  ? 'bg-emerald-50 text-[#165b37] border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {msg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{msg.text}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Current Admin PIN *</label>
            <input
              type="password"
              required
              maxLength={6}
              placeholder="Default is 1234"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#165b37] font-mono font-bold text-slate-900 bg-slate-50/50"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">New 4-Digit PIN *</label>
            <input
              type="password"
              required
              maxLength={6}
              placeholder="Enter new PIN"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#165b37] font-mono font-bold text-slate-900 bg-slate-50/50"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Confirm New PIN *</label>
            <input
              type="password"
              required
              maxLength={6}
              placeholder="Confirm new PIN"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#165b37] font-mono font-bold text-slate-900 bg-slate-50/50"
            />
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 py-2.5 border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-[#165b37] hover:bg-[#124c2e] text-white font-black rounded-xl transition shadow-xs disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Update PIN'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
