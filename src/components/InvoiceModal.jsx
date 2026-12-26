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
  const upiAmount = balance > 0 ? balance : invoice.total_amount;
  const upiUri = `upi://pay?pa=8087084597@ptsbi&pn=Durvesh%20S%20Bhavsar&am=${upiAmount}&cu=INR&tn=${encodeURIComponent(invoice.invoice_no)}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(upiUri)}`;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto border border-slate-200">
        {/* Modal Toolbar */}
        <div className="no-print flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-900 text-white rounded-t-xl sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold">Bill — {invoice.invoice_no}</h2>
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 cursor-pointer"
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

        {/* TechArtMedia Official Bill Template */}
        <div id="printable-invoice" className="bg-white text-slate-900 border-t-4 border-[#131b2e]">
          <div className="p-6 sm:p-8 space-y-5">
            {/* Top Dark Navy Brand Header + Right Invoice Badge */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
              <div className="sm:col-span-8 bg-[#131b2e] text-white rounded-xl p-4 flex items-center gap-4">
                <div className="bg-white rounded-lg p-1.5 shrink-0">
                  <img
                    src="/techartmedia-logo.jpg"
                    alt="TechArtMedia"
                    className="h-12 w-auto object-contain"
                  />
                </div>
                <div>
                  <div className="text-xl font-bold tracking-tight">
                    Tech<span className="text-amber-400">Art</span>Media
                  </div>
                  <div className="text-[10px] tracking-[0.2em] text-slate-300 uppercase mt-0.5">
                    — DESIGN • DIGITAL • DEV —
                  </div>
                  <div className="text-xs italic text-amber-400 font-medium mt-0.5">
                    Your Brand. Our Creativity. Powerful Results.
                  </div>
                </div>
              </div>

              <div className="sm:col-span-4 border border-slate-200 rounded-xl p-4 flex flex-col justify-center items-end text-right bg-white">
                <span className="px-3 py-1 bg-emerald-700 text-white text-[10px] font-bold tracking-widest uppercase rounded">
                  INVOICE / BILL
                </span>
                <div className="text-base font-bold font-mono text-slate-900 mt-2">{invoice.invoice_no}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Issue Date:{' '}
                  {new Date(invoice.created_at).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </div>
              </div>
            </div>

            {/* BILL FROM & BILL TO Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-amber-300 bg-amber-50/20 p-4 space-y-1 text-xs">
                <span className="inline-block px-2.5 py-0.5 bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider rounded-full mb-1">
                  BILL FROM
                </span>
                <div className="text-sm font-bold text-slate-900">{settings?.company_name || 'TechArtMedia'}</div>
                <div className="text-slate-700">{settings?.company_address || 'Nashik, Maharashtra'}</div>
                <div className="text-slate-500">
                  Proprietor: {settings?.company_proprietor || 'Durvesh S. Bhavsar'}
                </div>
                <div className="text-slate-600">
                  {settings?.company_phone || '+91 8087084597'} • {settings?.company_email || 'techartmedia.info@gmail.com'}
                </div>
                {settings?.company_gstin && (
                  <div className="text-slate-600 font-mono">GSTIN: {settings.company_gstin}</div>
                )}
              </div>

              <div className="rounded-xl border border-slate-300 bg-white p-4 space-y-1 text-xs">
                <span className="inline-block px-2.5 py-0.5 bg-[#131b2e] text-white text-[10px] font-bold uppercase tracking-wider rounded-full mb-1">
                  BILL TO
                </span>
                <div className="text-sm font-bold text-slate-900">{invoice.customer_name}</div>
                {invoice.customer_phone && <div className="text-slate-600">Phone: {invoice.customer_phone}</div>}
                {invoice.customer_gstin && (
                  <div className="text-slate-600 font-mono">GSTIN: {invoice.customer_gstin}</div>
                )}
                <div className="text-slate-500 pt-1">Status: <span className="font-semibold text-slate-800">{invoice.status}</span></div>
              </div>
            </div>

            {/* Work / Subject & Currency Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">Work / Subject:</span>{' '}
                <span className="font-semibold text-slate-900">
                  {invoice.notes || 'Electronics Components & Hardware'}
                </span>
              </div>
              <div className="text-slate-500">
                Currency: <span className="font-mono font-semibold text-slate-800">INR ({cur})</span>
              </div>
            </div>

            {/* Dark Navy Header Items Table */}
            <div className="rounded-xl overflow-hidden border border-slate-200">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#131b2e] text-white text-left text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 w-10">#</th>
                    <th className="py-2.5 px-3">ITEM / COMPONENT DETAILS</th>
                    <th className="py-2.5 px-3 text-right">QTY</th>
                    <th className="py-2.5 px-3 text-right">PRICE</th>
                    <th className="py-2.5 px-3 text-right">GST</th>
                    <th className="py-2.5 px-3 text-right">TOTAL ({cur})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {(invoice.items || []).map((it, idx) => (
                    <tr key={it.id || idx}>
                      <td className="py-3 px-3 text-slate-500 font-medium">{idx + 1}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{it.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          SKU: {it.sku} {it.mpn ? `• MPN: ${it.mpn}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono">{it.qty}</td>
                      <td className="py-3 px-3 text-right font-mono">{formatMoney(it.unit_price, cur)}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        {formatMoney(it.tax_amount, cur)} ({it.tax_rate}%)
                      </td>
                      <td className="py-3 px-3 text-right font-bold font-mono text-slate-900">
                        {formatMoney(it.line_total, cur)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Amount in Words + Dark Totals Card */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              <div className="sm:col-span-6 border border-slate-200 rounded-xl p-4 bg-slate-50/50 text-xs">
                <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">AMOUNT IN WORDS:</div>
                <div className="font-bold text-slate-900 mt-1">
                  Rupees {numberToWords(invoice.total_amount)}
                </div>
              </div>

              <div className="sm:col-span-6 bg-[#131b2e] text-white rounded-xl overflow-hidden text-xs">
                <div className="p-4 space-y-2">
                  <div className="flex justify-between text-slate-300">
                    <span>Subtotal:</span>
                    <span className="font-mono">{formatMoney(invoice.subtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>GST:</span>
                    <span className="font-mono">{formatMoney(invoice.tax_amount, cur)}</span>
                  </div>
                  {invoice.discount_amount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount:</span>
                      <span className="font-mono">-{formatMoney(invoice.discount_amount, cur)}</span>
                    </div>
                  )}
                </div>
                <div className="bg-amber-500 text-slate-950 px-4 py-2.5 flex justify-between items-center font-bold text-sm">
                  <span>GRAND TOTAL:</span>
                  <span className="font-mono text-base">{formatMoney(invoice.total_amount, cur)}</span>
                </div>
                <div className="px-4 py-3 space-y-1.5 border-t border-slate-800">
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Money Paid:</span>
                    <span className="font-mono">{formatMoney(invoice.paid_amount, cur)}</span>
                  </div>
                  <div className="flex justify-between text-amber-400 font-semibold">
                    <span>Money Pending:</span>
                    <span className="font-mono">{formatMoney(balance, cur)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Official Bank + UPI Scan-to-Pay + Stamp/Signatory */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center border border-slate-200 rounded-xl p-4 bg-slate-50/40 text-xs">
              <div className="sm:col-span-5 space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                  OFFICIAL BANK & PAYMENT DETAILS
                </div>
                <div className="text-slate-600">
                  A/C: <span className="font-semibold text-slate-900">Durvesh S. Bhavsar</span> | Bank: State Bank of India (SBI)
                </div>
                <div className="text-slate-600 font-mono">
                  A/C No: 43117298982 | IFSC: SBIN0014443
                </div>
                <div className="font-semibold text-amber-600 font-mono">
                  UPI ID: 8087084597@ptsbi
                </div>
              </div>

              <div className="sm:col-span-4 flex items-center gap-3 sm:border-x border-slate-200 sm:px-4">
                <div>
                  <div className="font-bold text-slate-900">UPI Scan-to-Pay</div>
                  <div className="text-[11px] text-slate-500">GPay • PhonePe • Paytm</div>
                  <div className="font-bold text-amber-600 mt-1">
                    Pay {formatMoney(upiAmount, cur)}
                  </div>
                </div>
                <img
                  src={qrSrc}
                  alt="UPI QR"
                  className="w-20 h-20 rounded border border-slate-300 bg-white p-0.5 shrink-0"
                />
              </div>

              <div className="sm:col-span-3 flex items-center justify-end gap-3">
                <div className="w-16 h-16 rounded-full border-2 border-slate-700 flex flex-col items-center justify-center text-center p-1 shrink-0">
                  <div className="text-[7px] font-bold uppercase tracking-wider text-slate-800">TechArtMedia</div>
                  <div className="text-[6px] font-bold text-slate-600">NASHIK</div>
                  <div className="text-[7px] italic font-semibold text-slate-800 border-y border-slate-400 px-1 my-0.5">
                    Durvesh
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-900">Durvesh Bhavsar</div>
                  <div className="text-[11px] text-slate-500">Proprietor | TechArtMedia</div>
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">AUTHORISED SIGNATORY</div>
                </div>
              </div>
            </div>

            {/* Bottom Disclaimer */}
            <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-400">
              <span>This is a computer-generated authorized document. No physical stamp or signature is required.</span>
              <span className="font-medium text-slate-500">TechArtMedia • Authorized Computer Document</span>
            </div>
          </div>
          <div className="h-2 bg-amber-500 w-full" />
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
