import React, { useEffect, useState } from 'react';
import { Search, Eye, Download } from 'lucide-react';
import { api, exportCsv, formatMoney } from '../api';
import InvoiceModal from './InvoiceModal';

export default function InvoicesManager({ settings }) {
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [activeInvoice, setActiveInvoice] = useState(null);

  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const rows = await api.getInvoices({ q: search, status });
    setInvoices(rows);
  };

  useEffect(() => {
    load();
  }, [search, status]);

  const openInvoice = async (id) => {
    const full = await api.getInvoice(id);
    setActiveInvoice(full);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoices & Billing Records</h1>
          <p className="text-sm text-slate-500">View, print, and collect payments on customer invoices</p>
        </div>
        <button
          onClick={() => exportCsv('invoices-record.csv', invoices)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search invoice #, customer name, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex gap-1.5">
          {['ALL', 'PAID', 'PARTIAL', 'UNPAID'].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                status === s
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const bal = Math.max(0, inv.total_amount - inv.paid_amount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{inv.invoice_no}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{inv.customer_name}</div>
                        {inv.customer_phone && <div className="text-xs text-slate-500">{inv.customer_phone}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(inv.created_at ).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{formatMoney(inv.total_amount, cur)}</td>
                      <td className="px-4 py-3 text-right text-emerald-700">{formatMoney(inv.paid_amount, cur)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-rose-600">{formatMoney(bal, cur)}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                            inv.status === 'PAID'
                              ? 'bg-emerald-100 text-emerald-700'
                              : inv.status === 'PARTIAL'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openInvoice(inv.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View / Pay
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeInvoice && (
        <InvoiceModal
          invoice={activeInvoice}
          settings={settings}
          onClose={() => setActiveInvoice(null)}
          onUpdated={(updated) => {
            setActiveInvoice(updated);
            load();
          }}
        />
      )}
    </div>
  );
}
