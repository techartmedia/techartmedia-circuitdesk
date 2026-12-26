import React, { useEffect, useState } from 'react';
import { Search, Plus, Edit2, Trash2, X } from 'lucide-react';
import { api, formatMoney } from '../api';

const emptyCust = { name: '', company: '', phone: '', email: '', gstin: '', address: '', notes: '' };

export default function CustomersManager({ settings }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const cur = settings?.currency_symbol || '₹';

  const load = async () => {
    const rows = await api.getCustomers(search);
    setCustomers(rows);
  };

  useEffect(() => {
    load();
  }, [search]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (modal.mode === 'create') {
      await api.createCustomer(modal.data);
    } else {
      await api.updateCustomer(modal.data.id, modal.data);
    }
    setModal(null);
    await load();
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete customer "${c.name}"?`)) return;
    await api.deleteCustomer(c.id);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers & Accounts</h1>
          <p className="text-sm text-slate-500">Manage B2B & retail buyers, GSTIN details, and outstanding balances</p>
        </div>
        <button
          onClick={() => setModal({ mode: 'create', data: { ...emptyCust } })}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, company, phone, or GSTIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer / Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">GSTIN</th>
                <th className="px-4 py-3 text-right">Invoices</th>
                <th className="px-4 py-3 text-right">Total Billed</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    {c.company && <div className="text-xs text-slate-500">{c.company}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>{c.phone || '—'}</div>
                    <div className="text-slate-400">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{c.gstin || '—'}</td>
                  <td className="px-4 py-3 text-right">{c.invoice_count}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatMoney(c.total_billed, cur)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${c.balance_due > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatMoney(c.balance_due, cur)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setModal({ mode: 'edit', data: { ...c } })}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {modal.mode === 'create' ? 'Add Customer' : 'Edit Customer'}
              </h2>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Full Name *</label>
                  <input
                    required
                    value={modal.data.name}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Company</label>
                  <input
                    value={modal.data.company}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, company: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                  <input
                    value={modal.data.phone}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, phone: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={modal.data.email}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, email: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">GSTIN / Tax ID</label>
                  <input
                    value={modal.data.gstin}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, gstin: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
                  <input
                    value={modal.data.address}
                    onChange={(e) => setModal({ ...modal, data: { ...modal.data, address: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setModal(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer">
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
