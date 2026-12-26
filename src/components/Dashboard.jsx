import React, { useEffect, useState } from 'react';
import {
  Cpu, AlertTriangle, IndianRupee, Receipt, ArrowUpRight, ArrowDownRight, Plus, ShoppingCart
} from 'lucide-react';
import { api, formatMoney } from '../api';

export default function Dashboard({ settings, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getDashboard();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading || !data) {
    return <div className="p-8 text-slate-500 text-sm">Loading dashboard metrics...</div>;
  }

  const { inventory, sales, lowStockItems, recentInvoices, recentMovements, categoryBreakdown = [], paymentBreakdown = [] } = data;
  const maxCatVal = Math.max(1, ...categoryBreakdown.map((c) => c.value));
  const potentialProfit = Math.max(0, inventory.stock_retail_value - inventory.stock_cost_value);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Operations Dashboard</h1>
          <p className="text-sm text-slate-500">Real-time overview of component stock, billing, and receivables</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigate('inventory')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Stock Entry
          </button>
          <button
            onClick={() => onNavigate('billing')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" /> New Bill / Invoice
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Inventory Value (Cost)</span>
            <Cpu className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{formatMoney(inventory.stock_cost_value, cur)}</div>
          <div className="text-xs text-slate-500 mt-1">
            Retail: {formatMoney(inventory.stock_retail_value, cur)} • Est. Margin: <span className="text-emerald-600 font-semibold">+{formatMoney(potentialProfit, cur)}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Total Sales Billed</span>
            <Receipt className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{formatMoney(sales.total_sales, cur)}</div>
          <div className="text-xs text-slate-500 mt-1">{sales.total_invoices} invoices generated</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Payments Collected</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{formatMoney(sales.total_collected, cur)}</div>
          <div className="text-xs text-slate-500 mt-1">
            Receivable: <span className="font-semibold text-rose-600">{formatMoney(sales.total_receivable, cur)}</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('inventory')}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs cursor-pointer hover:border-amber-300 transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Low Stock Alerts</span>
            <AlertTriangle className={`w-4 h-4 ${inventory.low_stock_count > 0 ? 'text-amber-500' : 'text-slate-400'}`} />
          </div>
          <div className={`text-2xl font-bold mt-2 ${inventory.low_stock_count > 0 ? 'text-amber-600' : 'text-slate-900'}`}>
            {inventory.low_stock_count}
          </div>
          <div className="text-xs text-slate-500 mt-1">Components at or below reorder level</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Low Stock Components
            </h2>
            <button onClick={() => onNavigate('inventory')} className="text-xs font-medium text-blue-600 hover:underline cursor-pointer">
              Manage Stock →
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">All components are adequately stocked.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.map((c) => (
                <div key={c.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      {c.sku} {c.mpn ? `• ${c.mpn}` : ''} {c.bin_location ? `• ${c.bin_location}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                      {c.stock_qty} / {c.min_stock} {c.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Invoices */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent Invoices</h2>
            <button onClick={() => onNavigate('invoices')} className="text-xs font-medium text-blue-600 hover:underline cursor-pointer">
              View All →
            </button>
          </div>
          {recentInvoices.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">No invoices created yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentInvoices.map((inv) => (
                <div key={inv.id} className="px-5 py-3 flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium text-slate-900">{inv.invoice_no} — {inv.customer_name}</div>
                    <div className="text-xs text-slate-500">{new Date(inv.created_at ).toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-slate-900">{formatMoney(inv.total_amount, cur)}</div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : inv.status === 'PARTIAL'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Analytics Row: Category Stock Value & Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">Inventory Value by Category</h2>
            <button onClick={() => onNavigate('bins')} className="text-xs font-medium text-blue-600 hover:underline cursor-pointer">
              Open Rack Map →
            </button>
          </div>
          <div className="space-y-2.5">
            {categoryBreakdown.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{cat.category}</span>
                  <span className="font-semibold text-slate-900">{formatMoney(cat.value, cur)}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${Math.max(4, Math.round((cat.value / maxCatVal) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">Payment Methods Collected</h2>
            <button onClick={() => onNavigate('bom')} className="text-xs font-medium text-blue-600 hover:underline cursor-pointer">
              BOM Estimator →
            </button>
          </div>
          {paymentBreakdown.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">Payments will appear here once invoices are collected.</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 pt-1">
              {paymentBreakdown.map((p) => (
                <div key={p.method} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium">{p.method}</div>
                  <div className="text-lg font-bold text-emerald-600 mt-0.5">{formatMoney(p.amount, cur)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Stock Activity</h2>
          <button onClick={() => onNavigate('ledger')} className="text-xs font-medium text-blue-600 hover:underline cursor-pointer">
            Full Ledger →
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recentMovements.map((m) => (
            <div key={m.id} className="px-5 py-3 flex items-center justify-between text-sm">
              <div className="flex items-center gap-3">
                {m.qty_change >= 0 ? (
                  <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                    <ArrowDownRight className="w-4 h-4" />
                  </span>
                ) : (
                  <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                )}
                <div>
                  <div className="font-medium text-slate-900">{m.component_name} <span className="text-xs text-slate-400">({m.sku})</span></div>
                  <div className="text-xs text-slate-500">{m.type} • {m.reference || 'Manual'} {m.notes ? `• ${m.notes}` : ''}</div>
                </div>
              </div>
              <div className="text-right">
                <div className={`font-semibold ${m.qty_change >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {m.qty_change >= 0 ? `+${m.qty_change}` : m.qty_change}
                </div>
                <div className="text-xs text-slate-500">Bal: {m.balance_after}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
