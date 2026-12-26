import React, { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Minus, Trash2, ShoppingCart, UserPlus, CheckCircle2 } from 'lucide-react';
import { api, formatMoney } from '../api';
import InvoiceModal from './InvoiceModal';

export default function BillingPOS({ settings, queuedCart, onClearQueue }) {
  const [components, setComponents] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [cart, setCart] = useState([]);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');

  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('FULL'); // FULL | PARTIAL | UNPAID
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdInvoice, setCreatedInvoice] = useState(null);

  // Quick add customer modal
  const [showNewCust, setShowNewCust] = useState(false);
  const [newCust, setNewCust] = useState({ name: '', company: '', phone: '', gstin: '' });

  const cur = settings?.currency_symbol || '₹';

  const loadData = async () => {
    const [comps, custs] = await Promise.all([api.getComponents(), api.getCustomers()]);
    setComponents(comps);
    setCustomers(custs);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!queuedCart || !queuedCart.items?.length) return;
    setCart((prev) => {
      const next = [...prev];
      for (const q of queuedCart.items) {
        const comp = q.component;
        if (!comp || comp.stock_qty <= 0) continue;
        const addQty = Math.min(q.qty || 1, comp.stock_qty);
        const idx = next.findIndex((i) => i.component_id === comp.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: Math.min(comp.stock_qty, next[idx].qty + addQty) };
        } else {
          next.push({
            component_id: comp.id,
            sku: comp.sku,
            mpn: comp.mpn,
            name: comp.name,
            unit: comp.unit,
            max_stock: comp.stock_qty,
            qty: addQty,
            unit_price: comp.sell_price,
            tax_rate: comp.tax_rate
          });
        }
      }
      return next;
    });
    if (queuedCart.note) setNotes(queuedCart.note);
    onClearQueue?.();
  }, [queuedCart]);

  const categories = useMemo(() => {
    const set = new Set(components.map((c) => c.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [components]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((c) => {
      if (category !== 'ALL' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        (c.manufacturer || '').toLowerCase().includes(q)
      );
    });
  }, [components, search, category]);

  const addToCart = (comp) => {
    if (comp.stock_qty <= 0) {
      setError(`"${comp.name}" is out of stock.`);
      return;
    }
    setError('');
    setCart((prev) => {
      const existing = prev.find((i) => i.component_id === comp.id);
      if (existing) {
        if (existing.qty + 1 > comp.stock_qty) {
          setError(`Only ${comp.stock_qty} ${comp.unit} available for "${comp.name}".`);
          return prev;
        }
        return prev.map((i) => (i.component_id === comp.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          component_id: comp.id,
          sku: comp.sku,
          mpn: comp.mpn,
          name: comp.name,
          unit: comp.unit,
          max_stock: comp.stock_qty,
          qty: 1,
          unit_price: comp.sell_price,
          tax_rate: comp.tax_rate
        }
      ];
    });
  };

  const updateCartItem = (id, patch) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.component_id !== id) return item;
        const next = { ...item, ...patch };
        if (next.qty > next.max_stock) next.qty = next.max_stock;
        if (next.qty < 1) next.qty = 1;
        return next;
      })
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((i) => i.component_id !== id));
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const item of cart) {
      const base = item.qty * (Number(item.unit_price) || 0);
      const itemTax = base * ((Number(item.tax_rate) || 0) / 100);
      subtotal += base;
      tax += itemTax;
    }
    const disc = Math.max(0, Number(discount) || 0);
    const grand = Math.max(0, subtotal + tax - disc);
    return {
      subtotal: +subtotal.toFixed(2),
      tax: +tax.toFixed(2),
      grand: +grand.toFixed(2)
    };
  }, [cart, discount]);

  const handleCustomerSelect = (id) => {
    setSelectedCustomerId(id);
    if (!id) {
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setCustomerGstin('');
      return;
    }
    const c = customers.find((x) => String(x.id) === String(id));
    if (c) {
      setCustomerName(c.company ? `${c.name} (${c.company})` : c.name);
      setCustomerPhone(c.phone || '');
      setCustomerGstin(c.gstin || '');
    }
  };

  const handleQuickAddCustomer = async (e) => {
    e.preventDefault();
    if (!newCust.name.trim()) return;
    const created = await api.createCustomer(newCust);
    setCustomers((prev) => [...prev, created]);
    setSelectedCustomerId(String(created.id));
    setCustomerName(created.company ? `${created.name} (${created.company})` : created.name);
    setCustomerPhone(created.phone || '');
    setCustomerGstin(created.gstin || '');
    setNewCust({ name: '', company: '', phone: '', gstin: '' });
    setShowNewCust(false);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setError('Add at least one component to the bill.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const finalPaid =
        paymentMode === 'FULL' ? totals.grand : paymentMode === 'UNPAID' ? 0 : Math.min(totals.grand, Number(paidAmount) || 0);

      const inv = await api.createInvoice({
        customer_id: selectedCustomerId ? Number(selectedCustomerId) : null,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_gstin: customerGstin,
        items: cart.map((i) => ({
          component_id: i.component_id,
          qty: i.qty,
          unit_price: Number(i.unit_price),
          tax_rate: Number(i.tax_rate)
        })),
        discount_amount: Number(discount) || 0,
        paid_amount: finalPaid,
        payment_method: paymentMethod,
        payment_reference: paymentRef,
        notes
      });

      setCreatedInvoice(inv);
      setCart([]);
      setDiscount(0);
      setPaidAmount(0);
      setPaymentRef('');
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Billing & POS</h1>
        <p className="text-sm text-slate-500">Select components, apply tax/discount, and generate customer invoices</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Component Catalog */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by component name, SKU, MPN, or manufacturer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
            {filtered.map((c) => {
              const out = c.stock_qty <= 0;
              return (
                <button
                  key={c.id}
                  onClick={() => addToCart(c)}
                  disabled={out}
                  className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    out
                      ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                      : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-xs'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-semibold text-sm text-slate-900 line-clamp-1">{c.name}</div>
                    <span className="text-sm font-bold text-blue-600 whitespace-nowrap">
                      {formatMoney(c.sell_price, cur)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {c.sku} {c.mpn ? `• ${c.mpn}` : ''}
                  </div>
                  <div className="flex items-center justify-between mt-2.5 text-xs">
                    <span className="text-slate-500">{c.package_type || c.category}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-medium ${
                        out
                          ? 'bg-rose-100 text-rose-700'
                          : c.stock_qty <= c.min_stock
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {c.stock_qty} {c.unit}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Bill */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-blue-600" /> Current Bill ({cart.length})
            </h2>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} className="text-xs text-rose-600 hover:underline cursor-pointer">
                Clear
              </button>
            )}
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{error}</div>
          )}

          {/* Customer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase text-slate-500">Customer</label>
              <button
                type="button"
                onClick={() => setShowNewCust(!showNewCust)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" /> Quick Add
              </button>
            </div>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.company ? `(${c.company})` : ''} {c.phone ? `— ${c.phone}` : ''}
                </option>
              ))}
            </select>
            {!selectedCustomerId && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Phone (optional)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            )}
          </div>

          {showNewCust && (
            <form onSubmit={handleQuickAddCustomer} className="bg-slate-50 border border-slate-200 p-3 rounded-lg space-y-2">
              <div className="text-xs font-semibold text-slate-700">New Customer</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Full Name *"
                  value={newCust.name}
                  onChange={(e) => setNewCust({ ...newCust, name: e.target.value })}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  placeholder="Company"
                  value={newCust.company}
                  onChange={(e) => setNewCust({ ...newCust, company: e.target.value })}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  placeholder="Phone"
                  value={newCust.phone}
                  onChange={(e) => setNewCust({ ...newCust, phone: e.target.value })}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  placeholder="GSTIN"
                  value={newCust.gstin}
                  onChange={(e) => setNewCust({ ...newCust, gstin: e.target.value })}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewCust(false)} className="text-xs text-slate-500 px-2 py-1">
                  Cancel
                </button>
                <button type="submit" className="text-xs bg-blue-600 text-white px-3 py-1 rounded font-medium cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          )}

          {/* Cart Items */}
          <div className="space-y-2 max-h-60 overflow-y-auto divide-y divide-slate-100">
            {cart.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">Click components on the left to add them to the bill.</div>
            ) : (
              cart.map((item) => (
                <div key={item.component_id} className="pt-2.5 first:pt-0 space-y-1.5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500">{item.sku} • Tax {item.tax_rate}%</div>
                    </div>
                    <button onClick={() => removeFromCart(item.component_id)} className="text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateCartItem(item.component_id, { qty: item.qty - 1 })}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.max_stock}
                        value={item.qty}
                        onChange={(e) => updateCartItem(item.component_id, { qty: Number(e.target.value) || 1 })}
                        className="w-14 text-center text-xs py-1 border border-slate-300 rounded"
                      />
                      <button
                        onClick={() => updateCartItem(item.component_id, { qty: item.qty + 1 })}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-400">@</span>
                      <input
                        type="number"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) => updateCartItem(item.component_id, { unit_price: e.target.value })}
                        className="w-20 text-right text-xs py-1 px-1.5 border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Totals & Payment */}
          <div className="border-t border-slate-200 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatMoney(totals.subtotal, cur)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST)</span>
              <span>{formatMoney(totals.tax, cur)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Discount ({cur})</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-24 text-right px-2 py-1 text-xs border border-slate-300 rounded"
              />
            </div>
            <div className="flex justify-between text-lg font-bold text-slate-900 border-t border-slate-200 pt-2">
              <span>Grand Total</span>
              <span>{formatMoney(totals.grand, cur)}</span>
            </div>
          </div>

          {/* Payment Options */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold uppercase text-slate-500">Payment</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'FULL', label: 'Paid Full' },
                { id: 'PARTIAL', label: 'Partial' },
                { id: 'UNPAID', label: 'Credit / Due' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMode(m.id)}
                  className={`py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    paymentMode === m.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMode !== 'UNPAID' && (
              <div className="grid grid-cols-2 gap-2">
                {paymentMode === 'PARTIAL' && (
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={totals.grand}
                    placeholder="Paid Amount"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                )}
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={`px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white ${
                    paymentMode === 'FULL' ? 'col-span-1' : ''
                  }`}
                >
                  <option>UPI</option>
                  <option>Cash</option>
                  <option>Card</option>
                  <option>Bank Transfer</option>
                </select>
                <input
                  type="text"
                  placeholder="Ref / Txn ID"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
            )}

            <input
              type="text"
              placeholder="Invoice notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
            />
          </div>

          <button
            onClick={handleCheckout}
            disabled={submitting || cart.length === 0}
            className="w-full py-2.5 px-4 bg-blue-600 text-white font-semibold text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Generating Invoice...' : `Generate Bill (${formatMoney(totals.grand, cur)})`}
          </button>
        </div>
      </div>

      {createdInvoice && (
        <InvoiceModal
          invoice={createdInvoice}
          settings={settings}
          onClose={() => setCreatedInvoice(null)}
          onUpdated={(updated) => setCreatedInvoice(updated)}
        />
      )}
    </div>
  );
}
