import React, { useEffect, useMemo, useState } from 'react';
import { Grid3X3, Search, PackagePlus, ShoppingCart } from 'lucide-react';
import { api, formatMoney } from '../api';

export default function RackBinMap({ settings, onQuickBill, onNavigate }) {
  const [components, setComponents] = useState([]);
  const [search, setSearch] = useState('');
  const [stockingComp, setStockingComp] = useState(null);
  const [addQty, setAddQty] = useState(10);
  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const rows = await api.getComponents();
    setComponents(rows);
  };

  useEffect(() => {
    load();
  }, []);

  const racks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const map = new Map();
    for (const c of components) {
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.sku.toLowerCase().includes(q) &&
        !(c.mpn || '').toLowerCase().includes(q) &&
        !(c.bin_location || '').toLowerCase().includes(q)
      ) {
        continue;
      }
      const loc = (c.bin_location || 'Unassigned').trim();
      const rackName = loc.includes('/') ? loc.split('/')[0].trim() : loc.split(' ')[0] || 'Unassigned';
      if (!map.has(rackName)) map.set(rackName, []);
      map.get(rackName).push(c);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [components, search]);

  const handleQuickStockIn = async (e) => {
    e.preventDefault();
    if (!stockingComp) return;
    await api.adjustStock(stockingComp.id, {
      type: 'IN',
      qty: Number(addQty),
      reference: 'QUICK-BIN',
      notes: 'Quick stock-in from Rack & Bin Map'
    });
    setStockingComp(null);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Grid3X3 className="w-6 h-6 text-blue-600" /> Warehouse Rack & Bin Map
          </h1>
          <p className="text-sm text-slate-500">Visual shelf locator for SMD reels, IC trays, and component bins</p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Find rack, bin, MPN, or part..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      {racks.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-sm text-slate-400">
          No bins match your search.
        </div>
      ) : (
        <div className="space-y-6">
          {racks.map(([rackName, items]) => (
            <div key={rackName} className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
                <div className="font-semibold text-sm tracking-wide">{rackName}</div>
                <div className="text-xs text-slate-300">{items.length} bin(s)</div>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {items.map((c) => {
                  const pct = Math.min(100, Math.round((c.stock_qty / Math.max(1, c.min_stock * 3)) * 100));
                  const isLow = c.stock_qty <= c.min_stock;
                  return (
                    <div
                      key={c.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                        isLow ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-slate-50/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-slate-200 text-slate-800 rounded">
                            {c.bin_location || 'No Bin'}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{formatMoney(c.sell_price, cur)}</span>
                        </div>
                        <div className="font-semibold text-sm text-slate-900 mt-2">{c.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {c.sku} {c.mpn ? `• ${c.mpn}` : ''}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Stock Level</span>
                          <span className={`font-bold ${c.stock_qty === 0 ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-emerald-700'}`}>
                            {c.stock_qty} {c.unit}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${c.stock_qty === 0 ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            onClick={() => {
                              setStockingComp(c);
                              setAddQty(10);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                          >
                            <PackagePlus className="w-3.5 h-3.5 text-emerald-600" /> + Stock
                          </button>
                          <button
                            disabled={c.stock_qty <= 0}
                            onClick={() => {
                              onQuickBill([{ component: c, qty: 1 }], 'Quick Bin Bill');
                              onNavigate('billing');
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" /> Bill
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {stockingComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleQuickStockIn} className="bg-white rounded-xl shadow-xl w-full max-w-sm p-5 space-y-4 border border-slate-200">
            <div className="font-semibold text-slate-900">Quick Stock In — {stockingComp.bin_location}</div>
            <div className="text-xs text-slate-600">{stockingComp.name} ({stockingComp.sku})</div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Add Quantity</label>
              <input
                type="number"
                min="1"
                required
                value={addQty}
                onChange={(e) => setAddQty(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStockingComp(null)} className="px-3 py-1.5 text-sm text-slate-600 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 text-sm font-medium bg-emerald-600 text-white rounded-lg cursor-pointer">
                Add Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
