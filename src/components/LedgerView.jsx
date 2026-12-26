import React, { useEffect, useState } from 'react';
import { Download, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { api, exportCsv, formatMoney } from '../api';

export default function LedgerView({ settings }) {
  const [tab, setTab] = useState('payments'); // payments | stock
  const [payments, setPayments] = useState([]);
  const [movements, setMovements] = useState([]);
  const [moveType, setMoveType] = useState('ALL');
  const cur = settings?.currency_symbol || '₹';

  useEffect(() => {
    api.getPayments().then(setPayments);
  }, []);

  useEffect(() => {
    api.getStockMovements({ type: moveType }).then(setMovements);
  }, [moveType]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments & Stock Ledger</h1>
          <p className="text-sm text-slate-500">Complete audit trail of payments received and inventory movements</p>
        </div>
        <button
          onClick={() =>
            tab === 'payments'
              ? exportCsv('payments-ledger.csv', payments)
              : exportCsv('stock-movements-ledger.csv', movements)
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('payments')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer ${
            tab === 'payments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Payments Received ({payments.length})
        </button>
        <button
          onClick={() => setTab('stock')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer ${
            tab === 'stock' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Stock Movement Ledger ({movements.length})
        </button>
      </div>

      {tab === 'payments' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs text-slate-500">{new Date(p.paid_at ).toLocaleString()}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.invoice_no}</td>
                      <td className="px-4 py-3">{p.customer_name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded">
                          {p.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{p.reference || p.notes || '—'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600">{formatMoney(p.amount, cur)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {['ALL', 'IN', 'OUT', 'ADJUST'].map((t) => (
              <button
                key={t}
                onClick={() => setMoveType(t)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  moveType === t
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Component</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Reference / Supplier</th>
                    <th className="px-4 py-3 text-right">Qty Change</th>
                    <th className="px-4 py-3 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs text-slate-500">{new Date(m.created_at ).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{m.component_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{m.sku}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full ${
                            m.type === 'IN'
                              ? 'bg-emerald-100 text-emerald-700'
                              : m.type === 'OUT'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {m.qty_change >= 0 ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {m.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{m.reference || '—'} {m.supplier ? `• ${m.supplier}` : ''}</div>
                        {m.notes && <div className="text-slate-400">{m.notes}</div>}
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${m.qty_change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {m.qty_change >= 0 ? `+${m.qty_change}` : m.qty_change} {m.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">
                        {m.balance_after} {m.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
