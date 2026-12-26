import React, { useState } from 'react';
import { Save, Check } from 'lucide-react';
import { api } from '../api';

export default function SettingsView({ settings, onUpdated }) {
  const [form, setForm] = useState(settings || {});
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    const updated = await api.updateSettings(form);
    onUpdated(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Business & Invoice Settings</h1>
        <p className="text-sm text-slate-500">Configure store identity printed on tax invoices and currency format</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Business / Store Name</label>
          <input
            value={form.company_name || ''}
            onChange={(e) => setForm({ ...form, company_name: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">GSTIN / Tax ID</label>
            <input
              value={form.company_gstin || ''}
              onChange={(e) => setForm({ ...form, company_gstin: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
            <input
              value={form.company_phone || ''}
              onChange={(e) => setForm({ ...form, company_phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
          <input
            value={form.company_address || ''}
            onChange={(e) => setForm({ ...form, company_address: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Currency Symbol</label>
            <input
              value={form.currency_symbol || '₹'}
              onChange={(e) => setForm({ ...form, currency_symbol: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Invoice Prefix</label>
            <input
              value={form.invoice_prefix || 'INV'}
              onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
              <Check className="w-4 h-4" /> Settings saved
            </span>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
