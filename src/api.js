import { supabase } from './supabase';

function unwrap({ data, error }) {
  if (error) throw new Error(error.message || 'Database request failed');
  return data;
}

export const api = {
  async getDashboard() {
    const [comps, invs, moves, pays] = await Promise.all([
      unwrap(await supabase.from('components').select('*')),
      unwrap(await supabase.from('invoices').select('*').order('id', { ascending: false })),
      unwrap(
        await supabase
          .from('stock_movements')
          .select('*, components(sku, name)')
          .order('id', { ascending: false })
          .limit(8)
      ),
      unwrap(await supabase.from('payments').select('amount, method'))
    ]);

    const categoryMap = new Map();
    const inventory = comps.reduce(
      (acc, c) => {
        const qty = Number(c.stock_qty) || 0;
        const costVal = qty * (Number(c.cost_price) || 0);
        const retailVal = qty * (Number(c.sell_price) || 0);
        acc.total_skus += 1;
        acc.total_units += qty;
        acc.stock_cost_value += costVal;
        acc.stock_retail_value += retailVal;
        if (c.stock_qty <= c.min_stock) acc.low_stock_count += 1;
        categoryMap.set(c.category, (categoryMap.get(c.category) || 0) + costVal);
        return acc;
      },
      { total_skus: 0, total_units: 0, stock_cost_value: 0, stock_retail_value: 0, low_stock_count: 0 }
    );

    const categoryBreakdown = Array.from(categoryMap.entries())
      .map(([category, value]) => ({ category, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const paymentMap = new Map();
    for (const p of pays) {
      paymentMap.set(p.method, (paymentMap.get(p.method) || 0) + (Number(p.amount) || 0));
    }
    const paymentBreakdown = Array.from(paymentMap.entries())
      .map(([method, amount]) => ({ method, amount }))
      .sort((a, b) => b.amount - a.amount);

    const sales = invs.reduce(
      (acc, i) => {
        acc.total_invoices += 1;
        acc.total_sales += Number(i.total_amount) || 0;
        acc.total_collected += Number(i.paid_amount) || 0;
        acc.total_receivable += (Number(i.total_amount) || 0) - (Number(i.paid_amount) || 0);
        return acc;
      },
      { total_invoices: 0, total_sales: 0, total_collected: 0, total_receivable: 0 }
    );

    const lowStockItems = comps
      .filter((c) => c.stock_qty <= c.min_stock)
      .sort((a, b) => a.stock_qty - a.min_stock - (b.stock_qty - b.min_stock))
      .slice(0, 10);

    const recentMovements = moves.map((m) => ({
      ...m,
      sku: m.components?.sku || '',
      component_name: m.components?.name || ''
    }));

    return {
      inventory,
      sales,
      lowStockItems,
      recentInvoices: invs.slice(0, 6),
      recentMovements,
      categoryBreakdown,
      paymentBreakdown
    };
  },

  async getSettings() {
    const rows = unwrap(await supabase.from('settings').select('*'));
    const obj = {};
    for (const r of rows) obj[r.key] = r.value;
    return obj;
  },

  async updateSettings(body) {
    const entries = Object.entries(body || {}).map(([key, value]) => ({
      key,
      value: String(value ?? '')
    }));
    unwrap(await supabase.from('settings').upsert(entries, { onConflict: 'key' }));
    return this.getSettings();
  },

  async getComponents(params = {}) {
    let query = supabase.from('components').select('*').order('name', { ascending: true });
    if (params.category && params.category !== 'ALL') {
      query = query.eq('category', params.category);
    }
    const rows = unwrap(await query);
    if (params.q) {
      const q = params.q.toLowerCase();
      return rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.sku.toLowerCase().includes(q) ||
          (c.mpn || '').toLowerCase().includes(q) ||
          (c.manufacturer || '').toLowerCase().includes(q)
      );
    }
    return rows;
  },

  async createComponent(body) {
    const qty = Math.max(0, Number(body.stock_qty) || 0);
    const created = unwrap(
      await supabase
        .from('components')
        .insert({
          sku: body.sku.trim(),
          mpn: (body.mpn || '').trim(),
          name: body.name.trim(),
          category: body.category || 'Other',
          package_type: (body.package_type || '').trim(),
          manufacturer: (body.manufacturer || '').trim(),
          bin_location: (body.bin_location || '').trim(),
          stock_qty: qty,
          min_stock: Number(body.min_stock) || 0,
          unit: body.unit || 'pcs',
          cost_price: Number(body.cost_price) || 0,
          sell_price: Number(body.sell_price) || 0,
          tax_rate: Number(body.tax_rate) || 0,
          notes: (body.notes || '').trim()
        })
        .select()
        .single()
    );

    if (qty > 0) {
      await supabase.from('stock_movements').insert({
        component_id: created.id,
        type: 'IN',
        qty_change: qty,
        balance_after: qty,
        unit_cost: Number(body.cost_price) || 0,
        supplier: 'Initial Entry',
        reference: 'NEW-SKU',
        notes: 'Opening stock on component creation'
      });
    }
    return created;
  },

  async updateComponent(id, body) {
    return unwrap(
      await supabase
        .from('components')
        .update({
          sku: body.sku.trim(),
          mpn: (body.mpn || '').trim(),
          name: body.name.trim(),
          category: body.category,
          package_type: (body.package_type || '').trim(),
          manufacturer: (body.manufacturer || '').trim(),
          bin_location: (body.bin_location || '').trim(),
          min_stock: Number(body.min_stock) || 0,
          unit: body.unit || 'pcs',
          cost_price: Number(body.cost_price) || 0,
          sell_price: Number(body.sell_price) || 0,
          tax_rate: Number(body.tax_rate) || 0,
          notes: (body.notes || '').trim(),
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single()
    );
  },

  async deleteComponent(id) {
    unwrap(await supabase.from('components').delete().eq('id', id));
    return { deleted: true };
  },

  async adjustStock(id, body) {
    return unwrap(
      await supabase.rpc('adjust_component_stock', {
        p_component_id: Number(id),
        p_type: body.type || 'IN',
        p_qty: Number(body.qty),
        p_unit_cost: body.unit_cost !== undefined && body.unit_cost !== '' ? Number(body.unit_cost) : null,
        p_sell_price: body.sell_price !== undefined && body.sell_price !== '' ? Number(body.sell_price) : null,
        p_supplier: body.supplier || '',
        p_reference: body.reference || '',
        p_notes: body.notes || ''
      })
    );
  },

  async getStockMovements(params = {}) {
    let query = supabase
      .from('stock_movements')
      .select('*, components(sku, mpn, name, unit)')
      .order('id', { ascending: false })
      .limit(250);
    if (params.type && params.type !== 'ALL') {
      query = query.eq('type', params.type);
    }
    if (params.component_id) {
      query = query.eq('component_id', Number(params.component_id));
    }
    const rows = unwrap(await query);
    return rows.map((m) => ({
      ...m,
      sku: m.components?.sku || '',
      mpn: m.components?.mpn || '',
      component_name: m.components?.name || '',
      unit: m.components?.unit || 'pcs'
    }));
  },

  async getCustomers(q = '') {
    const [custs, invs] = await Promise.all([
      unwrap(await supabase.from('customers').select('*').order('id', { ascending: true })),
      unwrap(await supabase.from('invoices').select('customer_id, total_amount, paid_amount'))
    ]);

    const agg = new Map();
    for (const inv of invs) {
      if (!inv.customer_id) continue;
      const cur = agg.get(inv.customer_id) || { total_billed: 0, total_paid: 0, invoice_count: 0 };
      cur.total_billed += Number(inv.total_amount) || 0;
      cur.total_paid += Number(inv.paid_amount) || 0;
      cur.invoice_count += 1;
      agg.set(inv.customer_id, cur);
    }

    const ql = q.trim().toLowerCase();
    return custs
      .map((c) => {
        const s = agg.get(c.id) || { total_billed: 0, total_paid: 0, invoice_count: 0 };
        return {
          ...c,
          total_billed: s.total_billed,
          total_paid: s.total_paid,
          balance_due: Math.max(0, s.total_billed - s.total_paid),
          invoice_count: s.invoice_count
        };
      })
      .filter((c) => {
        if (!ql) return true;
        return (
          c.name.toLowerCase().includes(ql) ||
          (c.company || '').toLowerCase().includes(ql) ||
          (c.phone || '').toLowerCase().includes(ql) ||
          (c.gstin || '').toLowerCase().includes(ql)
        );
      });
  },

  async createCustomer(body) {
    return unwrap(
      await supabase
        .from('customers')
        .insert({
          name: body.name.trim(),
          company: (body.company || '').trim(),
          phone: (body.phone || '').trim(),
          email: (body.email || '').trim(),
          gstin: (body.gstin || '').trim(),
          address: (body.address || '').trim(),
          notes: (body.notes || '').trim()
        })
        .select()
        .single()
    );
  },

  async updateCustomer(id, body) {
    return unwrap(
      await supabase
        .from('customers')
        .update({
          name: body.name.trim(),
          company: (body.company || '').trim(),
          phone: (body.phone || '').trim(),
          email: (body.email || '').trim(),
          gstin: (body.gstin || '').trim(),
          address: (body.address || '').trim(),
          notes: (body.notes || '').trim()
        })
        .eq('id', id)
        .select()
        .single()
    );
  },

  async deleteCustomer(id) {
    unwrap(await supabase.from('customers').delete().eq('id', id));
    return { deleted: true };
  },

  async getInvoices(params = {}) {
    let query = supabase.from('invoices').select('*').order('id', { ascending: false });
    if (params.status && params.status !== 'ALL') {
      query = query.eq('status', params.status);
    }
    const rows = unwrap(await query);
    if (params.q) {
      const q = params.q.toLowerCase();
      return rows.filter(
        (i) =>
          i.invoice_no.toLowerCase().includes(q) ||
          i.customer_name.toLowerCase().includes(q) ||
          (i.customer_phone || '').toLowerCase().includes(q)
      );
    }
    return rows;
  },

  async getInvoice(id) {
    const [invoice, items, payments] = await Promise.all([
      unwrap(await supabase.from('invoices').select('*').eq('id', id).single()),
      unwrap(await supabase.from('invoice_items').select('*').eq('invoice_id', id).order('id', { ascending: true })),
      unwrap(await supabase.from('payments').select('*').eq('invoice_id', id).order('id', { ascending: false }))
    ]);
    return { ...invoice, items, payments };
  },

  async createInvoice(body) {
    const invoice = unwrap(
      await supabase.rpc('create_erp_invoice', {
        p_customer_id: body.customer_id ? Number(body.customer_id) : null,
        p_customer_name: body.customer_name || 'Walk-in Customer',
        p_customer_phone: body.customer_phone || '',
        p_customer_gstin: body.customer_gstin || '',
        p_items: body.items || [],
        p_discount: Number(body.discount_amount) || 0,
        p_paid_amount: Number(body.paid_amount) || 0,
        p_payment_method: body.payment_method || 'Cash',
        p_payment_reference: body.payment_reference || '',
        p_notes: body.notes || ''
      })
    );
    return this.getInvoice(invoice.id);
  },

  async addPayment(invoiceId, body) {
    unwrap(
      await supabase.rpc('record_invoice_payment', {
        p_invoice_id: Number(invoiceId),
        p_amount: Number(body.amount),
        p_method: body.method || 'Cash',
        p_reference: body.reference || '',
        p_notes: body.notes || ''
      })
    );
    return this.getInvoice(invoiceId);
  },

  async getPayments() {
    const rows = unwrap(
      await supabase
        .from('payments')
        .select('*, invoices(invoice_no, customer_name)')
        .order('id', { ascending: false })
        .limit(250)
    );
    return rows.map((p) => ({
      ...p,
      invoice_no: p.invoices?.invoice_no || '',
      customer_name: p.invoices?.customer_name || ''
    }));
  },

  async getBomKits() {
    return unwrap(await supabase.from('bom_kits').select('*').order('id', { ascending: false }));
  },

  async createBomKit(body) {
    return unwrap(
      await supabase
        .from('bom_kits')
        .insert({
          name: body.name.trim(),
          description: (body.description || '').trim(),
          items: body.items || []
        })
        .select()
        .single()
    );
  },

  async deleteBomKit(id) {
    unwrap(await supabase.from('bom_kits').delete().eq('id', id));
    return { deleted: true };
  },

  async getPurchaseOrders() {
    return unwrap(await supabase.from('purchase_orders').select('*').order('id', { ascending: false }));
  },

  async createPurchaseOrder(body) {
    const existing = unwrap(await supabase.from('purchase_orders').select('id'));
    const year = new Date().getFullYear();
    const poNo = `PO-${year}-${String(existing.length + 1).padStart(4, '0')}`;
    const totalCost = (body.items || []).reduce(
      (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unit_cost) || 0),
      0
    );
    return unwrap(
      await supabase
        .from('purchase_orders')
        .insert({
          po_no: poNo,
          supplier_name: body.supplier_name.trim(),
          supplier_phone: (body.supplier_phone || '').trim(),
          items: body.items || [],
          total_cost: +totalCost.toFixed(2),
          status: 'ORDERED',
          notes: (body.notes || '').trim()
        })
        .select()
        .single()
    );
  },

  async receivePurchaseOrder(id) {
    return unwrap(await supabase.rpc('receive_purchase_order', { p_po_id: Number(id) }));
  },

  async updateInvoiceOrderStatus(id, order_status) {
    return unwrap(
      await supabase.from('invoices').update({ order_status }).eq('id', id).select().single()
    );
  }
};

export function formatMoney(val, symbol = '₹') {
  const num = Number(val) || 0;
  return `${symbol}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function exportCsv(filename, rows) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
