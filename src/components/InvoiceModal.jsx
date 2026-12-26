import React, { useState } from 'react';
import { X, Printer, CreditCard, CheckCircle2 } from 'lucide-react';
import { api, formatMoney } from '../api';

function numberToWords(num) {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return 'Zero Only';
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x) => (x < 20 ? a[x] : `${b[Math.floor(x / 10)]}${x % 10 ? ' ' + a[x % 10] : ''}`);
  const three = (x) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return `${h ? a[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? two(r) : ''}`;
  };
  let rem = n;
  const crore = Math.floor(rem / 10000000); rem %= 10000000;
  const lakh = Math.floor(rem / 100000); rem %= 100000;
  const thousand = Math.floor(rem / 1000); rem %= 1000;
  const parts = [];
  if (crore) parts.push(`${two(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (rem) parts.push(three(rem));
  return `${parts.join(' ')} Only`;
}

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
  const halfTax = +(Number(invoice.tax_amount || 0) / 2).toFixed(2);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto border border-slate-200">
        {/* Modal Toolbar */}
        <div className="no-print flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-900 text-white rounded-t-xl sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold">Tax Invoice — {invoice.invoice_no}</h2>
            <span
              className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                invoice.status === 'PAID'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : invoice.status === 'PARTIAL'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              {invoice.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-500 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Professional Tax Invoice */}
        <div id="printable-invoice" className="p-8 space-y-6 text-slate-900 bg-white">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
            <div className="flex items-start gap-4">
              <img
                src="/techartmedia-logo.jpg"
                alt="TechArtMedia"
                className="h-14 w-auto object-contain rounded border border-slate-200 bg-white p-1"
              />
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {settings?.company_name || 'TechArtMedia CircuitDesk'}
                </h1>
                <p className="text-xs text-slate-600 mt-1">{settings?.company_address}</p>
                <p className="text-xs text-slate-600">Phone: {settings?.company_phone}</p>
                {settings?.company_gstin && (
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">
                    GSTIN: <span className="font-mono">{settings.company_gstin}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="text-right">
              <div className="inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold tracking-widest uppercase rounded">
                Tax Invoice
              </div>
              <div className="text-lg font-bold font-mono text-slate-900 mt-2">{invoice.invoice_no}</div>
              <div className="text-xs text-slate-600 mt-0.5">
                Date: {new Date(invoice.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
              <div className="text-[11px] text-slate-500">
                Time: {new Date(invoice.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>

          {/* Buyer & Payment Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-bold mb-1">Billed To (Buyer)</div>
              <div className="font-bold text-sm text-slate-900">{invoice.customer_name}</div>
              {invoice.customer_phone && <div className="text-xs text-slate-600 mt-0.5">Phone: {invoice.customer_phone}</div>}
              {invoice.customer_gstin && (
                <div className="text-xs text-slate-700 font-mono mt-0.5">GSTIN: {invoice.customer_gstin}</div>
              )}
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-col justify-between text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Payment Status</span>
                <span className="font-bold text-slate-900">{invoice.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Amount Paid</span>
                <span className="font-semibold text-emerald-700">{formatMoney(invoice.paid_amount, cur)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1">
                <span className="text-slate-700 font-semibold">Balance Due</span>
                <span className={`font-bold text-sm ${balance > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {formatMoney(balance, cur)}
                </span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-left uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Component Description & MPN</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Rate</th>
                  <th className="py-2.5 px-3 text-right">GST</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(invoice.items || []).map((it, idx) => (
                  <tr key={it.id || idx} className={idx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                    <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{it.name}</div>
                      {it.mpn && <div className="text-[11px] font-mono text-slate-500">MPN: {it.mpn}</div>}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{it.sku}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">{it.qty}</td>
                    <td className="py-2.5 px-3 text-right">{formatMoney(it.unit_price, cur)}</td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      {formatMoney(it.tax_amount, cur)} <span className="text-[10px]">({it.tax_rate}%)</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatMoney(it.line_total, cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Amount in Words */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-7 space-y-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div className="text-[11px] uppercase font-bold text-slate-500">Amount in Words</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  Rupees {numberToWords(invoice.total_amount)}
                </div>
              </div>
              {invoice.notes && (
                <div className="text-xs text-slate-600 border border-slate-200 rounded-lg p-3">
                  <span className="font-semibold text-slate-800">Notes:</span> {invoice.notes}
                </div>
              )}
              <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                <div className="font-semibold text-slate-700">Terms & Conditions:</div>
                <div>1. Goods once sold will not be taken back unless defective on arrival.</div>
                <div>2. Subject to local jurisdiction. E. & O.E.</div>
              </div>
            </div>

            <div className="sm:col-span-5 space-y-2 text-xs border border-slate-200 rounded-lg p-4 bg-slate-50/50">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal</span>
                <span>{formatMoney(invoice.subtotal, cur)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST</span>
                <span>{formatMoney(halfTax, cur)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST</span>
                <span>{formatMoney(halfTax, cur)}</span>
              </div>
              {invoice.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span>-{formatMoney(invoice.discount_amount, cur)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-slate-900 border-t-2 border-slate-900 pt-2 mt-1">
                <span>Grand Total</span>
                <span>{formatMoney(invoice.total_amount, cur)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold pt-1">
                <span>Paid</span>
                <span>{formatMoney(invoice.paid_amount, cur)}</span>
              </div>
              <div className="flex justify-between font-bold text-rose-600">
                <span>Balance Due</span>
                <span>{formatMoney(balance, cur)}</span>
              </div>
            </div>
          </div>

          {/* Signature Footer */}
          <div className="flex justify-between items-end pt-6 border-t border-slate-200 text-xs">
            <div className="text-slate-500">Thank you for your business!</div>
            <div className="text-right">
              <div className="font-semibold text-slate-800">For {settings?.company_name || 'TechArtMedia CircuitDesk'}</div>
              <div className="mt-8 border-t border-slate-400 pt-1 text-[11px] text-slate-500">Authorised Signatory</div>
            </div>
          </div>
        </div>

        {/* Payment History & Record Payment */}
        <div className="no-print px-8 pb-6 space-y-4">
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
                    <span className="text-slate-500">{new Date(p.paid_at).toLocaleString()}</span>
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
