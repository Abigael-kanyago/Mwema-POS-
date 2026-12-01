import React, { useState } from 'react';
import { Download, FileSpreadsheet, X, CheckCircle2, FileText } from 'lucide-react';
import { formatCurrency } from '../api';
import { downloadElementAsPdf, exportInvoiceToExcel } from '../exportUtils';

export default function ReceiptModal({ sale, settings, onClose }) {
  if (!sale) return null;

  const [generatingPdf, setGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await downloadElementAsPdf('mwema-receipt-content', `JENMA-Invoice-${sale.invoice_number}.pdf`);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadExcel = () => {
    exportInvoiceToExcel(sale, settings);
  };

  const currency = settings?.currency_symbol || 'KES';
  const businessName = settings?.business_name || 'Jenma Millers Ltd';
  const phone = settings?.phone || '+254 700 000 000';
  const address = settings?.address || 'Industrial Area, Mill Road';
  const receiptFooter = settings?.receipt_footer || 'Thank you for choosing Jenma Millers Ltd! Quality guaranteed.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Actions */}
        <div className="no-print p-4 bg-[#0d2e1c] text-white flex items-center justify-between border-b border-[#165b37]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#f3a818]" />
            <span className="font-bold text-sm">Sale Invoice</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={generatingPdf}
              title="Download Receipt as PDF Document"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f3a818] hover:bg-[#d9910d] text-[#0d2e1c] text-xs font-black rounded-lg transition disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{generatingPdf ? 'Saving...' : 'PDF'}</span>
            </button>
            <button
              onClick={handleDownloadExcel}
              title="Download Receipt as Excel Spreadsheet"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800/80 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition border border-emerald-600/40"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#f3a818]" />
              <span>Excel</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-emerald-200 hover:text-white transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Content */}
        <div id="mwema-receipt-content" className="p-6 overflow-y-auto printable-receipt bg-white text-slate-900 text-sm">
          {/* Header with Jenma Logo */}
          <div className="text-center pb-4 border-b border-dashed border-slate-300">
            <div className="w-24 aspect-[5/4] mx-auto mb-2 rounded-xl bg-[#0b1114] overflow-hidden flex items-center justify-center shadow-xs">
              <img
                src="/logo.jpeg"
                alt="Jenma Millers Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="text-xl font-black tracking-tight uppercase text-[#0d2e1c]">{businessName}</h2>
            <p className="text-xs text-[#165b37] font-bold">Grade 1 Sifted Maize Flour & Animal Feeds</p>
            <p className="text-[11px] text-[#e26d20] italic font-semibold">"Quality Guaranteed"</p>
            <p className="text-xs text-slate-600 mt-1">{address}</p>
            <p className="text-xs text-slate-600 font-medium">Tel: {phone}</p>
          </div>

          {/* Sale Meta */}
          <div className="py-3 border-b border-dashed border-slate-300 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice #:</span>
              <span className="font-mono font-bold text-slate-900">{sale.invoice_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date:</span>
              <span>{sale.sale_date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer:</span>
              <span className="font-semibold text-slate-900">{sale.customer_name || 'Walk-in'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cashier:</span>
              <span>{sale.served_by || 'Staff'}</span>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-3 border-b border-dashed border-slate-300">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 border-b border-slate-200">
                  <th className="text-left pb-1 font-semibold">Item</th>
                  <th className="text-center pb-1 font-semibold">Qty</th>
                  <th className="text-right pb-1 font-semibold">Price</th>
                  <th className="text-right pb-1 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sale.items?.map((item, idx) => (
                  <tr key={idx} className="py-1">
                    <td className="py-1 pr-1 font-medium text-slate-800">{item.product_name}</td>
                    <td className="py-1 text-center text-slate-600">{item.quantity}</td>
                    <td className="py-1 text-right text-slate-600">{formatCurrency(item.unit_price, currency)}</td>
                    <td className="py-1 text-right font-semibold text-slate-900">{formatCurrency(item.total_price || (item.quantity * item.unit_price), currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Calculations */}
          <div className="py-3 border-b border-dashed border-slate-300 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>{formatCurrency(sale.subtotal, currency)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-[#165b37] font-semibold">
                <span>Discount:</span>
                <span>-{formatCurrency(sale.discount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-[#0d2e1c] pt-1 border-t border-slate-200">
              <span>Total Payable:</span>
              <span>{formatCurrency(sale.total_amount, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Paid ({sale.payment_method}):</span>
              <span className="font-semibold">{formatCurrency(sale.amount_paid, currency)}</span>
            </div>
            {sale.payment_reference && (
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Ref Code:</span>
                <span className="font-mono">{sale.payment_reference}</span>
              </div>
            )}
            {sale.balance_due > 0 ? (
              <div className="flex justify-between text-amber-900 font-bold bg-amber-50 p-1.5 rounded">
                <span>Balance Due:</span>
                <span>{formatCurrency(sale.balance_due, currency)}</span>
              </div>
            ) : (
              <div className="text-center font-black text-[#165b37] py-0.5">
                PAID IN FULL
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="pt-4 text-center text-xs text-slate-500">
            <p className="font-semibold text-slate-700">{receiptFooter}</p>
            <p className="mt-2 text-[10px] text-slate-400">Powered by Jenma Mill POS System</p>
          </div>
        </div>
      </div>
    </div>
  );
}
