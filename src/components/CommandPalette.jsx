import React, { useEffect, useMemo, useState } from 'react';
import { Search, Cpu, ShoppingCart, Layers, Grid3X3, Receipt, Users, BookOpen, Settings, X, ArrowRight } from 'lucide-react';
import { api, formatMoney } from '../api';

const QUICK_PAGES = [
  { id: 'billing', label: 'New Bill / Counter POS', hint: 'Create customer invoice', icon: ShoppingCart },
  { id: 'orders', label: 'Orders & Purchase Orders', hint: 'Place supplier POs & track customer orders', icon: Receipt },
  { id: 'bom', label: 'BOM & Kit Estimator', hint: 'Check project stock & build kits', icon: Layers },
  { id: 'bins', label: 'Rack & Bin Map', hint: 'Visual warehouse shelf finder', icon: Grid3X3 },
  { id: 'inventory', label: 'Inventory & Stock', hint: 'Add parts & stock-in', icon: Cpu },
  { id: 'invoices', label: 'Invoices & Records', hint: 'View, print & collect payments', icon: Receipt },
  { id: 'customers', label: 'Customers & Accounts', hint: 'B2B & retail balances', icon: Users },
  { id: 'ledger', label: 'Payments & Stock Ledger', hint: 'Full audit trail', icon: BookOpen },
  { id: 'settings', label: 'Business Settings', hint: 'Store name, GSTIN & currency', icon: Settings }
];

export default function CommandPalette({ open, onClose, onNavigate, settings }) {
  const [query, setQuery] = useState('');
  const [components, setComponents] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const cur = settings?.currency_symbol || '₹';

  useEffect(() => {
    if (!open) return;
    setQuery('');
    Promise.all([api.getComponents(), api.getInvoices()]).then(([c, i]) => {
      setComponents(c);
      setInvoices(i.slice(0, 30));
    });
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = QUICK_PAGES.filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q)
    );
    const comps = q
      ? components
          .filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              c.sku.toLowerCase().includes(q) ||
              (c.mpn || '').toLowerCase().includes(q) ||
              (c.bin_location || '').toLowerCase().includes(q)
          )
          .slice(0, 6)
      : components.slice(0, 4);
    const invs = q
      ? invoices
          .filter((i) => i.invoice_no.toLowerCase().includes(q) || i.customer_name.toLowerCase().includes(q))
          .slice(0, 4)
      : [];
    return { pages, comps, invs };
  }, [query, components, invoices]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 backdrop-blur-xs pt-16 p-4" onClick={onClose}>
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-blue-600 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to screen, search MPN / SKU / Bin, or find invoice..."
            className="flex-1 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {results.comps.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Components ({results.comps.length})
              </div>
              <div className="space-y-1">
                {results.comps.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      onNavigate('inventory');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-blue-50 text-left transition cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">{c.name}</div>
                      <div className="text-xs text-slate-500">
                        <span className="font-mono">{c.sku}</span>
                        {c.mpn ? ` • ${c.mpn}` : ''}
                        {c.bin_location ? ` • ${c.bin_location}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-slate-900">{formatMoney(c.sell_price, cur)}</div>
                      <div className={`text-[11px] font-semibold ${c.stock_qty <= c.min_stock ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {c.stock_qty} {c.unit}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.invs.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Invoices
              </div>
              <div className="space-y-1">
                {results.invs.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => {
                      onNavigate('invoices');
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">{inv.invoice_no} — {inv.customer_name}</div>
                    </div>
                    <div className="text-xs font-semibold text-slate-700">{formatMoney(inv.total_amount, cur)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.pages.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Workspaces & Actions
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {results.pages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        onNavigate(p.id);
                        onClose();
                      }}
                      className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-blue-600" />
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{p.label}</div>
                          <div className="text-[11px] text-slate-500">{p.hint}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
