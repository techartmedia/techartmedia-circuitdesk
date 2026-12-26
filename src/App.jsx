import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, ShoppingCart, Cpu, Receipt, Users, BookOpen, Settings, Zap
} from 'lucide-react';
import { api } from './api';
import Dashboard from './components/Dashboard';
import BillingPOS from './components/BillingPOS';
import InventoryManager from './components/InventoryManager';
import InvoicesManager from './components/InvoicesManager';
import CustomersManager from './components/CustomersManager';
import LedgerView from './components/LedgerView';
import SettingsView from './components/SettingsView';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'billing', label: 'Billing / POS', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory & Stock', icon: Cpu },
  { id: 'invoices', label: 'Invoices & Records', icon: Receipt },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'ledger', label: 'Payments & Ledger', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="no-print w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="px-4 py-4 border-b border-slate-800 space-y-2.5">
          <div className="bg-white rounded-lg p-2 flex items-center justify-center">
            <img src="/techartmedia-logo.jpg" alt="TechArtMedia" className="h-10 w-auto object-contain" />
          </div>
          <div>
            <div className="font-bold text-sm leading-tight text-white">TechArtMedia CircuitDesk</div>
            <div className="text-[11px] text-slate-400">Electronics Counter & Inventory</div>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block mt-auto p-4 border-t border-slate-800 text-xs text-slate-400">
          <div className="font-medium text-slate-300 truncate">{settings?.company_name || 'TechArtMedia Electronics'}</div>
          <div className="mt-0.5">Supabase Cloud • Live</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {page === 'dashboard' && <Dashboard settings={settings} onNavigate={setPage} />}
        {page === 'billing' && <BillingPOS settings={settings} />}
        {page === 'inventory' && <InventoryManager settings={settings} />}
        {page === 'invoices' && <InvoicesManager settings={settings} />}
        {page === 'customers' && <CustomersManager settings={settings} />}
        {page === 'ledger' && <LedgerView settings={settings} />}
        {page === 'settings' && <SettingsView settings={settings} onUpdated={setSettings} />}
      </main>
    </div>
  );
}
