import React, { useEffect, useState } from 'react';
import { PackageCheck, Plus, Truck, ClipboardList, AlertTriangle, CheckCircle2, X, Trash2 } from 'lucide-react';
import { api, formatMoney } from '../api';
import InvoiceModal from './InvoiceModal';

export default function OrdersManager({ settings }) {
  const [tab, setTab] = useState('po'); // po | customer
  const [pos, setPos] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [components, setComponents] = useState([]);
  const [showNewPo, setShowNewPo] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState(null);

  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poItems, setPoItems] = useState([]); // [{ component_id, sku, name, qty, unit_cost }]
  const [selectedCompId, setSelectedCompId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const [poRows, invRows, compRows] = await Promise.all([
      api.getPurchaseOrders(),
      api.getInvoices(),
      api.getComponents()
    ]);
    setPos(poRows);
    setInvoices(invRows);
    setComponents(compRows);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAutoFillLowStock = () => {
    const low = components.filter((c) => c.stock_qty <= c.min_stock);
    setPoItems(
      low.map((c) => ({
        component_id: c.id,
        sku: c.sku,
        name: c.name,
        qty: Math.max(10, c.min_stock * 2 - c.stock_qty),
        unit_cost: Number(c.cost_price) || 0
      }))
    );
  };

  const handleAddPoItem = () => {
    const c = components.find((x) => String(x.id) === String(selectedCompId));
    if (!c) return;
    setPoItems((prev) => {
      if (prev.some((i) => i.component_id === c.id)) return prev;
      return [
        ...prev,
        { component_id: c.id, sku: c.sku, name: c.name, qty: 20, unit_cost: Number(c.cost_price) || 0 }
      ];
    });
  };

  const handleCreatePo = async (e) => {
    e.preventDefault();
    if (!supplierName.trim() || poItems.length === 0) return;
    setSubmitting(true);
    try {
      await api.createPurchaseOrder({
        supplier_name: supplierName,
        supplier_phone: supplierPhone,
        notes: poNotes,
        items: poItems
      });
      setShowNewPo(false);
      setSupplierName('');
      setSupplierPhone('');
      setPoNotes('');
      setPoItems([]);
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceivePo = async (po) => {
    if (!window.confirm(`Mark ${po.po_no} as RECEIVED and add all items to live inventory?`)) return;
    await api.receivePurchaseOrder(po.id);
    await load();
  };

  const handleOrderStatusChange = async (invId, nextStatus) => {
    await api.updateInvoiceOrderStatus(invId, nextStatus);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-blue-600" /> Order Placing & Fulfillment
          </h1>
          <p className="text-sm text-slate-500">
            Place supplier purchase orders to restock inventory and track customer order fulfillment
          </p>
        </div>
        {tab === 'po' && (
          <button
            onClick={() => setShowNewPo(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Place Purchase Order
          </button>
        )}
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab('po')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer ${
            tab === 'po' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Supplier Purchase Orders ({pos.length})
        </button>
        <button
          onClick={() => setTab('customer')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer ${
            tab === 'customer' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Customer Orders ({invoices.length})
        </button>
      </div>

      {tab === 'po' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">PO #</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3 text-right">Total Cost</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No purchase orders placed yet. Click "Place Purchase Order" to restock low components.
                    </td>
                  </tr>
                ) : (
                  pos.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900 font-mono">{po.po_no}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{po.supplier_name}</div>
                        {po.supplier_phone && <div className="text-xs text-slate-500">{po.supplier_phone}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {(po.items || []).map((i) => `${i.name} (${i.qty})`).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{formatMoney(po.total_cost, cur)}</td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                            po.status === 'RECEIVED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {po.status === 'ORDERED' ? (
                          <button
                            onClick={() => handleReceivePo(po)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            <PackageCheck className="w-3.5 h-3.5" /> Receive Stock
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Stocked
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order / Invoice #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Payment</th>
                  <th className="px-4 py-3 text-center">Fulfillment Status</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900 font-mono">{inv.invoice_no}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{inv.customer_name}</div>
                      {inv.customer_phone && <div className="text-xs text-slate-500">{inv.customer_phone}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{formatMoney(inv.total_amount, cur)}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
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
                    <td className="px-4 py-3 text-center">
                      <select
                        value={inv.order_status || 'DELIVERED'}
                        onChange={(e) => handleOrderStatusChange(inv.id, e.target.value)}
                        className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="PACKED">PACKED</option>
                        <option value="DISPATCHED">DISPATCHED</option>
                        <option value="DELIVERED">DELIVERED</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={async () => setActiveInvoice(await api.getInvoice(inv.id))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Purchase Order Modal */}
      {showNewPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Place Supplier Purchase Order</h2>
              <button onClick={() => setShowNewPo(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePo} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Supplier Name *</label>
                  <input
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Mouser / Robu / Local Distributor"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Supplier Phone</label>
                  <input
                    value={supplierPhone}
                    onChange={(e) => setSupplierPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value={selectedCompId}
                  onChange={(e) => setSelectedCompId(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select component to order...</option>
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.sku}) — Stock: {c.stock_qty}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddPoItem}
                  className="px-3 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
                >
                  + Add Part
                </button>
                <button
                  type="button"
                  onClick={handleAutoFillLowStock}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-amber-50 text-amber-800 border border-amber-300 rounded-lg hover:bg-amber-100 cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Auto-Fill Low Stock
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg p-3">
                {poItems.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-4">Add parts or click Auto-Fill Low Stock.</div>
                ) : (
                  poItems.map((it, idx) => (
                    <div key={it.component_id} className="pt-2 first:pt-0 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 truncate">{it.name}</div>
                        <div className="text-slate-500 font-mono">{it.sku}</div>
                      </div>
                      <input
                        type="number"
                        min="1"
                        value={it.qty}
                        onChange={(e) =>
                          setPoItems((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))
                          )
                        }
                        className="w-16 px-2 py-1 border border-slate-300 rounded text-center"
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={it.unit_cost}
                        onChange={(e) =>
                          setPoItems((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, unit_cost: Number(e.target.value) || 0 } : x))
                          )
                        }
                        className="w-20 px-2 py-1 border border-slate-300 rounded text-right"
                      />
                      <button
                        type="button"
                        onClick={() => setPoItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <input
                placeholder="Order notes / expected delivery date"
                value={poNotes}
                onChange={(e) => setPoNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewPo(false)} className="px-4 py-2 text-sm text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || poItems.length === 0}
                  className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Placing Order...' : 'Place Purchase Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeInvoice && (
        <InvoiceModal
          invoice={activeInvoice}
          settings={settings}
          onClose={() => setActiveInvoice(null)}
          onUpdated={(u) => {
            setActiveInvoice(u);
            load();
          }}
        />
      )}
    </div>
  );
}
