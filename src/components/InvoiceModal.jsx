import React, { useState } from 'react';
import { X, Printer, CreditCard, CheckCircle2 } from 'lucide-react';
import { api, formatMoney } from '../api';

export default function InvoiceModal({ invoice, settings, onClose, onUpdated }) {
  const [payAmount, setPayAmount] = useState(
    invoice ? Math.max(0, +(invoice.total_amount - invoice.paid_amount).toFixed(2)) : 0
  );
  const [method, setMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!invoice) return null;
  const cur = settings?.currency_symbol || '₹';
  const balance = Math.max(0, +(invoice.total_amount - invoice.paid_amount).toFixed(2));

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await api.addPayment(invoice.id, {
        amount: Number(payAmount),
        method,
        reference,
        notes
      });
      onUpdated?.(updated);
      setPayAmount(Math.max(0, +(updated.total_amount - updated.paid_amount).toFixed(2)));
      setReference('');
      setNotes('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-slate-200">
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-xl sticky top-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Invoice {invoice.invoice_no}</h2>
            <span
              className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                invoice.status === 'PAID'
                  ? 'bg-emerald-100 text-emerald-700'
                  : invoice.status === 'PARTIAL'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              {invoice.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div id="printable-invoice" className="p-6 space-y-6">
          <div className="flex justify-between items-start border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <img src="/techartmedia-logo.jpg" alt="TechArtMedia" className="h-12 w-auto object-contain rounded border border-slate-200 bg-white p-1" />
              <div>
                <h1 className="text-xl font-bold text-slate-900">{settings?.company_name || 'TechArtMedia CircuitDesk'}</h1>
                <p className="text-xs text-slate-600 mt-1">{settings?.company_address}</p>
                <p className="text-xs text-slate-600">Phone: {settings?.company_phone}</p>
                {settings?.company_gstin && (
                  <p className="text-xs font-medium text-slate-700 mt-0.5">GSTIN: {settings.company_gstin}</p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Tax Invoice</div>
              <div className="text-lg font-bold text-slate-900">{invoice.invoice_no}</div>
              <div className="text-xs text-slate-500 mt-1">
                Date: {new Date(invoice.created_at ).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex justify-between items-center">
            <div>
              <div className="text-xs uppercase text-slate-500 font-semibold">Billed To</div>
              <div className="font-semibold text-slate-900">{invoice.customer_name}</div>
              {invoice.customer_phone && <div className="text-xs text-slate-600">Phone: {invoice.customer_phone}</div>}
              {invoice.customer_gstin && <div className="text-xs text-slate-600">GSTIN: {invoice.customer_gstin}</div>}
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500">Balance Due</div>
              <div className={`text-lg font-bold ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {formatMoney(balance, cur)}
              </div>
            </div>
          </div>

          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-300 text-left text-xs uppercase text-slate-500">
                <th className="py-2">#</th>
                <th className="py-2">Component / MPN</th>
                <th className="py-2 text-right">Qty</th>
                <th className="py-2 text-right">Rate</th>
                <th className="py-2 text-right">Tax</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(invoice.items || []).map((it, idx) => (
                <tr key={it.id || idx}>
                  <td className="py-2.5 text-slate-500">{idx + 1}</td>
                  <td className="py-2.5">
                    <div className="font-medium text-slate-900">{it.name}</div>
                    <div className="text-xs text-slate-500">
                      SKU: {it.sku} {it.mpn ? `• MPN: ${it.mpn}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-medium">{it.qty}</td>
                  <td className="py-2.5 text-right">{formatMoney(it.unit_price, cur)}</td>
                  <td className="py-2.5 text-right text-slate-600">
                    {formatMoney(it.tax_amount, cur)} ({it.tax_rate}%)
                  </td>
                  <td className="py-2.5 text-right font-semibold">{formatMoney(it.line_total, cur)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-sm border-t border-slate-200 pt-3">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatMoney(invoice.subtotal, cur)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax (GST)</span>
                <span>{formatMoney(invoice.tax_amount, cur)}</span>
              </div>
              {invoice.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatMoney(invoice.discount_amount, cur)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-slate-900 border-t border-slate-300 pt-2">
                <span>Grand Total</span>
                <span>{formatMoney(invoice.total_amount, cur)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Paid</span>
                <span>{formatMoney(invoice.paid_amount, cur)}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-600">
                <span>Balance Due</span>
                <span>{formatMoney(balance, cur)}</span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded border border-slate-200">
              <span className="font-semibold">Notes:</span> {invoice.notes}
            </div>
          )}
        </div>

        {/* Payment History & Record Payment */}
        <div className="no-print px-6 pb-6 space-y-4">
          {(invoice.payments || []).length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Payment History
              </h3>
              <div className="space-y-1.5">
                {invoice.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs bg-emerald-50/70 border border-emerald-200 px-3 py-2 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="font-semibold text-slate-800">{formatMoney(p.amount, cur)}</span>
                      <span className="text-slate-600">via {p.method}</span>
                      {p.reference && <span className="text-slate-500">({p.reference})</span>}
                    </div>
                    <span className="text-slate-500">{new Date(p.paid_at ).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {balance > 0 && (
            <form onSubmit={handleRecordPayment} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CreditCard className="w-4 h-4 text-blue-600" />
                Record Payment
              </div>
              {error && <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2 rounded">{error}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Amount ({cur})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={balance}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option>UPI</option>
                    <option>Cash</option>
                    <option>Card</option>
                    <option>Bank Transfer</option>
                    <option>Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Txn / Ref #</label>
                  <input
                    type="text"
                    placeholder="Optional ref"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
