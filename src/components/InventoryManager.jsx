import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, Plus, PackagePlus, Edit2, Trash2, Download, AlertTriangle, SlidersHorizontal, X
} from 'lucide-react';
import { api, exportCsv, formatMoney } from '../api';

const CATEGORIES = [
  'Microcontrollers',
  'Resistors',
  'Capacitors',
  'ICs & Logic',
  'Sensors',
  'Modules',
  'Connectors',
  'Diodes & Transistors',
  'Power & Regulators',
  'Displays',
  'Tools & Misc'
];

const emptyComponent = {
  sku: '',
  mpn: '',
  name: '',
  category: 'Microcontrollers',
  package_type: '',
  manufacturer: '',
  bin_location: '',
  stock_qty: 0,
  min_stock: 10,
  unit: 'pcs',
  cost_price: 0,
  sell_price: 0,
  tax_rate: 18,
  notes: ''
};

export default function InventoryManager({ settings }) {
  const [components, setComponents] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [editModal, setEditModal] = useState(null); // null | { mode: 'create' | 'edit', data }
  const [stockModal, setStockModal] = useState(null); // null | { comp, type: 'IN' | 'ADJUST', qty, unit_cost, sell_price, supplier, reference, notes }
  const [error, setError] = useState('');

  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const rows = await api.getComponents();
    setComponents(rows);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((c) => {
      if (category !== 'ALL' && c.category !== category) return false;
      if (lowStockOnly && c.stock_qty > c.min_stock) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        (c.manufacturer || '').toLowerCase().includes(q) ||
        (c.bin_location || '').toLowerCase().includes(q)
      );
    });
  }, [components, search, category, lowStockOnly]);

  const handleSaveComponent = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editModal.mode === 'create') {
        await api.createComponent(editModal.data);
      } else {
        await api.updateComponent(editModal.data.id, editModal.data);
      }
      setEditModal(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (comp) => {
    if (!window.confirm(`Delete component "${comp.name}" (${comp.sku})?`)) return;
    await api.deleteComponent(comp.id);
    await load();
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.adjustStock(stockModal.comp.id, {
        type: stockModal.type,
        qty: Number(stockModal.qty),
        unit_cost: stockModal.unit_cost,
        sell_price: stockModal.sell_price,
        supplier: stockModal.supplier,
        reference: stockModal.reference,
        notes: stockModal.notes
      });
      setStockModal(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory & Stock Management</h1>
          <p className="text-sm text-slate-500">Add new electronics parts, enter incoming stock, and monitor bin levels</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => exportCsv('electronics-inventory.csv', filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => {
              setError('');
              setEditModal({ mode: 'create', data: { ...emptyComponent } });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Component
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search SKU, MPN, Name, Manufacturer, Rack/Bin..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button
          onClick={() => setLowStockOnly(!lowStockOnly)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border cursor-pointer ${
            lowStockOnly
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <AlertTriangle className="w-4 h-4" /> Low Stock Only
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Component / MPN</th>
                <th className="px-4 py-3">Category / Pkg</th>
                <th className="px-4 py-3">Bin Location</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Cost</th>
                <th className="px-4 py-3 text-right">Sell Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    No matching components found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const isLow = c.stock_qty <= c.min_stock;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{c.sku}</span>
                          {c.mpn ? ` • ${c.mpn}` : ''}
                          {c.manufacturer ? ` • ${c.manufacturer}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">{c.category}</div>
                        <div className="text-xs text-slate-500">{c.package_type || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{c.bin_location || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.stock_qty === 0
                              ? 'bg-rose-100 text-rose-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {c.stock_qty} {c.unit}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5">Min: {c.min_stock}</div>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">{formatMoney(c.cost_price, cur)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatMoney(c.sell_price, cur)}
                        <div className="text-[11px] text-slate-400 font-normal">+{c.tax_rate}% GST</div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            title="Enter New Stock (Stock In)"
                            onClick={() => {
                              setError('');
                              setStockModal({
                                comp: c,
                                type: 'IN',
                                qty: 10,
                                unit_cost: c.cost_price,
                                sell_price: c.sell_price,
                                supplier: '',
                                reference: '',
                                notes: ''
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-100 cursor-pointer"
                          >
                            <PackagePlus className="w-3.5 h-3.5" /> Stock In
                          </button>
                          <button
                            title="Adjust Stock"
                            onClick={() => {
                              setError('');
                              setStockModal({
                                comp: c,
                                type: 'ADJUST',
                                qty: 0,
                                unit_cost: c.cost_price,
                                sell_price: c.sell_price,
                                supplier: '',
                                reference: 'Audit',
                                notes: ''
                              });
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            title="Edit Component"
                            onClick={() => {
                              setError('');
                              setEditModal({ mode: 'edit', data: { ...c } });
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            title="Delete Component"
                            onClick={() => handleDelete(c)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Component Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {editModal.mode === 'create' ? 'Add New Electronic Component' : 'Edit Component'}
              </h2>
              <button onClick={() => setEditModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveComponent} className="p-6 space-y-4">
              {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{error}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">SKU *</label>
                  <input
                    required
                    value={editModal.data.sku}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, sku: e.target.value } })}
                    placeholder="e.g. EL-MCU-004"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Manufacturer Part # (MPN)</label>
                  <input
                    value={editModal.data.mpn}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, mpn: e.target.value } })}
                    placeholder="e.g. ESP32-S3-WROOM-1"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Component Name *</label>
                  <input
                    required
                    value={editModal.data.name}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, name: e.target.value } })}
                    placeholder="e.g. ESP32-S3 Dual-Core Wi-Fi/BLE Module"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                  <select
                    value={editModal.data.category}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, category: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Package / Footprint</label>
                  <input
                    value={editModal.data.package_type}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, package_type: e.target.value } })}
                    placeholder="e.g. SMD 0603, DIP-8, QFN-32"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Manufacturer</label>
                  <input
                    value={editModal.data.manufacturer}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, manufacturer: e.target.value } })}
                    placeholder="e.g. Espressif, TI, Yageo"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Rack / Bin Location</label>
                  <input
                    value={editModal.data.bin_location}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, bin_location: e.target.value } })}
                    placeholder="e.g. Rack A2 / Bin 05"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                {editModal.mode === 'create' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Opening Stock Qty</label>
                    <input
                      type="number"
                      min="0"
                      value={editModal.data.stock_qty}
                      onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, stock_qty: e.target.value } })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Min Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    value={editModal.data.min_stock}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, min_stock: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Cost Price ({cur})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editModal.data.cost_price}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, cost_price: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Sell Price ({cur})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editModal.data.sell_price}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, sell_price: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">GST / Tax %</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editModal.data.tax_rate}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, tax_rate: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Unit</label>
                  <input
                    value={editModal.data.unit}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, unit: e.target.value } })}
                    placeholder="pcs / reel / strip"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
                  <input
                    value={editModal.data.notes}
                    onChange={(e) => setEditModal({ ...editModal, data: { ...editModal.data, notes: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                  {editModal.mode === 'create' ? 'Create Component' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In / Adjust Modal */}
      {stockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {stockModal.type === 'IN' ? 'Enter New Stock (Stock In)' : 'Adjust Stock'}
              </h2>
              <button onClick={() => setStockModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStock} className="p-6 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="font-semibold text-sm text-slate-900">{stockModal.comp.name}</div>
                <div className="text-xs text-slate-500">
                  SKU: {stockModal.comp.sku} • Current Stock: <span className="font-semibold text-slate-800">{stockModal.comp.stock_qty} {stockModal.comp.unit}</span>
                </div>
              </div>
              {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{error}</div>}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {stockModal.type === 'IN' ? 'Quantity Added *' : 'Quantity Change (use - for reduction) *'}
                </label>
                <input
                  type="number"
                  required
                  value={stockModal.qty}
                  onChange={(e) => setStockModal({ ...stockModal, qty: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              {stockModal.type === 'IN' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Unit Cost ({cur})</label>
                    <input
                      type="number"
                      step="0.01"
                      value={stockModal.unit_cost}
                      onChange={(e) => setStockModal({ ...stockModal, unit_cost: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Sell Price ({cur})</label>
                    <input
                      type="number"
                      step="0.01"
                      value={stockModal.sell_price}
                      onChange={(e) => setStockModal({ ...stockModal, sell_price: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
                  <input
                    value={stockModal.supplier}
                    onChange={(e) => setStockModal({ ...stockModal, supplier: e.target.value })}
                    placeholder="e.g. Mouser / Local"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">PO / Bill Ref #</label>
                  <input
                    value={stockModal.reference}
                    onChange={(e) => setStockModal({ ...stockModal, reference: e.target.value })}
                    placeholder="e.g. PO-1042"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
                <input
                  value={stockModal.notes}
                  onChange={(e) => setStockModal({ ...stockModal, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setStockModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer">
                  Save Stock Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
